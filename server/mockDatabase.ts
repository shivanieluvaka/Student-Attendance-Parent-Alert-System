import crypto from 'crypto';
import {
  Student,
  AttendanceRecord,
  AttendanceSession,
  NotificationRecord,
  AuditLog,
  SmsSettings,
  BranchAttendanceSummary,
  AutoAttendanceRunParams,
  AutoAttendanceResult,
  PortalMember,
  PortalRole,
} from './types';

interface StoredPortalMember extends PortalMember {
  passwordSalt: string;
  passwordHash: string;
}

function hashMemberPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyMemberPassword(password: string, salt: string, expectedHash: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function toSafeMember(member: StoredPortalMember): PortalMember {
  const { passwordSalt: _salt, passwordHash: _hash, ...safe } = member;
  return { ...safe };
}

export interface BranchSpec {
  program: 'B-Tech' | 'Diploma' | 'M-Tech' | 'MBA';
  department: string;
  fullName: string;
  durationYears: number;
  studentsPerYear: number;
  rollCode: string;
}

// Exact course catalog and student capacity specified by user
export const BRANCH_SPECS: BranchSpec[] = [
  // B-Tech Courses (4 Years each)
  { program: 'B-Tech', department: 'B-Tech CSE', fullName: 'B-Tech - Computer Science & Engineering', durationYears: 4, studentsPerYear: 60, rollCode: '05' },
  { program: 'B-Tech', department: 'B-Tech CSM', fullName: 'B-Tech - CSE (Artificial Intelligence & Machine Learning)', durationYears: 4, studentsPerYear: 52, rollCode: '66' },
  { program: 'B-Tech', department: 'B-Tech CSIT', fullName: 'B-Tech - Computer Science & Information Technology', durationYears: 4, studentsPerYear: 24, rollCode: '33' },
  { program: 'B-Tech', department: 'B-Tech CSD', fullName: 'B-Tech - CSE (Data Science)', durationYears: 4, studentsPerYear: 40, rollCode: '67' },
  { program: 'B-Tech', department: 'B-Tech Biotech', fullName: 'B-Tech - Biotechnology', durationYears: 4, studentsPerYear: 50, rollCode: '08' },
  { program: 'B-Tech', department: 'B-Tech Pharma', fullName: 'B-Tech - Pharmaceutical Engineering', durationYears: 4, studentsPerYear: 38, rollCode: '1R' },
  { program: 'B-Tech', department: 'B-Tech ECE', fullName: 'B-Tech - Electronics & Communication Engineering', durationYears: 4, studentsPerYear: 40, rollCode: '04' },
  { program: 'B-Tech', department: 'B-Tech EEE', fullName: 'B-Tech - Electrical & Electronics Engineering', durationYears: 4, studentsPerYear: 30, rollCode: '02' },

  // Diploma Courses (3 Years each)
  { program: 'Diploma', department: 'Diploma CSE', fullName: 'Diploma - Computer Engineering', durationYears: 3, studentsPerYear: 55, rollCode: '05' },
  { program: 'Diploma', department: 'Diploma EEE', fullName: 'Diploma - Electrical & Electronics Engineering', durationYears: 3, studentsPerYear: 40, rollCode: '02' },
  { program: 'Diploma', department: 'Diploma ECE', fullName: 'Diploma - Electronics & Communication Engineering', durationYears: 3, studentsPerYear: 45, rollCode: '04' },

  // M-Tech Courses (2 Years each)
  { program: 'M-Tech', department: 'M-Tech CSE', fullName: 'M-Tech - Computer Science & Engineering', durationYears: 2, studentsPerYear: 58, rollCode: '58' },
  { program: 'M-Tech', department: 'M-Tech EPS', fullName: 'M-Tech - Electrical Power Systems', durationYears: 2, studentsPerYear: 54, rollCode: '07' },
  { program: 'M-Tech', department: 'M-Tech DSCE', fullName: 'M-Tech - Digital Systems & Computer Electronics', durationYears: 2, studentsPerYear: 48, rollCode: '06' },

  // MBA Course (150 students across 2 Years = 75 per year)
  { program: 'MBA', department: 'MBA', fullName: 'Master of Business Administration (MBA)', durationYears: 2, studentsPerYear: 75, rollCode: '00' },
];

export const COLLEGE_COURSES = {
  collegeName: 'Mother Theressa College of Engineering and Technology',
  programs: ['B-Tech', 'M-Tech', 'Diploma', 'MBA'] as const,
  departments: BRANCH_SPECS.map((b) => ({
    id: b.department.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name: b.department,
    fullName: b.fullName,
    program: b.program,
    durationYears: b.durationYears,
    studentsPerYear: b.studentsPerYear,
    totalCapacity: b.studentsPerYear * b.durationYears,
  })),
};

// Realistic name pools for Telangana / AP / Peddapalli region
const FIRST_NAMES = [
  'Sai', 'Teja', 'Ananya', 'Vamshi', 'Sneha', 'Rahul', 'Praveen', 'Swathi', 'Akhil', 'Harika',
  'Srikanth', 'Divya', 'Manoj', 'Bhavani', 'Karthik', 'Sandhya', 'Rohit', 'Kavya', 'Varun', 'Pooja',
  'Pradeep', 'Meghana', 'Naveen', 'Keerthi', 'Ajay', 'Ramya', 'Suresh', 'Mounika', 'Mahesh', 'Deepthi',
  'Rajesh', 'Anusha', 'Kalyan', 'Lavanya', 'Tarun', 'Shravani', 'Charan', 'Gayathri', 'Vinay', 'Sushma',
  'Nikhil', 'Soundarya', 'Bharath', 'Yamini', 'Kiran', 'Sireesha', 'Sandeep', 'Manasa', 'Santosh', 'Tejaswini',
  'Harish', 'Pavani', 'Jagadeesh', 'Swapna', 'Naresh', 'Madhuri', 'Shiva', 'Pranitha', 'Vikram', 'Sravya',
  'Gowtham', 'Spandana', 'Raviteja', 'Aishwarya', 'Pavan', 'Chandana', 'Dinesh', 'Deepika', 'Venkat', 'Pallavi'
];

const LAST_NAMES = [
  'Reddy', 'Rao', 'Chary', 'Sharma', 'Goud', 'Varma', 'Iyer', 'Patel', 'Deshmukh', 'Kulkarni',
  'Nair', 'Dasgupta', 'Sen', 'Joshi', 'Chauhan', 'Saxena', 'Aggarwal', 'Patil', 'Babu', 'Krishna',
  'Murthy', 'Prasad', 'Kumar', 'Yadav', 'Sastry', 'Bhat', 'Mudhiraj', 'Vangala', 'Bojja', 'Gaddam',
  'Thota', 'Boda', 'Pendyala', 'Gurram', 'Samala', 'Durgam', 'Ravula', 'Komalla', 'Manda', 'Kallepalli',
  'Bandi', 'Chiluka', 'Gopu', 'Kondapalli', 'Mothe', 'Narra', 'Palle', 'Sriram', 'Tirumala', 'Vuppula'
];

const PARENT_NAMES = [
  'Ramesh', 'Venkat', 'Suresh', 'Koteswara', 'Satyanarayana', 'Nageshwar', 'Bhaskar', 'Mallesh',
  'Chandrasekhar', 'Rajender', 'Anjaneyulu', 'Subrahmanyam', 'Shankar', 'Srinivas', 'Prabhakar',
  'Lakshman', 'Kishan', 'Gopal', 'Sanjeeva', 'Devender', 'Prasad', 'Ramana', 'Mohan', 'Ravinder',
  'Anjaiah', 'Gangaiah', 'Balaiah', 'Muralidhar', 'Sudhakar', 'Narasimha'
];

// Hash function for reproducible student data
function hashSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// Generate the 2,226 exact students based on user parameters
function generateAllCollegeStudents(): Student[] {
  const students: Student[] = [];
  const yearNames = ['1st Year', '2nd Year', '3rd Year', '4th Year'];
  const yearPrefixes = ['24', '23', '22', '21']; // 24 = 1st yr, 23 = 2nd yr, 22 = 3rd yr, 21 = 4th yr

  for (const spec of BRANCH_SPECS) {
    for (let y = 0; y < spec.durationYears; y++) {
      const classYear = yearNames[y];
      const prefixYear = yearPrefixes[y];

      for (let i = 1; i <= spec.studentsPerYear; i++) {
        const numStr = i < 10 ? `0${i}` : `${i}`;
        let rollNumber = '';

        if (spec.program === 'B-Tech') {
          rollNumber = spec.rollCode === '1R'
            ? `${prefixYear}MT1R00${numStr}`
            : `${prefixYear}MT1A${spec.rollCode}${numStr}`;
        } else if (spec.program === 'Diploma') {
          rollNumber = `${prefixYear}MT1N${spec.rollCode}${numStr}`;
        } else if (spec.program === 'M-Tech') {
          rollNumber = `${prefixYear}MT1D${spec.rollCode}${numStr}`;
        } else if (spec.program === 'MBA') {
          rollNumber = `${prefixYear}MT1E00${numStr}`;
        }

        const seed = hashSeed(rollNumber);
        const firstName = FIRST_NAMES[seed % FIRST_NAMES.length];
        const lastName = LAST_NAMES[(seed >> 3) % LAST_NAMES.length];
        const fullName = `${firstName} ${lastName}`;

        const parentFirst = PARENT_NAMES[(seed >> 5) % PARENT_NAMES.length];
        const parentName = `${parentFirst} ${lastName}`;

        // Generate realistic 10-digit mobile number with +91 prefix
        const phoneSuffix = 10000000 + (seed % 89999999);
        const parentPhone = `+9198${phoneSuffix}`;

        // 98% consent opt-in, 2% opt-out
        const parentConsent = (seed % 50) !== 0;
        // All enrolled students active by default
        const active = true;

        const id = `std_${rollNumber.toLowerCase()}`;

        students.push({
          id,
          rollNumber,
          fullName,
          program: spec.program,
          department: spec.department,
          classYear,
          section: 'A',
          parentName,
          parentPhone,
          parentConsent,
          active,
          createdAt: '2024-08-01T09:00:00.000Z',
          updatedAt: '2024-08-01T09:00:00.000Z',
        });
      }
    }
  }

  return students;
}

export function getTodayString(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export class CollegeDatabase {
  private students: Map<string, Student> = new Map();
  private attendanceRecords: Map<string, AttendanceRecord> = new Map();
  private attendanceSessions: Map<string, AttendanceSession> = new Map();
  private notifications: Map<string, NotificationRecord> = new Map();
  private portalMembers: Map<string, StoredPortalMember> = new Map();
  private auditLogs: AuditLog[] = [];
  private smsSettings: SmsSettings;

  constructor() {
    const allStudents = generateAllCollegeStudents();
    for (const student of allStudents) {
      this.students.set(student.id, student);
    }

    this.smsSettings = {
      mockEnabled: true,
      mockScenario: 'mixed',
      simulatedDelayMs: 400,
      activeProvider: 'mock',
      languageMode: 'bilingual',
      collegeName: process.env.COLLEGE_NAME || 'Mother Theressa College of Engineering and Technology',
      collegePhone: process.env.COLLEGE_OFFICE_PHONE || '+91 8728 223456',
      smsSenderId: process.env.SMS_SENDER_ID || 'MTCETX',
      dltTemplateId: process.env.SMS_DLT_TEMPLATE_ID || '1207161234567890123',
      dltTemplateTeluguId: '1207169876543210987',
      realGatewayConfigured: {
        twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
        msg91: Boolean(process.env.SMS_API_KEY),
        fast2sms: Boolean(process.env.SMS_API_KEY),
      },
    };

    // Seed authorized MTCET portal members with salted scrypt password hashes
    this.seedPortalMembers();

    // Pre-populate realistic automated attendance for yesterday and today
    this.seedHistoricalData();
  }

  private seedPortalMembers() {
    const now = '2025-01-15T09:00:00.000Z';
    const initialMembers: Array<{
      id: string;
      name: string;
      email: string;
      password: string;
      role: PortalRole;
      department: string;
      phone: string;
    }> = [
      {
        id: 'usr_principal_01',
        name: 'Dr. K. V. Subba Rao',
        email: 'admin@mtcet.ac.in',
        password: process.env.MTCET_ADMIN_PASSWORD || 'Admin@1234',
        role: 'Dean / Administrator',
        department: 'College Administration',
        phone: '+91 8728 223456',
      },
      {
        id: 'usr_dean_02',
        name: 'Prof. S. R. Chary',
        email: 'attendance@mtcet.ac.in',
        password: process.env.MTCET_DEAN_PASSWORD || 'Dean@1234',
        role: 'HOD / Attendance Officer',
        department: 'Academic Affairs',
        phone: '+91 98480 22110',
      },
      {
        id: 'usr_hod_03',
        name: 'Prof. K. Venkatesh',
        email: 'hod.cse@mtcet.ac.in',
        password: process.env.MTCET_STAFF_PASSWORD || 'Staff@1234',
        role: 'Staff Coordinator',
        department: 'B-Tech CSE',
        phone: '+91 98480 33221',
      },
    ];

    for (const m of initialMembers) {
      const { salt, hash } = hashMemberPassword(m.password);
      this.portalMembers.set(m.id, {
        id: m.id,
        name: m.name,
        email: m.email.toLowerCase(),
        role: m.role,
        department: m.department,
        phone: m.phone,
        active: true,
        createdAt: now,
        updatedAt: now,
        createdBy: 'System Bootstrap',
        passwordSalt: salt,
        passwordHash: hash,
      });
    }
  }

  private seedHistoricalData() {
    const yesterday = getYesterdayString();
    const today = getTodayString();

    // Run automated daily attendance for yesterday across the entire college (91% attendance)
    this.runAutomatedAttendance({
      date: yesterday,
      scope: 'all',
      attendanceRate: 91,
      mode: 'biometric',
      dispatchSms: true,
      actor: 'Automated Campus Gate Biometrics',
    });

    // Run automated daily attendance for today across the entire college (89% attendance)
    this.runAutomatedAttendance({
      date: today,
      scope: 'all',
      attendanceRate: 89,
      mode: 'rfid_gate',
      dispatchSms: true,
      actor: 'Automated Campus Gate Biometrics',
    });
  }

  // --- Student Methods ---
  public getAllStudents(filters?: {
    program?: string;
    department?: string;
    classYear?: string;
    section?: string;
    search?: string;
    activeOnly?: boolean;
    page?: number;
    limit?: number;
  }): { students: Student[]; total: number; page: number; totalPages: number } {
    let list = Array.from(this.students.values());

    if (filters?.activeOnly) {
      list = list.filter((s) => s.active);
    }
    if (filters?.program && filters.program !== 'All' && filters.program !== 'All Programs') {
      list = list.filter((s) => s.program === filters.program);
    }
    if (filters?.department && filters.department !== 'All') {
      list = list.filter((s) => s.department === filters.department);
    }
    if (filters?.classYear && filters.classYear !== 'All') {
      list = list.filter((s) => s.classYear === filters.classYear);
    }
    if (filters?.section && filters.section !== 'All') {
      list = list.filter((s) => s.section === filters.section);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q) ||
          s.parentName.toLowerCase().includes(q) ||
          s.parentPhone.includes(q) ||
          s.department.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

    const total = list.length;
    const page = filters?.page || 1;
    const limit = filters?.limit ? Number(filters.limit) : total; // Default returns all or paginated
    const totalPages = Math.ceil(total / limit) || 1;

    const paginated = limit && limit < total ? list.slice((page - 1) * limit, page * limit) : list;

    return {
      students: paginated,
      total,
      page,
      totalPages,
    };
  }

  public getStudentById(id: string): Student | undefined {
    return this.students.get(id);
  }

  public createStudent(studentData: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>, actor: string): Student {
    const id = `std_${studentData.rollNumber.toLowerCase()}`;
    const now = new Date().toISOString();

    let program = studentData.program;
    if (!program) {
      if (studentData.department.startsWith('B-Tech')) program = 'B-Tech';
      else if (studentData.department.startsWith('M-Tech')) program = 'M-Tech';
      else if (studentData.department.startsWith('Diploma')) program = 'Diploma';
      else if (studentData.department.startsWith('MBA')) program = 'MBA';
    }

    const newStudent: Student = {
      ...studentData,
      id,
      program,
      createdAt: now,
      updatedAt: now,
    };

    this.students.set(id, newStudent);
    this.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'STUDENT_CREATED',
      entityType: 'student',
      entityId: id,
      details: `Added new student: ${newStudent.fullName} (${newStudent.rollNumber}, ${newStudent.department} - ${newStudent.classYear}) at Mother Theressa College`,
    });
    return newStudent;
  }

  public updateStudent(id: string, updates: Partial<Student>, actor: string): Student | null {
    const existing = this.students.get(id);
    if (!existing) return null;

    let program = updates.program || existing.program;
    if (updates.department && !updates.program) {
      if (updates.department.startsWith('B-Tech')) program = 'B-Tech';
      else if (updates.department.startsWith('M-Tech')) program = 'M-Tech';
      else if (updates.department.startsWith('Diploma')) program = 'Diploma';
      else if (updates.department.startsWith('MBA')) program = 'MBA';
    }

    const updated: Student = {
      ...existing,
      ...updates,
      id,
      program,
      updatedAt: new Date().toISOString(),
    };
    this.students.set(id, updated);
    this.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'STUDENT_UPDATED',
      entityType: 'student',
      entityId: id,
      details: `Updated student record for ${updated.fullName} (${updated.rollNumber})`,
    });
    return updated;
  }

  public toggleStudentActive(id: string, actor: string): Student | null {
    const existing = this.students.get(id);
    if (!existing) return null;

    const updated: Student = {
      ...existing,
      active: !existing.active,
      updatedAt: new Date().toISOString(),
    };
    this.students.set(id, updated);
    this.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: updated.active ? 'STUDENT_ACTIVATED' : 'STUDENT_DEACTIVATED',
      entityType: 'student',
      entityId: id,
      details: `${updated.active ? 'Reactivated' : 'Deactivated'} student: ${updated.fullName} (${updated.rollNumber})`,
    });
    return updated;
  }

  // --- Automated Attendance Engine ---
  public runAutomatedAttendance(
    params: AutoAttendanceRunParams & { actor?: string }
  ): AutoAttendanceResult {
    const date = params.date || getTodayString();
    const targetScope = params.scope || 'all';
    const rate = Math.min(Math.max(params.attendanceRate || 90, 60), 99);
    const mode = params.mode || 'biometric';
    const dispatchSms = params.dispatchSms !== false;
    const actor = params.actor || 'Automated College Attendance Engine';
    const now = new Date().toISOString();

    // Filter students to apply attendance
    let targetStudents = Array.from(this.students.values()).filter((s) => s.active);

    if (targetScope === 'program' && params.program && params.program !== 'All' && params.program !== 'All Programs') {
      targetStudents = targetStudents.filter((s) => s.program === params.program);
    } else if (targetScope === 'department' && params.department && params.department !== 'All') {
      targetStudents = targetStudents.filter((s) => s.department === params.department);
      if (params.classYear && params.classYear !== 'All') {
        targetStudents = targetStudents.filter((s) => s.classYear === params.classYear);
      }
    }

    let presentTotal = 0;
    let absentTotal = 0;
    let lateTotal = 0;
    let smsDispatched = 0;

    // Map by session key: `${date}_${department}_${classYear}_${section}`
    const sessionMap = new Map<
      string,
      {
        department: string;
        classYear: string;
        section: string;
        total: number;
        present: number;
        absent: number;
        late: number;
      }
    >();

    for (const student of targetStudents) {
      const sessionKey = `${date}_${student.department}_${student.classYear}_${student.section}`;
      if (!sessionMap.has(sessionKey)) {
        sessionMap.set(sessionKey, {
          department: student.department,
          classYear: student.classYear,
          section: student.section,
          total: 0,
          present: 0,
          absent: 0,
          late: 0,
        });
      }
      const sess = sessionMap.get(sessionKey)!;
      sess.total++;

      // Deterministic calculation based on student roll and date
      const hashVal = hashSeed(`${student.rollNumber}_${date}`);
      const normalizedScore = (hashVal % 100) + 1; // 1 to 100

      let status: 'present' | 'absent' | 'late' = 'present';
      let remarks = '';

      if (normalizedScore <= rate) {
        status = 'present';
        presentTotal++;
        sess.present++;
      } else if (normalizedScore <= rate + 3) {
        status = 'late';
        remarks = 'Arrived 09:22 AM (Automated Biometric)';
        lateTotal++;
        sess.late++;
      } else {
        status = 'absent';
        remarks = 'Not checked in by 09:30 AM cut-off';
        absentTotal++;
        sess.absent++;
      }

      // Record attendance record
      const recId = `rec_${sessionKey}_${student.id}`;
      this.attendanceRecords.set(recId, {
        id: recId,
        studentId: student.id,
        date,
        department: student.department,
        classYear: student.classYear,
        section: student.section,
        status,
        markedAt: `${date}T09:30:00.000Z`,
        markedBy: actor,
        remarks,
      });

      // Automated parent notification for absentees (Bilingual English & Telugu)
      if (status === 'absent' && dispatchSms) {
        const notifId = `notif_${date}_${student.id}`;
        const enText = `Dear Parent/Guardian, your child ${student.fullName}, Roll No. ${student.rollNumber}, has been marked absent at ${this.smsSettings.collegeName} on ${date}. Please contact the college office at ${this.smsSettings.collegePhone} if you have any questions.`;
        const teText = `గౌరవనీయులైన తల్లిదండ్రులు/సంరక్షకులకు, మీ కుమారుడు/కుమార్తె ${student.fullName} (రోల్ నెం: ${student.rollNumber}), ${date} తేదీన ${this.smsSettings.collegeName} కళాశాలకు రాలేదు (హాజరు కాలేదు). ఏవైనా సందేహాలుంటే కళాశాల కార్యాలయం ${this.smsSettings.collegePhone} నంబరులో సంప్రదించండి.`;
        const msgText = `[MTCET Attendance Alert / హాజరు హెచ్చరిక]\n${enText}\n\n[తెలుగు వివరణ]:\n${teText}`;

        // 94% delivered, 4% sent, 2% failed
        const deliveryRoll = (hashVal >> 4) % 100;
        let smsStatus: 'delivered' | 'sent' | 'failed' = 'delivered';
        let errorMessage: string | undefined = undefined;

        if (deliveryRoll >= 98) {
          smsStatus = 'failed';
          errorMessage = 'Carrier timeout: Subscriber network unreachable';
        } else if (deliveryRoll >= 94) {
          smsStatus = 'sent';
        }

        this.notifications.set(notifId, {
          id: notifId,
          studentId: student.id,
          studentName: student.fullName,
          rollNumber: student.rollNumber,
          parentName: student.parentName,
          parentPhone: student.parentPhone,
          date,
          department: student.department,
          classYear: student.classYear,
          section: student.section,
          messageText: msgText,
          messageEnglish: enText,
          messageTelugu: teText,
          language: 'bilingual',
          status: smsStatus,
          provider: 'mock',
          isMock: true,
          mockScenario: this.smsSettings.mockScenario,
          providerMessageId: `MTCET_AUTOSMS_${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          retryCount: smsStatus === 'failed' ? 1 : 0,
          maxRetries: 3,
          lastAttemptAt: `${date}T09:35:00.000Z`,
          deliveredAt: smsStatus === 'delivered' ? `${date}T09:35:05.000Z` : undefined,
          errorMessage,
          createdAt: `${date}T09:35:00.000Z`,
        });

        smsDispatched++;
      }
    }

    // Finalize all updated sessions
    let sessionsUpdated = 0;
    for (const [sessionKey, sess] of sessionMap.entries()) {
      const existing = this.attendanceSessions.get(sessionKey);
      this.attendanceSessions.set(sessionKey, {
        id: sessionKey,
        date,
        department: sess.department,
        classYear: sess.classYear,
        section: sess.section,
        status: 'finalized',
        totalStudents: sess.total,
        presentCount: sess.present,
        absentCount: sess.absent,
        lateCount: sess.late,
        unmarkedCount: 0,
        finalizedAt: now,
        finalizedBy: actor,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      });
      sessionsUpdated++;
    }

    const totalMarked = presentTotal + absentTotal + lateTotal;
    const overallPct = totalMarked > 0 ? Math.round((presentTotal / totalMarked) * 100) : 0;

    this.addAuditLog({
      performedBy: actor,
      role: 'Attendance Automation',
      action: 'AUTOMATED_ATTENDANCE_COMPLETED',
      entityType: 'attendance',
      details: `Completed automated ${mode.toUpperCase()} attendance for ${targetStudents.length} students on ${date}. Present: ${presentTotal}, Absent: ${absentTotal}, Late: ${lateTotal} (${overallPct}%). Dispatched ${smsDispatched} automated parent alerts.`,
    });

    const branchBreakdown = this.getBranchOverview(date);

    return {
      date,
      totalStudents: targetStudents.length,
      presentCount: presentTotal,
      absentCount: absentTotal,
      lateCount: lateTotal,
      attendancePercentage: overallPct,
      sessionsUpdated,
      smsDispatched,
      mode,
      scope: targetScope,
      branchBreakdown,
    };
  }

  // --- Branch-by-Branch Matrix Overview ---
  public getBranchOverview(date: string = getTodayString()): BranchAttendanceSummary[] {
    const result: BranchAttendanceSummary[] = [];

    for (const spec of BRANCH_SPECS) {
      const branchStudents = Array.from(this.students.values()).filter(
        (s) => s.department === spec.department && s.active
      );

      let present = 0;
      let absent = 0;
      let late = 0;
      let unmarked = 0;

      for (const student of branchStudents) {
        const key = `rec_${date}_${student.department}_${student.classYear}_${student.section}_${student.id}`;
        const rec = this.attendanceRecords.get(key);
        if (!rec) {
          unmarked++;
        } else if (rec.status === 'present') {
          present++;
        } else if (rec.status === 'absent') {
          absent++;
        } else if (rec.status === 'late') {
          late++;
        }
      }

      const totalMarked = present + absent + late;
      const rate = totalMarked > 0 ? Math.round((present / totalMarked) * 100) : 0;

      result.push({
        department: spec.department,
        fullName: spec.fullName,
        program: spec.program,
        durationYears: spec.durationYears,
        studentsPerYear: spec.studentsPerYear,
        totalEnrolled: branchStudents.length,
        presentCount: present,
        absentCount: absent,
        lateCount: late,
        unmarkedCount: unmarked,
        attendanceRate: rate,
      });
    }

    return result;
  }

  // Defaulter Radar (< 75% attendance)
  public getDefaulters(threshold: number = 75): {
    student: Student;
    presentDays: number;
    totalDays: number;
    attendanceRate: number;
  }[] {
    const defaulters: {
      student: Student;
      presentDays: number;
      totalDays: number;
      attendanceRate: number;
    }[] = [];

    // Calculate across all stored records
    const studentHistory = new Map<string, { present: number; total: number }>();

    for (const rec of this.attendanceRecords.values()) {
      if (!studentHistory.has(rec.studentId)) {
        studentHistory.set(rec.studentId, { present: 0, total: 0 });
      }
      const h = studentHistory.get(rec.studentId)!;
      h.total++;
      if (rec.status === 'present') h.present++;
    }

    for (const [studentId, stats] of studentHistory.entries()) {
      if (stats.total > 0) {
        const rate = Math.round((stats.present / stats.total) * 100);
        if (rate < threshold) {
          const student = this.students.get(studentId);
          if (student && student.active) {
            defaulters.push({
              student,
              presentDays: stats.present,
              totalDays: stats.total,
              attendanceRate: rate,
            });
          }
        }
      }
    }

    return defaulters.sort((a, b) => a.attendanceRate - b.attendanceRate);
  }

  // --- Attendance Methods ---
  public getAttendanceSession(date: string, department: string, classYear: string, section: string): AttendanceSession | undefined {
    const sessionId = `${date}_${department}_${classYear}_${section}`;
    return this.attendanceSessions.get(sessionId);
  }

  public getAttendanceRecords(date: string, department: string, classYear: string, section: string): AttendanceRecord[] {
    const result: AttendanceRecord[] = [];
    for (const record of this.attendanceRecords.values()) {
      if (record.date === date && record.department === department && record.classYear === classYear && record.section === section) {
        result.push(record);
      }
    }
    return result;
  }

  public saveAttendanceDraft(
    date: string,
    department: string,
    classYear: string,
    section: string,
    records: { studentId: string; status: 'present' | 'absent' | 'late'; remarks?: string }[],
    actor: string
  ): AttendanceSession {
    const sessionId = `${date}_${department}_${classYear}_${section}`;
    const now = new Date().toISOString();

    const existingSession = this.attendanceSessions.get(sessionId);

    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;

    for (const item of records) {
      const recId = `rec_${sessionId}_${item.studentId}`;
      if (item.status === 'present') presentCount++;
      if (item.status === 'absent') absentCount++;
      if (item.status === 'late') lateCount++;

      this.attendanceRecords.set(recId, {
        id: recId,
        studentId: item.studentId,
        date,
        department,
        classYear,
        section,
        status: item.status,
        markedAt: now,
        markedBy: actor,
        remarks: item.remarks,
      });
    }

    const totalStudents = records.length;
    const session: AttendanceSession = {
      id: sessionId,
      date,
      department,
      classYear,
      section,
      status: existingSession?.status === 'finalized' ? 'finalized' : 'draft',
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      unmarkedCount: 0,
      createdAt: existingSession?.createdAt || now,
      updatedAt: now,
      finalizedAt: existingSession?.finalizedAt,
      finalizedBy: existingSession?.finalizedBy,
    };

    this.attendanceSessions.set(sessionId, session);

    this.addAuditLog({
      performedBy: actor,
      role: 'Staff Coordinator',
      action: 'ATTENDANCE_SAVED_DRAFT',
      entityType: 'attendance',
      entityId: sessionId,
      details: `Saved attendance draft for ${department} ${classYear} Sec ${section} on ${date}. Present: ${presentCount}, Absent: ${absentCount}, Late: ${lateCount}.`,
    });

    return session;
  }

  public finalizeAttendance(
    date: string,
    department: string,
    classYear: string,
    section: string,
    actor: string
  ): { session: AttendanceSession; absentStudents: Student[] } {
    const sessionId = `${date}_${department}_${classYear}_${section}`;
    const now = new Date().toISOString();

    const existingSession = this.attendanceSessions.get(sessionId);
    if (!existingSession) {
      throw new Error(`Cannot finalize attendance before marking draft records.`);
    }

    const absentStudentIds: string[] = [];
    for (const record of this.attendanceRecords.values()) {
      if (record.date === date && record.department === department && record.classYear === classYear && record.section === section) {
        if (record.status === 'absent') {
          absentStudentIds.push(record.studentId);
        }
      }
    }

    const absentStudents: Student[] = [];
    for (const id of absentStudentIds) {
      const student = this.students.get(id);
      if (student && student.active) {
        absentStudents.push(student);
      }
    }

    const finalizedSession: AttendanceSession = {
      ...existingSession,
      status: 'finalized',
      finalizedAt: now,
      finalizedBy: actor,
      updatedAt: now,
    };

    this.attendanceSessions.set(sessionId, finalizedSession);

    this.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'ATTENDANCE_FINALIZED',
      entityType: 'attendance',
      entityId: sessionId,
      details: `Finalized attendance for ${department} ${classYear} Sec ${section} on ${date}. ${absentStudents.length} absent students detected for parent notification.`,
    });

    return { session: finalizedSession, absentStudents };
  }

  // --- Notification Methods ---
  public getNotifications(filters?: { status?: string; date?: string; department?: string; search?: string }): NotificationRecord[] {
    let list = Array.from(this.notifications.values());

    if (filters?.status && filters.status !== 'All') {
      list = list.filter((n) => n.status === filters.status);
    }
    if (filters?.date) {
      list = list.filter((n) => n.date === filters.date);
    }
    if (filters?.department && filters.department !== 'All') {
      list = list.filter((n) => n.department === filters.department);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (n) =>
          n.studentName.toLowerCase().includes(q) ||
          n.rollNumber.toLowerCase().includes(q) ||
          n.parentName.toLowerCase().includes(q) ||
          n.parentPhone.includes(q) ||
          n.department.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getNotificationById(id: string): NotificationRecord | undefined {
    return this.notifications.get(id);
  }

  public getNotificationByStudentAndDate(studentId: string, date: string): NotificationRecord | undefined {
    const key = `notif_${date}_${studentId}`;
    return this.notifications.get(key);
  }

  public saveNotification(notification: NotificationRecord): void {
    this.notifications.set(notification.id, notification);
  }

  // --- Settings & Mock Controls ---
  public getSmsSettings(): SmsSettings {
    this.smsSettings.realGatewayConfigured = {
      twilio: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
      msg91: Boolean(process.env.SMS_API_KEY),
      fast2sms: Boolean(process.env.SMS_API_KEY),
    };
    return { ...this.smsSettings };
  }

  public updateSmsSettings(updates: Partial<SmsSettings>, actor: string): SmsSettings {
    this.smsSettings = {
      ...this.smsSettings,
      ...updates,
      activeProvider: updates.mockEnabled === false ? (updates.activeProvider || 'twilio') : (updates.activeProvider || 'mock'),
    };

    this.addAuditLog({
      performedBy: actor,
      role: 'Administrator',
      action: 'SMS_SETTINGS_UPDATED',
      entityType: 'sms_settings',
      details: `Updated SMS configuration: Mock Mode = ${this.smsSettings.mockEnabled ? 'ON' : 'OFF'}, Scenario = ${this.smsSettings.mockScenario}, Provider = ${this.smsSettings.activeProvider}, Delay = ${this.smsSettings.simulatedDelayMs}ms`,
    });

    return this.getSmsSettings();
  }

  // --- Portal Members & Authentication ---
  public verifyMemberCredentials(email: string, password: string): { member?: PortalMember; error?: string } {
    const normalizedEmail = email.trim().toLowerCase();

    // Backward-compatible legacy email alias mapping to primary seeded accounts
    const legacyAliases: Record<string, string> = {
      'admin@apex.edu': 'admin@mtcet.ac.in',
      'dean.attendance@apex.edu': 'attendance@mtcet.ac.in',
      'coordinator@apex.edu': 'hod.cse@mtcet.ac.in',
    };
    const lookupEmail = legacyAliases[normalizedEmail] || normalizedEmail;

    const member = Array.from(this.portalMembers.values()).find(
      (m) => m.email.toLowerCase() === lookupEmail
    );

    if (!member) {
      return { error: 'Invalid email or password. Please verify credentials.' };
    }

    if (!verifyMemberPassword(password, member.passwordSalt, member.passwordHash)) {
      return { error: 'Invalid email or password. Please verify credentials.' };
    }

    if (!member.active) {
      return { error: 'This portal account is deactivated. Contact the Administrator to restore access.' };
    }

    member.lastLoginAt = new Date().toISOString();
    member.updatedAt = member.lastLoginAt;
    this.portalMembers.set(member.id, member);

    return { member: toSafeMember(member) };
  }

  public getPortalMembers(filters?: { role?: string; search?: string }): PortalMember[] {
    let list = Array.from(this.portalMembers.values()).map(toSafeMember);

    if (filters?.role && filters.role !== 'All') {
      list = list.filter((m) => m.role === filters.role);
    }

    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          (m.department || '').toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getPortalMemberById(id: string): PortalMember | undefined {
    const found = this.portalMembers.get(id);
    return found ? toSafeMember(found) : undefined;
  }

  private countActiveAdmins(excludeId?: string): number {
    return Array.from(this.portalMembers.values()).filter(
      (m) => m.id !== excludeId && m.active && m.role === 'Dean / Administrator'
    ).length;
  }

  public createPortalMember(
    input: {
      name: string;
      email: string;
      password: string;
      role: PortalRole;
      department?: string;
      phone?: string;
      active?: boolean;
    },
    actor: string
  ): PortalMember {
    const normalizedEmail = input.email.trim().toLowerCase();
    const duplicate = Array.from(this.portalMembers.values()).some(
      (m) => m.email.toLowerCase() === normalizedEmail
    );
    if (duplicate) {
      throw new Error(`A portal member with email "${normalizedEmail}" already exists.`);
    }

    const now = new Date().toISOString();
    const id = `usr_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const { salt, hash } = hashMemberPassword(input.password);

    const record: StoredPortalMember = {
      id,
      name: input.name.trim(),
      email: normalizedEmail,
      role: input.role,
      department: input.department?.trim() || 'General / All Branches',
      phone: input.phone?.trim() || undefined,
      active: input.active ?? true,
      createdAt: now,
      updatedAt: now,
      createdBy: actor,
      passwordSalt: salt,
      passwordHash: hash,
    };

    this.portalMembers.set(id, record);

    this.addAuditLog({
      performedBy: actor,
      role: 'Dean / Administrator',
      action: 'PORTAL_MEMBER_CREATED',
      entityType: 'member',
      entityId: id,
      details: `Added portal member ${record.name} (${record.email}) with role "${record.role}" for ${record.department}.`,
    });

    return toSafeMember(record);
  }

  public updatePortalMember(
    id: string,
    updates: {
      name?: string;
      email?: string;
      role?: PortalRole;
      department?: string;
      phone?: string;
      active?: boolean;
    },
    actor: string
  ): PortalMember | null {
    const existing = this.portalMembers.get(id);
    if (!existing) return null;

    if (updates.email) {
      const normalizedEmail = updates.email.trim().toLowerCase();
      const duplicate = Array.from(this.portalMembers.values()).some(
        (m) => m.id !== id && m.email.toLowerCase() === normalizedEmail
      );
      if (duplicate) {
        throw new Error(`Another portal member already uses "${normalizedEmail}".`);
      }
    }

    const nextRole = updates.role ?? existing.role;
    const nextActive = updates.active ?? existing.active;

    if (
      existing.role === 'Dean / Administrator' &&
      existing.active &&
      (nextRole !== 'Dean / Administrator' || !nextActive) &&
      this.countActiveAdmins(id) === 0
    ) {
      throw new Error('Cannot demote or deactivate the last active Dean / Administrator account.');
    }

    const updated: StoredPortalMember = {
      ...existing,
      name: updates.name !== undefined ? updates.name.trim() : existing.name,
      email: updates.email !== undefined ? updates.email.trim().toLowerCase() : existing.email,
      role: nextRole,
      department: updates.department !== undefined ? updates.department.trim() : existing.department,
      phone: updates.phone !== undefined ? updates.phone.trim() || undefined : existing.phone,
      active: nextActive,
      updatedAt: new Date().toISOString(),
    };

    this.portalMembers.set(id, updated);

    this.addAuditLog({
      performedBy: actor,
      role: 'Dean / Administrator',
      action: 'PORTAL_MEMBER_UPDATED',
      entityType: 'member',
      entityId: id,
      details: `Updated portal member ${updated.name} (${updated.email}) — Role: ${updated.role}, Status: ${updated.active ? 'Active' : 'Suspended'}.`,
    });

    return toSafeMember(updated);
  }

  public resetMemberPassword(id: string, newPassword: string, actor: string): PortalMember | null {
    const existing = this.portalMembers.get(id);
    if (!existing) return null;

    const { salt, hash } = hashMemberPassword(newPassword);
    const updated: StoredPortalMember = {
      ...existing,
      passwordSalt: salt,
      passwordHash: hash,
      updatedAt: new Date().toISOString(),
    };
    this.portalMembers.set(id, updated);

    this.addAuditLog({
      performedBy: actor,
      role: 'Dean / Administrator',
      action: 'PORTAL_MEMBER_PASSWORD_RESET',
      entityType: 'member',
      entityId: id,
      details: `Reset portal sign-in password for ${updated.name} (${updated.email}).`,
    });

    return toSafeMember(updated);
  }

  public deletePortalMember(id: string, actor: string, currentUserId: string): boolean {
    const existing = this.portalMembers.get(id);
    if (!existing) return false;

    if (id === currentUserId) {
      throw new Error('You cannot delete your own currently signed-in account.');
    }

    if (existing.role === 'Dean / Administrator' && existing.active && this.countActiveAdmins(id) === 0) {
      throw new Error('Cannot delete the last active Dean / Administrator account.');
    }

    this.portalMembers.delete(id);

    this.addAuditLog({
      performedBy: actor,
      role: 'Dean / Administrator',
      action: 'PORTAL_MEMBER_DELETED',
      entityType: 'member',
      entityId: id,
      details: `Removed portal sign-in access for ${existing.name} (${existing.email}).`,
    });

    return true;
  }

  // --- Audit Logs ---
  public addAuditLog(log: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const entry: AuditLog = {
      ...log,
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
    return entry;
  }

  public getAuditLogs(limit: number = 100): AuditLog[] {
    return this.auditLogs.slice(0, limit);
  }

  // --- Dashboard Aggregations ---
  public getDashboardStats(date: string = getTodayString()) {
    const totalStudents = Array.from(this.students.values()).filter((s) => s.active).length;

    const dateRecords = Array.from(this.attendanceRecords.values()).filter((r) => r.date === date);
    const presentToday = dateRecords.filter((r) => r.status === 'present').length;
    const absentToday = dateRecords.filter((r) => r.status === 'absent').length;
    const lateToday = dateRecords.filter((r) => r.status === 'late').length;

    const totalMarked = presentToday + absentToday + lateToday;
    const attendancePercentage = totalMarked > 0 ? Math.round((presentToday / totalMarked) * 100) : 0;

    const allNotifications = Array.from(this.notifications.values());
    const dateNotifications = allNotifications.filter((n) => n.date === date);

    const smsSent = dateNotifications.filter((n) => n.status === 'sent' || n.status === 'delivered').length;
    const smsDelivered = dateNotifications.filter((n) => n.status === 'delivered').length;
    const smsFailed = dateNotifications.filter((n) => n.status === 'failed').length;
    const smsPending = dateNotifications.filter((n) => n.status === 'pending').length;

    const absentStudentDetails = dateRecords
      .filter((r) => r.status === 'absent')
      .map((r) => {
        const student = this.students.get(r.studentId);
        const notif = this.getNotificationByStudentAndDate(r.studentId, date);
        return {
          studentId: r.studentId,
          fullName: student?.fullName || 'Unknown Student',
          rollNumber: student?.rollNumber || 'N/A',
          department: r.department,
          classYear: r.classYear,
          section: r.section,
          parentName: student?.parentName || 'N/A',
          parentPhone: student?.parentPhone || 'N/A',
          parentConsent: student?.parentConsent ?? true,
          notificationStatus: notif ? notif.status : 'unnotified',
          notificationError: notif?.errorMessage,
          notificationId: notif?.id,
        };
      });

    // 7-day trend
    const trendMap = new Map<string, { date: string; present: number; absent: number; late: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      trendMap.set(ds, { date: ds, present: 0, absent: 0, late: 0 });
    }

    for (const r of this.attendanceRecords.values()) {
      if (trendMap.has(r.date)) {
        const item = trendMap.get(r.date)!;
        if (r.status === 'present') item.present++;
        if (r.status === 'absent') item.absent++;
        if (r.status === 'late') item.late++;
      }
    }

    const branchBreakdown = this.getBranchOverview(date);

    return {
      date,
      totalStudents,
      presentToday,
      absentToday,
      lateToday,
      totalMarked,
      attendancePercentage,
      smsMetrics: {
        total: dateNotifications.length,
        sent: smsSent,
        delivered: smsDelivered,
        failed: smsFailed,
        pending: smsPending,
      },
      absentStudentDetails,
      trend: Array.from(trendMap.values()),
      smsConfig: this.getSmsSettings(),
      courses: COLLEGE_COURSES,
      branchBreakdown,
    };
  }
}

export const db = new CollegeDatabase();
