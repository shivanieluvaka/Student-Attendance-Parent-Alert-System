import {
  Student,
  AttendanceSession,
  AttendanceRecord,
  NotificationRecord,
  SmsSettings,
  AuditLog,
  User,
  DashboardStats,
  PortalMember,
  PortalRole,
} from '../types';

class ApiClient {
  // Held strictly in JS memory (never localStorage/sessionStorage)
  private token: string | null = null;
  private user: User | null = null;

  public getToken(): string | null {
    return this.token;
  }

  public getUser(): User | null {
    return this.user;
  }

  public isAuthenticated(): boolean {
    return Boolean(this.token && this.user);
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`/api${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 && endpoint !== '/auth/login') {
        this.token = null;
        this.user = null;
      }
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data as T;
  }

  // --- Auth ---
  public async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const res = await this.request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    this.token = res.token;
    this.user = res.user;
    return res;
  }

  public async fetchMe(): Promise<{ user: User }> {
    const res = await this.request<{ user: User }>('/auth/me');
    this.user = res.user;
    return res;
  }

  public logout(): void {
    const currentToken = this.token;
    this.token = null;
    this.user = null;
    if (currentToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentToken}`,
        },
      }).catch(() => {});
    }
  }

  // --- Students ---
  public async getStudents(filters?: {
    program?: string;
    department?: string;
    classYear?: string;
    section?: string;
    search?: string;
    activeOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ students: Student[]; total?: number; page?: number; totalPages?: number }> {
    const params = new URLSearchParams();
    if (filters?.program) params.append('program', filters.program);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.classYear) params.append('classYear', filters.classYear);
    if (filters?.section) params.append('section', filters.section);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.activeOnly) params.append('activeOnly', 'true');
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));

    return this.request<{ students: Student[]; total?: number; page?: number; totalPages?: number }>(`/students?${params.toString()}`);
  }

  public async createStudent(data: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ student: Student }> {
    return this.request<{ student: Student }>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async updateStudent(id: string, data: Partial<Student>): Promise<{ student: Student }> {
    return this.request<{ student: Student }>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async toggleStudentActive(id: string): Promise<{ student: Student }> {
    return this.request<{ student: Student }>(`/students/${id}/toggle-active`, {
      method: 'PATCH',
    });
  }

  // --- Attendance ---
  public async getAttendance(params: {
    date: string;
    department: string;
    classYear: string;
    section: string;
  }): Promise<{
    date: string;
    department: string;
    classYear: string;
    section: string;
    session: AttendanceSession;
    roster: {
      student: Student;
      status: 'present' | 'absent' | 'late' | 'unmarked';
      remarks: string;
      markedAt?: string;
      markedBy?: string;
    }[];
  }> {
    const q = new URLSearchParams(params);
    return this.request(`/attendance?${q.toString()}`);
  }

  public async saveAttendanceDraft(data: {
    date: string;
    department: string;
    classYear: string;
    section: string;
    records: { studentId: string; status: 'present' | 'absent' | 'late'; remarks?: string }[];
  }): Promise<{ session: AttendanceSession; message: string }> {
    return this.request('/attendance/draft', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async finalizeAttendance(data: {
    date: string;
    department: string;
    classYear: string;
    section: string;
    records?: { studentId: string; status: 'present' | 'absent' | 'late'; remarks?: string }[];
  }): Promise<{
    session: AttendanceSession;
    absentCount: number;
    batchResult: { total: number; dispatched: number; skippedNoConsent: number; alreadySent: number };
    message: string;
  }> {
    return this.request('/attendance/finalize', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async autoRunAttendance(params: import('../types').AutoAttendanceRunParams): Promise<{
    success: boolean;
    result: import('../types').AutoAttendanceResult;
    message: string;
  }> {
    return this.request('/attendance/auto-run', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  public async getBranchOverview(date?: string): Promise<{
    date: string;
    branches: import('../types').BranchAttendanceSummary[];
  }> {
    const q = date ? `?date=${encodeURIComponent(date)}` : '';
    return this.request(`/attendance/branch-overview${q}`);
  }

  public async getDefaulters(threshold: number = 75): Promise<{
    threshold: number;
    count: number;
    defaulters: {
      student: Student;
      presentDays: number;
      totalDays: number;
      attendanceRate: number;
    }[];
  }> {
    return this.request(`/attendance/defaulters?threshold=${threshold}`);
  }

  // --- Notifications ---
  public async getNotifications(filters?: {
    status?: string;
    date?: string;
    department?: string;
    search?: string;
  }): Promise<{ notifications: NotificationRecord[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.date) params.append('date', filters.date);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.search) params.append('search', filters.search);

    return this.request<{ notifications: NotificationRecord[] }>(`/notifications?${params.toString()}`);
  }

  public async previewNotification(params: {
    studentName?: string;
    rollNumber?: string;
    date?: string;
    languageMode?: 'bilingual' | 'english' | 'telugu';
  }): Promise<{
    message: string;
    messageEnglish?: string;
    messageTelugu?: string;
    messageBilingual?: string;
    characterCount: number;
    smsParts: number;
    languageMode?: string;
    dltTemplateId: string;
    dltTemplateTeluguId?: string;
    senderId: string;
  }> {
    const q = new URLSearchParams(params as Record<string, string>);
    return this.request(`/notifications/preview?${q.toString()}`);
  }

  public async retryNotification(id: string): Promise<{ notification: NotificationRecord }> {
    return this.request<{ notification: NotificationRecord }>(`/notifications/retry/${id}`, {
      method: 'POST',
    });
  }

  public async retryAllFailedNotifications(date: string): Promise<{
    result: { retriedCount: number; successCount: number };
    message: string;
  }> {
    return this.request('/notifications/retry-all', {
      method: 'POST',
      body: JSON.stringify({ date }),
    });
  }

  public async sendTestSms(data: {
    testPhone: string;
    studentName?: string;
    rollNumber?: string;
    scenarioOverride?: string;
    languageMode?: 'bilingual' | 'english' | 'telugu';
  }): Promise<{ result: NotificationRecord; message: string }> {
    return this.request('/notifications/test-sms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // --- Settings & Mock Controls ---
  public async getSmsSettings(): Promise<{ settings: SmsSettings }> {
    return this.request<{ settings: SmsSettings }>('/settings/sms');
  }

  public async updateSmsSettings(settings: Partial<SmsSettings>): Promise<{ settings: SmsSettings; message: string }> {
    return this.request('/settings/sms', {
      method: 'POST',
      body: JSON.stringify(settings),
    });
  }

  // --- Dashboard & Audit ---
  public async getDashboardStats(date?: string): Promise<DashboardStats> {
    const q = date ? `?date=${date}` : '';
    return this.request<DashboardStats>(`/dashboard/stats${q}`);
  }

  public async getAuditLogs(): Promise<{ logs: AuditLog[] }> {
    return this.request<{ logs: AuditLog[] }>('/audit-logs');
  }

  // --- Portal Members Management ---
  public async getMembers(filters?: { role?: string; search?: string }): Promise<{ members: PortalMember[] }> {
    const params = new URLSearchParams();
    if (filters?.role && filters.role !== 'All') params.append('role', filters.role);
    if (filters?.search) params.append('search', filters.search);
    const q = params.toString();
    return this.request<{ members: PortalMember[] }>(`/members${q ? `?${q}` : ''}`);
  }

  public async createMember(data: {
    name: string;
    email: string;
    password: string;
    role: PortalRole;
    department?: string;
    phone?: string;
    active?: boolean;
  }): Promise<{ member: PortalMember; message: string }> {
    return this.request<{ member: PortalMember; message: string }>('/members', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async updateMember(
    id: string,
    data: {
      name?: string;
      email?: string;
      role?: PortalRole;
      department?: string;
      phone?: string;
      active?: boolean;
    }
  ): Promise<{ member: PortalMember; message: string }> {
    return this.request<{ member: PortalMember; message: string }>(`/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  public async toggleMemberActive(id: string): Promise<{ member: PortalMember }> {
    return this.request<{ member: PortalMember }>(`/members/${id}/toggle-active`, {
      method: 'PATCH',
    });
  }

  public async resetMemberPassword(id: string, newPassword: string): Promise<{ member: PortalMember; message: string }> {
    return this.request<{ member: PortalMember; message: string }>(`/members/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
  }

  public async deleteMember(id: string): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(`/members/${id}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();
