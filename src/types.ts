export type AttendanceStatus = 'present' | 'absent' | 'late' | 'unmarked';

export interface Student {
  id: string;
  rollNumber: string;
  fullName: string;
  program?: 'B-Tech' | 'M-Tech' | 'Diploma' | 'MBA';
  department: string;
  classYear: string;
  section: string;
  parentName: string;
  parentPhone: string;
  parentConsent: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  department: string;
  classYear: string;
  section: string;
  status: AttendanceStatus;
  markedAt: string;
  markedBy: string;
  remarks?: string;
}

export interface AttendanceSession {
  id: string;
  date: string;
  department: string;
  classYear: string;
  section: string;
  status: 'draft' | 'finalized';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  unmarkedCount: number;
  finalizedAt?: string;
  finalizedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type SmsDeliveryStatus = 'pending' | 'sent' | 'delivered' | 'failed';

export type SmsMockScenario = 
  | 'perfect' 
  | 'mixed' 
  | 'network_flake' 
  | 'dnd_blocked' 
  | 'invalid_numbers';

export interface NotificationRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  parentName: string;
  parentPhone: string;
  date: string;
  department: string;
  classYear: string;
  section: string;
  messageText: string;
  messageEnglish?: string;
  messageTelugu?: string;
  language?: 'bilingual' | 'english' | 'telugu';
  status: SmsDeliveryStatus;
  provider: 'mock' | 'twilio' | 'msg91' | 'fast2sms';
  isMock: boolean;
  mockScenario?: SmsMockScenario;
  providerMessageId?: string;
  errorCode?: string;
  errorMessage?: string;
  retryCount: number;
  maxRetries: number;
  lastAttemptAt: string;
  deliveredAt?: string;
  createdAt: string;
}

export type PortalRole = 'Dean / Administrator' | 'HOD / Attendance Officer' | 'Staff Coordinator';

export interface PortalMember {
  id: string;
  name: string;
  email: string;
  role: PortalRole;
  department?: string;
  phone?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  createdBy?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  performedBy: string;
  role: string;
  action: string;
  entityType: 'student' | 'attendance' | 'notification' | 'sms_settings' | 'auth' | 'member';
  entityId?: string;
  details: string;
  ipAddress?: string;
}

export interface SmsSettings {
  mockEnabled: boolean;
  mockScenario: SmsMockScenario;
  simulatedDelayMs: number;
  activeProvider: 'mock' | 'twilio' | 'msg91' | 'fast2sms';
  languageMode: 'bilingual' | 'english' | 'telugu';
  collegeName: string;
  collegePhone: string;
  smsSenderId: string;
  dltTemplateId: string;
  dltTemplateTeluguId?: string;
  realGatewayConfigured: {
    twilio: boolean;
    msg91: boolean;
    fast2sms: boolean;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: PortalRole;
  department?: string;
}

export interface DashboardStats {
  date: string;
  totalStudents: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  totalMarked: number;
  attendancePercentage: number;
  smsMetrics: {
    total: number;
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
  };
  absentStudentDetails: {
    studentId: string;
    fullName: string;
    rollNumber: string;
    department: string;
    classYear: string;
    section: string;
    parentName: string;
    parentPhone: string;
    parentConsent: boolean;
    notificationStatus: string;
    notificationError?: string;
    notificationId?: string;
  }[];
  trend: {
    date: string;
    present: number;
    absent: number;
    late: number;
  }[];
  smsConfig: SmsSettings;
  branchBreakdown?: BranchAttendanceSummary[];
}

export interface BranchAttendanceSummary {
  department: string;
  fullName: string;
  program: 'B-Tech' | 'Diploma' | 'M-Tech' | 'MBA';
  durationYears: number;
  studentsPerYear: number;
  totalEnrolled: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  unmarkedCount: number;
  attendanceRate: number;
}

export interface AutoAttendanceRunParams {
  date?: string;
  scope?: 'all' | 'program' | 'department';
  program?: string;
  department?: string;
  classYear?: string;
  attendanceRate?: number;
  mode?: 'biometric' | 'facial_ai' | 'rfid_gate' | 'daily_auto';
  dispatchSms?: boolean;
}

export interface AutoAttendanceResult {
  date: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendancePercentage: number;
  sessionsUpdated: number;
  smsDispatched: number;
  mode: string;
  scope: string;
  branchBreakdown: BranchAttendanceSummary[];
}

