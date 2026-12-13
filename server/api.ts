import crypto from 'crypto';
import { Router, Request, Response } from 'express';
import { db, getTodayString } from './mockDatabase';
import {
  smsGateway,
  isValidInternationalPhone,
  composeAbsentSmsMessage,
  composeAbsentSmsEnglish,
  composeAbsentSmsTelugu,
  composeAbsentSmsBilingual,
} from './smsGateway';
import { PortalMember, PortalRole, SmsMockScenario } from './types';

export const apiRouter = Router();

const ALLOWED_ROLES: PortalRole[] = [
  'Dean / Administrator',
  'HOD / Attendance Officer',
  'Staff Coordinator',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// In-memory active tokens storing user ID -> sanitized user snapshot
const activeSessions = new Map<string, PortalMember>();

function revokeSessionsForMember(memberId: string) {
  for (const [tok, sessionMember] of activeSessions.entries()) {
    if (sessionMember.id === memberId) {
      activeSessions.delete(tok);
    }
  }
}

// Middleware to authenticate requests
function authenticateToken(req: Request, res: Response, next: () => void) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const sessionMember = activeSessions.get(token);

  if (!sessionMember) {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }

  // Re-verify account is still active and sync latest role/details
  const currentMember = db.getPortalMemberById(sessionMember.id);
  if (!currentMember || !currentMember.active) {
    activeSessions.delete(token);
    return res.status(401).json({ error: 'Account is inactive or removed. Please sign in again.' });
  }

  activeSessions.set(token, currentMember);
  (req as any).user = currentMember;
  next();
}

// Middleware requiring Dean / Administrator role for member management
function requireAdminRole(req: Request, res: Response, next: () => void) {
  const user = (req as any).user as PortalMember | undefined;
  if (!user || user.role !== 'Dean / Administrator') {
    return res.status(403).json({
      error: 'Administrator privileges (Dean / Administrator) are required to manage portal members.',
    });
  }
  next();
}

// Helper to extract actor name
function getActorName(req: Request): string {
  const user = (req as any).user;
  return user ? `${user.name} (${user.role})` : 'Authorized Staff';
}

// ==========================================
// 1. Authentication Endpoints
// ==========================================

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const { member, error } = db.verifyMemberCredentials(email, password);

  if (!member) {
    return res.status(401).json({ error: error || 'Invalid email or password. Please verify credentials.' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, member);

  db.addAuditLog({
    performedBy: member.name,
    role: member.role,
    action: 'USER_LOGIN',
    entityType: 'auth',
    entityId: member.id,
    details: `Portal member signed in: ${member.email}`,
  });

  return res.json({
    token,
    user: {
      id: member.id,
      name: member.name,
      email: member.email,
      role: member.role,
      department: member.department,
    },
  });
});

apiRouter.get('/auth/me', authenticateToken, (req: Request, res: Response) => {
  const user = (req as any).user as PortalMember;
  return res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
    },
  });
});

apiRouter.post('/auth/logout', authenticateToken, (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
  if (token) {
    const user = activeSessions.get(token);
    if (user) {
      db.addAuditLog({
        performedBy: user.name,
        role: user.role,
        action: 'USER_LOGOUT',
        entityType: 'auth',
        entityId: user.id,
        details: `Portal member logged out: ${user.email}`,
      });
    }
    activeSessions.delete(token);
  }
  return res.json({ success: true });
});

// ==========================================
// 2. Student Management Endpoints
// ==========================================

apiRouter.get('/students', authenticateToken, (req: Request, res: Response) => {
  const { program, department, classYear, section, search, activeOnly, page, limit } = req.query;
  const result = db.getAllStudents({
    program: program ? String(program) : undefined,
    department: department ? String(department) : undefined,
    classYear: classYear ? String(classYear) : undefined,
    section: section ? String(section) : undefined,
    search: search ? String(search) : undefined,
    activeOnly: activeOnly === 'true',
    page: page ? Number(page) : undefined,
    limit: limit ? Number(limit) : undefined,
  });
  return res.json({
    students: result.students,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  });
});

apiRouter.get('/students/:id', authenticateToken, (req: Request, res: Response) => {
  const student = db.getStudentById(req.params.id);
  if (!student) {
    return res.status(404).json({ error: 'Student record not found.' });
  }
  return res.json({ student });
});

apiRouter.post('/students', authenticateToken, (req: Request, res: Response) => {
  const { rollNumber, fullName, program, department, classYear, section, parentName, parentPhone, parentConsent } = req.body;

  // Validation
  if (!rollNumber || !fullName || !department || !classYear || !section || !parentName || !parentPhone) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  if (!isValidInternationalPhone(parentPhone)) {
    return res.status(400).json({
      error: 'Invalid parent mobile number. Must be in international E.164 format (e.g. +919876543210 or +14155552671).',
    });
  }

  // Check unique roll number
  const existing = db.getAllStudents().students.find((s) => s.rollNumber.toLowerCase() === rollNumber.toLowerCase().trim());
  if (existing) {
    return res.status(409).json({ error: `Roll number ${rollNumber} is already assigned to ${existing.fullName}.` });
  }

  const created = db.createStudent(
    {
      rollNumber: rollNumber.trim().toUpperCase(),
      fullName: fullName.trim(),
      program,
      department,
      classYear,
      section,
      parentName: parentName.trim(),
      parentPhone: parentPhone.trim(),
      parentConsent: parentConsent ?? true,
      active: true,
    },
    getActorName(req)
  );

  return res.status(201).json({ student: created });
});

apiRouter.put('/students/:id', authenticateToken, (req: Request, res: Response) => {
  const { rollNumber, fullName, program, department, classYear, section, parentName, parentPhone, parentConsent, active } = req.body;

  if (parentPhone && !isValidInternationalPhone(parentPhone)) {
    return res.status(400).json({
      error: 'Invalid parent mobile number. Must be in international E.164 format (e.g. +919876543210).',
    });
  }

  const updated = db.updateStudent(
    req.params.id,
    {
      rollNumber: rollNumber ? rollNumber.trim().toUpperCase() : undefined,
      fullName: fullName ? fullName.trim() : undefined,
      program,
      department,
      classYear,
      section,
      parentName: parentName ? parentName.trim() : undefined,
      parentPhone: parentPhone ? parentPhone.trim() : undefined,
      parentConsent,
      active,
    },
    getActorName(req)
  );

  if (!updated) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  return res.json({ student: updated });
});

apiRouter.patch('/students/:id/toggle-active', authenticateToken, (req: Request, res: Response) => {
  const updated = db.toggleStudentActive(req.params.id, getActorName(req));
  if (!updated) {
    return res.status(404).json({ error: 'Student not found.' });
  }
  return res.json({ student: updated });
});

// ==========================================
// 3. Attendance Management Endpoints
// ==========================================

apiRouter.get('/attendance', authenticateToken, (req: Request, res: Response) => {
  const date = (req.query.date as string) || getTodayString();
  const department = (req.query.department as string) || 'Computer Science & Engineering';
  const classYear = (req.query.classYear as string) || '3rd Year';
  const section = (req.query.section as string) || 'A';

  // Fetch active students for this class
  const { students } = db.getAllStudents({ department, classYear, section, activeOnly: true });

  // Fetch existing attendance session and records
  const session = db.getAttendanceSession(date, department, classYear, section);
  const records = db.getAttendanceRecords(date, department, classYear, section);

  // Map students with their recorded status
  const studentRoster = students.map((s) => {
    const rec = records.find((r) => r.studentId === s.id);
    return {
      student: s,
      status: rec ? rec.status : ('unmarked' as const),
      remarks: rec?.remarks || '',
      markedAt: rec?.markedAt,
      markedBy: rec?.markedBy,
    };
  });

  return res.json({
    date,
    department,
    classYear,
    section,
    session: session || {
      id: `${date}_${department}_${classYear}_${section}`,
      date,
      department,
      classYear,
      section,
      status: 'draft',
      totalStudents: students.length,
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      unmarkedCount: students.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    roster: studentRoster,
  });
});

apiRouter.post('/attendance/draft', authenticateToken, (req: Request, res: Response) => {
  const { date, department, classYear, section, records } = req.body;

  if (!date || !department || !classYear || !section || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Missing required attendance parameters.' });
  }

  const session = db.saveAttendanceDraft(date, department, classYear, section, records, getActorName(req));
  return res.json({ session, message: 'Attendance draft saved successfully.' });
});

apiRouter.post('/attendance/finalize', authenticateToken, async (req: Request, res: Response) => {
  const { date, department, classYear, section, records } = req.body;

  if (!date || !department || !classYear || !section) {
    return res.status(400).json({ error: 'Date, department, classYear, and section are required.' });
  }

  const actor = getActorName(req);

  // If records are provided in the payload, save them first
  if (Array.isArray(records) && records.length > 0) {
    db.saveAttendanceDraft(date, department, classYear, section, records, actor);
  }

  try {
    const { session, absentStudents } = db.finalizeAttendance(date, department, classYear, section, actor);

    // Automatically trigger parent SMS notification batch for all absent students
    const batchResult = await smsGateway.processAbsentBatch(
      absentStudents,
      date,
      department,
      classYear,
      section,
      actor
    );

    return res.json({
      session,
      absentCount: absentStudents.length,
      batchResult,
      message: `Attendance finalized successfully. Dispatched automated SMS to ${batchResult.dispatched} absent student parents.`,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to finalize attendance.' });
  }
});

// Automated Attendance Engine Endpoints
apiRouter.post('/attendance/auto-run', authenticateToken, (req: Request, res: Response) => {
  const { date, scope, program, department, classYear, attendanceRate, mode, dispatchSms } = req.body;
  const actor = getActorName(req);

  try {
    const result = db.runAutomatedAttendance({
      date,
      scope,
      program,
      department,
      classYear,
      attendanceRate: attendanceRate ? Number(attendanceRate) : 90,
      mode: mode || 'biometric',
      dispatchSms: dispatchSms !== false,
      actor,
    });

    return res.json({
      success: true,
      result,
      message: `Automated attendance executed successfully for ${result.totalStudents} students across college. Present: ${result.presentCount}, Absent: ${result.absentCount}, Late: ${result.lateCount} (${result.attendancePercentage}%). Sent ${result.smsDispatched} automated parent alerts.`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to run automated attendance.' });
  }
});

apiRouter.get('/attendance/branch-overview', authenticateToken, (req: Request, res: Response) => {
  const date = (req.query.date as string) || getTodayString();
  const branches = db.getBranchOverview(date);
  return res.json({ date, branches });
});

apiRouter.get('/attendance/defaulters', authenticateToken, (req: Request, res: Response) => {
  const threshold = req.query.threshold ? Number(req.query.threshold) : 75;
  const defaulters = db.getDefaulters(threshold);
  return res.json({ threshold, defaulters, count: defaulters.length });
});

// ==========================================
// 4. SMS Notifications & Alerts
// ==========================================

apiRouter.get('/notifications', authenticateToken, (req: Request, res: Response) => {
  const { status, date, department, search } = req.query;
  const list = db.getNotifications({
    status: status ? String(status) : undefined,
    date: date ? String(date) : undefined,
    department: department ? String(department) : undefined,
    search: search ? String(search) : undefined,
  });

  return res.json({ notifications: list });
});

apiRouter.get('/notifications/preview', authenticateToken, (req: Request, res: Response) => {
  const { studentName, rollNumber, date, languageMode } = req.query;
  const config = db.getSmsSettings();

  const sName = (studentName as string) || 'Rahul Varma';
  const rNum = (rollNumber as string) || '21MT1A0501';
  const dDate = (date as string) || getTodayString();
  const selectedMode = (languageMode as 'bilingual' | 'english' | 'telugu') || config.languageMode || 'bilingual';

  const preview = composeAbsentSmsMessage(sName, rNum, dDate, config.collegeName, config.collegePhone, selectedMode);
  const englishText = composeAbsentSmsEnglish(sName, rNum, dDate, config.collegeName, config.collegePhone);
  const teluguText = composeAbsentSmsTelugu(sName, rNum, dDate, config.collegeName, config.collegePhone);
  const bilingualText = composeAbsentSmsBilingual(sName, rNum, dDate, config.collegeName, config.collegePhone);

  return res.json({
    message: preview,
    messageEnglish: englishText,
    messageTelugu: teluguText,
    messageBilingual: bilingualText,
    characterCount: preview.length,
    smsParts: Math.ceil(preview.length / 160),
    languageMode: selectedMode,
    dltTemplateId: config.dltTemplateId,
    dltTemplateTeluguId: config.dltTemplateTeluguId,
    senderId: config.smsSenderId,
  });
});

apiRouter.post('/notifications/retry/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const updated = await smsGateway.retryNotification(req.params.id, getActorName(req));
    return res.json({ notification: updated });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to retry notification.' });
  }
});

apiRouter.post('/notifications/retry-all', authenticateToken, async (req: Request, res: Response) => {
  const { date } = req.body;
  const targetDate = date || getTodayString();
  try {
    const result = await smsGateway.retryAllFailed(targetDate, getActorName(req));
    return res.json({ result, message: `Retried ${result.retriedCount} notifications. ${result.successCount} succeeded.` });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to retry batch notifications.' });
  }
});

apiRouter.post('/notifications/test-sms', authenticateToken, async (req: Request, res: Response) => {
  const { testPhone, studentName, rollNumber, scenarioOverride, languageMode } = req.body;

  if (!testPhone) {
    return res.status(400).json({ error: 'Recipient phone number is required.' });
  }

  const config = db.getSmsSettings();
  const today = getTodayString();
  const sName = studentName || 'Rahul Varma';
  const rNum = rollNumber || '21MT1A0501';
  const lang = (languageMode as 'bilingual' | 'english' | 'telugu') || config.languageMode || 'bilingual';

  const message = composeAbsentSmsMessage(
    sName,
    rNum,
    today,
    config.collegeName,
    config.collegePhone,
    lang
  );

  const enText = composeAbsentSmsEnglish(sName, rNum, today, config.collegeName, config.collegePhone);
  const teText = composeAbsentSmsTelugu(sName, rNum, today, config.collegeName, config.collegePhone);

  try {
    const result = await smsGateway.dispatchSingleSms({
      toPhone: testPhone,
      message,
      messageEnglish: enText,
      messageTelugu: teText,
      language: lang,
      studentId: `test_std_${Date.now()}`,
      studentName: sName,
      rollNumber: rNum,
      parentName: 'Ramesh Varma (Guardian)',
      date: today,
      department: 'Computer Science & Engineering',
      classYear: '3rd Year',
      section: 'A',
      scenarioOverride: scenarioOverride as SmsMockScenario,
    });

    db.addAuditLog({
      performedBy: getActorName(req),
      role: 'Administrator',
      action: 'TEST_SMS_SENT',
      entityType: 'notification',
      entityId: result.id,
      details: `Dispatched test SMS [${lang.toUpperCase()}] to ${testPhone} using ${result.isMock ? `MOCK (${result.mockScenario})` : result.provider}. Status: ${result.status}`,
    });

    return res.json({ result, message: `Test message dispatched in ${lang === 'bilingual' ? 'English & Telugu (ద్విభాష)' : lang.toUpperCase()}. Status: ${result.status}` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Test SMS dispatch failed.' });
  }
});

// ==========================================
// 5. SMS Configuration & Mock Simulation Settings
// ==========================================

apiRouter.get('/settings/sms', authenticateToken, (req: Request, res: Response) => {
  const settings = db.getSmsSettings();
  return res.json({ settings });
});

apiRouter.post('/settings/sms', authenticateToken, (req: Request, res: Response) => {
  const { mockEnabled, mockScenario, simulatedDelayMs, activeProvider, languageMode, collegeName, collegePhone, smsSenderId, dltTemplateId, dltTemplateTeluguId } = req.body;

  const updated = db.updateSmsSettings(
    {
      mockEnabled: typeof mockEnabled === 'boolean' ? mockEnabled : undefined,
      mockScenario: mockScenario as SmsMockScenario,
      simulatedDelayMs: typeof simulatedDelayMs === 'number' ? simulatedDelayMs : undefined,
      activeProvider,
      languageMode,
      collegeName,
      collegePhone,
      smsSenderId,
      dltTemplateId,
      dltTemplateTeluguId,
    },
    getActorName(req)
  );

  return res.json({ settings: updated, message: 'SMS gateway & language configuration updated successfully.' });
});

// ==========================================
// 6. Dashboard & Audit Logs
// ==========================================

apiRouter.get('/dashboard/stats', authenticateToken, (req: Request, res: Response) => {
  const date = (req.query.date as string) || getTodayString();
  const stats = db.getDashboardStats(date);
  return res.json(stats);
});

apiRouter.get('/audit-logs', authenticateToken, (req: Request, res: Response) => {
  const logs = db.getAuditLogs(150);
  return res.json({ logs });
});

// ==========================================
// 7. Portal Members Management (Sign-In Access)
// ==========================================

apiRouter.get('/members', authenticateToken, (req: Request, res: Response) => {
  const { role, search } = req.query;
  const members = db.getPortalMembers({
    role: role ? String(role) : undefined,
    search: search ? String(search) : undefined,
  });
  return res.json({ members });
});

apiRouter.post('/members', authenticateToken, requireAdminRole, (req: Request, res: Response) => {
  const { name, email, password, role, department, phone, active } = req.body;

  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Member full name (at least 2 characters) is required.' });
  }
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({ error: 'A valid staff email address is required.' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
  }
  if (!ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid portal role selected.' });
  }
  if (phone && typeof phone === 'string' && phone.trim() && !isValidInternationalPhone(phone)) {
    return res.status(400).json({ error: 'Contact phone must be in international E.164 format (e.g. +919876543210).' });
  }

  try {
    const member = db.createPortalMember(
      {
        name,
        email,
        password,
        role,
        department: typeof department === 'string' ? department : undefined,
        phone: typeof phone === 'string' ? phone : undefined,
        active: typeof active === 'boolean' ? active : true,
      },
      getActorName(req)
    );
    return res.status(201).json({ member, message: `Portal access created for ${member.name}. They can now sign in with ${member.email}.` });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to add portal member.' });
  }
});

apiRouter.put('/members/:id', authenticateToken, requireAdminRole, (req: Request, res: Response) => {
  const { name, email, role, department, phone, active } = req.body;

  if (email !== undefined && (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim()))) {
    return res.status(400).json({ error: 'A valid staff email address is required.' });
  }
  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Invalid portal role selected.' });
  }
  if (phone && typeof phone === 'string' && phone.trim() && !isValidInternationalPhone(phone)) {
    return res.status(400).json({ error: 'Contact phone must be in international E.164 format (e.g. +919876543210).' });
  }

  try {
    const updated = db.updatePortalMember(
      req.params.id,
      {
        name: typeof name === 'string' ? name : undefined,
        email: typeof email === 'string' ? email : undefined,
        role,
        department: typeof department === 'string' ? department : undefined,
        phone: typeof phone === 'string' ? phone : undefined,
        active: typeof active === 'boolean' ? active : undefined,
      },
      getActorName(req)
    );

    if (!updated) {
      return res.status(404).json({ error: 'Portal member not found.' });
    }

    if (!updated.active) {
      revokeSessionsForMember(updated.id);
    }

    return res.json({ member: updated, message: `Updated member ${updated.name}.` });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to update portal member.' });
  }
});

apiRouter.patch('/members/:id/toggle-active', authenticateToken, requireAdminRole, (req: Request, res: Response) => {
  const target = db.getPortalMemberById(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'Portal member not found.' });
  }

  const currentUser = (req as any).user as PortalMember;
  if (target.id === currentUser.id && target.active) {
    return res.status(400).json({ error: 'You cannot deactivate your own active session account.' });
  }

  try {
    const updated = db.updatePortalMember(
      req.params.id,
      { active: !target.active },
      getActorName(req)
    );
    if (!updated) {
      return res.status(404).json({ error: 'Portal member not found.' });
    }
    if (!updated.active) {
      revokeSessionsForMember(updated.id);
    }
    return res.json({ member: updated });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to update status.' });
  }
});

apiRouter.post('/members/:id/reset-password', authenticateToken, requireAdminRole, (req: Request, res: Response) => {
  const { newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const updated = db.resetMemberPassword(req.params.id, newPassword, getActorName(req));
  if (!updated) {
    return res.status(404).json({ error: 'Portal member not found.' });
  }

  revokeSessionsForMember(updated.id);
  return res.json({ member: updated, message: `Password updated for ${updated.name}.` });
});

apiRouter.delete('/members/:id', authenticateToken, requireAdminRole, (req: Request, res: Response) => {
  const currentUser = (req as any).user as PortalMember;
  try {
    const removed = db.deletePortalMember(req.params.id, getActorName(req), currentUser.id);
    if (!removed) {
      return res.status(404).json({ error: 'Portal member not found.' });
    }
    revokeSessionsForMember(req.params.id);
    return res.json({ success: true, message: 'Portal member removed.' });
  } catch (err: any) {
    return res.status(400).json({ error: err.message || 'Failed to remove portal member.' });
  }
});
