import React, { useState, useEffect } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  CheckSquare,
  Save,
  Send,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  Building,
  GraduationCap,
  Sparkles,
  Info,
  Check,
  Cpu,
  Radio,
  Sliders,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  Zap,
} from 'lucide-react';
import {
  Student,
  AttendanceSession,
  SmsSettings,
  AttendanceStatus,
  BranchAttendanceSummary,
  AutoAttendanceRunParams,
  AutoAttendanceResult,
} from '../types';
import { api } from '../services/apiClient';

interface AttendanceViewProps {
  smsConfig: SmsSettings | null;
  onRefreshStats: () => void;
  onNavigateTab: (tab: any) => void;
}

export const MTCET_PROGRAMS = ['All Programs', 'B-Tech', 'Diploma', 'M-Tech', 'MBA'] as const;

export const MTCET_COURSES = [
  // B-Tech Courses (4 Years)
  { code: 'B-Tech CSE', label: 'B-Tech - CSE (60/yr • Total 240)', program: 'B-Tech', maxYears: 4, intake: 60, total: 240 },
  { code: 'B-Tech CSM', label: 'B-Tech - CSM AI & ML (52/yr • Total 208)', program: 'B-Tech', maxYears: 4, intake: 52, total: 208 },
  { code: 'B-Tech CSIT', label: 'B-Tech - CSIT (24/yr • Total 96)', program: 'B-Tech', maxYears: 4, intake: 24, total: 96 },
  { code: 'B-Tech CSD', label: 'B-Tech - CSD Data Science (40/yr • Total 160)', program: 'B-Tech', maxYears: 4, intake: 40, total: 160 },
  { code: 'B-Tech Biotech', label: 'B-Tech - Biotech (50/yr • Total 200)', program: 'B-Tech', maxYears: 4, intake: 50, total: 200 },
  { code: 'B-Tech Pharma', label: 'B-Tech - Pharma (38/yr • Total 152)', program: 'B-Tech', maxYears: 4, intake: 38, total: 152 },
  { code: 'B-Tech ECE', label: 'B-Tech - ECE (40/yr • Total 160)', program: 'B-Tech', maxYears: 4, intake: 40, total: 160 },
  { code: 'B-Tech EEE', label: 'B-Tech - EEE (30/yr • Total 120)', program: 'B-Tech', maxYears: 4, intake: 30, total: 120 },

  // Diploma Courses (3 Years)
  { code: 'Diploma CSE', label: 'Diploma - CSE (55/yr • Total 165)', program: 'Diploma', maxYears: 3, intake: 55, total: 165 },
  { code: 'Diploma EEE', label: 'Diploma - EEE (40/yr • Total 120)', program: 'Diploma', maxYears: 3, intake: 40, total: 120 },
  { code: 'Diploma ECE', label: 'Diploma - ECE (45/yr • Total 135)', program: 'Diploma', maxYears: 3, intake: 45, total: 135 },

  // M-Tech Courses (2 Years)
  { code: 'M-Tech CSE', label: 'M-Tech - CSE (58/yr • Total 116)', program: 'M-Tech', maxYears: 2, intake: 58, total: 116 },
  { code: 'M-Tech EPS', label: 'M-Tech - EPS (54/yr • Total 108)', program: 'M-Tech', maxYears: 2, intake: 54, total: 108 },
  { code: 'M-Tech DSCE', label: 'M-Tech - DSCE (48/yr • Total 96)', program: 'M-Tech', maxYears: 2, intake: 48, total: 96 },

  // MBA Courses (2 Years)
  { code: 'MBA', label: 'MBA (75/yr • Total 150)', program: 'MBA', maxYears: 2, intake: 75, total: 150 },
];

const SECTIONS = ['A'];

type ViewTab = 'register' | 'branches' | 'defaulters';

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  smsConfig,
  onRefreshStats,
  onNavigateTab,
}) => {
  const [activeTab, setActiveTab] = useState<ViewTab>('register');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [programFilter, setProgramFilter] = useState<string>('All Programs');
  const [department, setDepartment] = useState('B-Tech CSE');
  const [classYear, setClassYear] = useState('3rd Year');
  const [section, setSection] = useState('A');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<AttendanceSession | null>(null);
  const [roster, setRoster] = useState<
    {
      student: Student;
      status: AttendanceStatus;
      remarks: string;
      markedAt?: string;
      markedBy?: string;
    }[]
  >([]);

  // Automated Attendance State
  const [showAutoModal, setShowAutoModal] = useState(false);
  const [autoScope, setAutoScope] = useState<'all' | 'program' | 'department'>('all');
  const [autoRate, setAutoRate] = useState<number>(91);
  const [autoMode, setAutoMode] = useState<'biometric' | 'facial_ai' | 'rfid_gate' | 'daily_auto'>('biometric');
  const [autoDispatchSms, setAutoDispatchSms] = useState(true);
  const [runningAuto, setRunningAuto] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  const [autoResult, setAutoResult] = useState<AutoAttendanceResult | null>(null);

  // Branch Overview Matrix State
  const [branches, setBranches] = useState<BranchAttendanceSummary[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(false);

  // Defaulters State
  const [defaulters, setDefaulters] = useState<any[]>([]);
  const [loadingDefaulters, setLoadingDefaulters] = useState(false);

  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>({});
  const [savingDraft, setSavingDraft] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Load attendance data
  const loadAttendance = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const data = await api.getAttendance({
        date: selectedDate,
        department,
        classYear,
        section,
      });
      setSession(data.session);
      setRoster(data.roster);
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to load attendance.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Load branch overview
  const loadBranches = async () => {
    setLoadingBranches(true);
    try {
      const res = await api.getBranchOverview(selectedDate);
      setBranches(res.branches);
    } catch {
      // ignore
    } finally {
      setLoadingBranches(false);
    }
  };

  // Load defaulters
  const loadDefaulters = async () => {
    setLoadingDefaulters(true);
    try {
      const res = await api.getDefaulters(75);
      setDefaulters(res.defaulters);
    } catch {
      // ignore
    } finally {
      setLoadingDefaulters(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [selectedDate, department, classYear, section]);

  useEffect(() => {
    if (activeTab === 'branches') {
      loadBranches();
    } else if (activeTab === 'defaulters') {
      loadDefaulters();
    }
  }, [activeTab, selectedDate]);

  // Run Automated Attendance Simulation
  const handleExecuteAutomatedAttendance = async () => {
    setRunningAuto(true);
    setAutoProgress(15);
    setFeedback(null);

    const progressInterval = setInterval(() => {
      setAutoProgress((p) => (p < 85 ? p + 20 : p));
    }, 200);

    try {
      const res = await api.autoRunAttendance({
        date: selectedDate,
        scope: autoScope,
        program: autoScope === 'program' ? (programFilter !== 'All Programs' ? programFilter : 'B-Tech') : undefined,
        department: autoScope === 'department' ? department : undefined,
        classYear: autoScope === 'department' ? classYear : undefined,
        attendanceRate: autoRate,
        mode: autoMode,
        dispatchSms: autoDispatchSms,
      });

      clearInterval(progressInterval);
      setAutoProgress(100);
      setAutoResult(res.result);
      setFeedback({
        text: `⚡ Automated attendance completed for ${res.result.totalStudents} students! ${res.result.presentCount} Present, ${res.result.absentCount} Absent. Dispatched ${res.result.smsDispatched} automated parent SMS alerts.`,
        type: 'success',
      });

      // Reload register, stats, and branches
      loadAttendance();
      loadBranches();
      onRefreshStats();

      setTimeout(() => {
        setRunningAuto(false);
        setShowAutoModal(false);
        setAutoProgress(0);
      }, 900);
    } catch (err: any) {
      clearInterval(progressInterval);
      setRunningAuto(false);
      setFeedback({ text: err.message || 'Failed to run automated attendance.', type: 'error' });
    }
  };

  // Status updates
  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRoster((prev) =>
      prev.map((item) => (item.student.id === studentId ? { ...item, status } : item))
    );
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setRoster((prev) =>
      prev.map((item) => (item.student.id === studentId ? { ...item, remarks } : item))
    );
  };

  // Mark all present
  const markAllPresent = () => {
    setRoster((prev) =>
      prev.map((item) => ({ ...item, status: 'present' as AttendanceStatus }))
    );
    setFeedback({ text: 'All active students marked as Present.', type: 'info' });
  };

  // Mask phone helper
  const maskPhone = (phone: string, isRevealed: boolean) => {
    if (isRevealed || !phone) return phone;
    const prefix = phone.slice(0, 6);
    const suffix = phone.slice(-3);
    return `${prefix}••••${suffix}`;
  };

  // Save Draft
  const handleSaveDraft = async () => {
    setSavingDraft(true);
    setFeedback(null);
    try {
      const records = roster.map((r) => ({
        studentId: r.student.id,
        status: (r.status === 'unmarked' ? 'present' : r.status) as 'present' | 'absent' | 'late',
        remarks: r.remarks,
      }));

      const res = await api.saveAttendanceDraft({
        date: selectedDate,
        department,
        classYear,
        section,
        records,
      });

      setSession(res.session);
      setFeedback({
        text: 'Attendance draft saved successfully. No parent SMS sent.',
        type: 'success',
      });
      onRefreshStats();
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to save attendance draft.', type: 'error' });
    } finally {
      setSavingDraft(false);
    }
  };

  // Finalize attendance & dispatch SMS
  const handleConfirmFinalize = async () => {
    setFinalizing(true);
    setShowFinalizeModal(false);
    setFeedback(null);

    try {
      const records = roster.map((r) => ({
        studentId: r.student.id,
        status: (r.status === 'unmarked' ? 'present' : r.status) as 'present' | 'absent' | 'late',
        remarks: r.remarks,
      }));

      const res = await api.finalizeAttendance({
        date: selectedDate,
        department,
        classYear,
        section,
        records,
      });

      setSession(res.session);
      setFeedback({
        text: `${res.message} ${
          smsConfig?.mockEnabled
            ? `(Simulated via ${smsConfig.mockScenario} scenario)`
            : `(Carrier: ${smsConfig?.activeProvider})`
        }`,
        type: 'success',
      });
      onRefreshStats();
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to finalize attendance.', type: 'error' });
    } finally {
      setFinalizing(false);
    }
  };

  // Filtered roster
  const filteredRoster = roster.filter((item) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item.student.fullName.toLowerCase().includes(q) ||
      item.student.rollNumber.toLowerCase().includes(q) ||
      item.student.parentName.toLowerCase().includes(q)
    );
  });

  // Calculate live counts
  const presentCount = roster.filter((r) => r.status === 'present').length;
  const absentCount = roster.filter((r) => r.status === 'absent').length;
  const lateCount = roster.filter((r) => r.status === 'late').length;
  const unmarkedCount = roster.filter((r) => r.status === 'unmarked').length;
  const totalCount = roster.length;

  const absentList = roster.filter((r) => r.status === 'absent');

  return (
    <div className="space-y-6">
      {/* Automated Attendance Top Action Panel */}
      <div className="theme-bg-card border theme-border p-5 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl theme-accent-muted flex items-center justify-center">
              <Zap className="w-4 h-4 theme-accent-text" />
            </span>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Automated Attendance Engine (2,226 Students • 15 Branches)
            </h2>
          </div>
          <p className="text-xs text-slate-300">
            Simulate campus turnstile biometrics, RFID ID card readers, and AI facial recognition with instant automated parent SMS dispatch.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setAutoScope('all');
              setShowAutoModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl theme-btn-primary hover:opacity-95 font-bold text-xs transition cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            <span>Run Automated Daily Attendance</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b theme-border pb-3">
        <button
          onClick={() => setActiveTab('register')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'register'
              ? 'theme-btn-primary font-bold'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <CalendarCheck2 className="w-4 h-4" />
          <span>Class Attendance Register</span>
        </button>

        <button
          onClick={() => setActiveTab('branches')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'branches'
              ? 'theme-btn-primary font-bold'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>College 15-Branch Matrix (2,226 Capacity)</span>
        </button>

        <button
          onClick={() => setActiveTab('defaulters')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'defaulters'
              ? 'theme-btn-primary font-bold'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-rose-400" />
          <span>Defaulter Radar (&lt; 75%)</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md ${
            feedback.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              : feedback.type === 'error'
              ? 'bg-rose-950/70 border-rose-700 text-rose-200'
              : 'bg-amber-950/70 border-amber-700 text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {feedback.type === 'error' && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            {feedback.type === 'info' && <Info className="w-4 h-4 text-amber-400 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-xs hover:underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 1: CLASS REGISTER */}
      {/* ============================================================== */}
      {activeTab === 'register' && (
        <div className="space-y-6">
          {/* Filter and Class Selection Bar */}
          <div className="bg-slate-900 border theme-border p-5 rounded-2xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                  <CalendarCheck2 className="w-4 h-4 text-amber-400" />
                  <span>Class Roll Call Register</span>
                  <span className="text-xs font-mono text-slate-400">
                    ({department} • {classYear} • Sec {section})
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Select roster, verify presence, review absentees, and finalize parent alerts
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    session?.status === 'finalized'
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                      : 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                  }`}
                >
                  Session: {session?.status === 'finalized' ? 'FINALIZED (SMS Dispatched)' : 'DRAFT (Not Dispatched)'}
                </span>

                <button
                  onClick={() => {
                    setAutoScope('department');
                    setShowAutoModal(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-medium cursor-pointer transition"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Auto-Mark This Class</span>
                </button>
              </div>
            </div>

            {/* Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Attendance Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Program
                </label>
                <select
                  value={programFilter}
                  onChange={(e) => {
                    const newProg = e.target.value;
                    setProgramFilter(newProg);
                    const matchingCourses = newProg === 'All Programs' ? MTCET_COURSES : MTCET_COURSES.filter(c => c.program === newProg);
                    if (matchingCourses.length > 0 && !matchingCourses.some(c => c.code === department)) {
                      setDepartment(matchingCourses[0].code);
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                >
                  {MTCET_PROGRAMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Course / Branch
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {(programFilter === 'All Programs' ? MTCET_COURSES : MTCET_COURSES.filter(c => c.program === programFilter)).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Class Year
                </label>
                <select
                  value={classYear}
                  onChange={(e) => setClassYear(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  {department.startsWith('B-Tech') || department.startsWith('Diploma') ? (
                    <option value="3rd Year">3rd Year</option>
                  ) : null}
                  {department.startsWith('B-Tech') ? (
                    <option value="4th Year">4th Year</option>
                  ) : null}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Section
                </label>
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                >
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      Section {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Real-time Summary Cards & Quick Batch Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900 border theme-border p-3 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Enrolled</p>
                <p className="text-xl font-bold text-white mt-0.5">{totalCount}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-xs">
                {totalCount}
              </div>
            </div>

            <div className="bg-slate-900 border theme-border p-3 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Present</p>
                <p className="text-xl font-bold text-emerald-400 mt-0.5">{presentCount}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                {totalCount > 0 ? `${Math.round((presentCount / totalCount) * 100)}%` : '0%'}
              </div>
            </div>

            <div className="bg-slate-900 border theme-border p-3 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider">Absent (SMS)</p>
                <p className="text-xl font-bold text-rose-400 mt-0.5">{absentCount}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs">
                {absentCount}
              </div>
            </div>

            <div className="bg-slate-900 border theme-border p-3 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">Late Arrivals</p>
                <p className="text-xl font-bold text-amber-400 mt-0.5">{lateCount}</p>
              </div>
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                {lateCount}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/80 border theme-border p-3.5 rounded-2xl">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student or roll number..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={markAllPresent}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                <span>Mark All Present</span>
              </button>

              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={savingDraft || roster.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5 text-blue-400" />
                <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowFinalizeModal(true)}
                disabled={finalizing || roster.length === 0}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl theme-btn-primary hover:opacity-95 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Finalize & Send Parent SMS</span>
              </button>
            </div>
          </div>

          {/* Student Roster Table */}
          <div className="bg-slate-900 border theme-border rounded-2xl overflow-hidden shadow-sm">
            {loading ? (
              <div className="p-12 text-center">
                <div className="w-8 h-8 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-400 mt-2">Loading class roster...</p>
              </div>
            ) : filteredRoster.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <p className="text-sm font-semibold text-slate-300">No students enrolled in this section.</p>
                <p className="text-xs text-slate-400 mt-1">Please select a different course or class year.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                      <th className="py-3 px-4 font-semibold">Roll No</th>
                      <th className="py-3 px-4 font-semibold">Student Name</th>
                      <th className="py-3 px-4 font-semibold">Parent / Mobile</th>
                      <th className="py-3 px-4 font-semibold text-center">Attendance Status</th>
                      <th className="py-3 px-4 font-semibold">Remarks / Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredRoster.map((item) => {
                      const isRevealed = Boolean(revealedPhones[item.student.id]);

                      return (
                        <tr
                          key={item.student.id}
                          className={`hover:bg-slate-800/40 transition ${
                            item.status === 'absent' ? 'bg-rose-950/15' : ''
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">
                            {item.student.rollNumber}
                          </td>

                          <td className="py-3 px-4 font-semibold text-white">
                            {item.student.fullName}
                          </td>

                          <td className="py-3 px-4 text-slate-300">
                            <div className="flex items-center gap-2">
                              <span>{item.student.parentName}</span>
                              <span className="font-mono text-[11px] text-slate-400">
                                ({maskPhone(item.student.parentPhone, isRevealed)})
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 gap-1">
                              <button
                                type="button"
                                onClick={() => setStudentStatus(item.student.id, 'present')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                                  item.status === 'present'
                                    ? 'bg-emerald-600 text-white shadow'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Present</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setStudentStatus(item.student.id, 'absent')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                                  item.status === 'absent'
                                    ? 'bg-rose-600 text-white shadow'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Absent</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setStudentStatus(item.student.id, 'late')}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1 ${
                                  item.status === 'late'
                                    ? 'bg-amber-600 text-white shadow'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5" />
                                <span>Late</span>
                              </button>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <input
                              type="text"
                              value={item.remarks}
                              onChange={(e) => setStudentRemarks(item.student.id, e.target.value)}
                              placeholder="Add optional remark..."
                              className="w-full bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-300 text-xs focus:outline-none focus:border-amber-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: COLLEGE-WIDE 15-BRANCH MATRIX */}
      {/* ============================================================== */}
      {activeTab === 'branches' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border theme-border p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <Building className="w-5 h-5 text-amber-400" />
                <span>Overall College Branch Quotas & Attendance Matrix</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Live attendance breakdown for all 15 branches across B-Tech, Diploma, M-Tech, and MBA on {selectedDate}
              </p>
            </div>

            <button
              onClick={loadBranches}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer border border-slate-700"
            >
              <RefreshCw className={`w-4 h-4 ${loadingBranches ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((b) => {
              const pctColor =
                b.attendanceRate >= 90
                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                  : b.attendanceRate >= 75
                  ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                  : 'text-rose-400 bg-rose-500/10 border-rose-500/30';

              return (
                <div
                  key={b.department}
                  className="bg-slate-900 border theme-border rounded-2xl p-4 space-y-3 hover:border-amber-500/50 transition shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 uppercase font-mono">
                        {b.program} • {b.durationYears} Yrs
                      </span>
                      <h4 className="text-sm font-bold text-white mt-1.5">{b.department}</h4>
                      <p className="text-[11px] text-slate-400 truncate max-w-[220px]" title={b.fullName}>
                        {b.fullName}
                      </p>
                    </div>

                    <div className={`px-2.5 py-1 rounded-xl border text-xs font-bold font-mono ${pctColor}`}>
                      {b.attendanceRate}%
                    </div>
                  </div>

                  {/* Quota and metrics */}
                  <div className="grid grid-cols-4 gap-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400">Capacity</p>
                      <p className="text-xs font-bold text-white mt-0.5">{b.totalEnrolled}</p>
                      <p className="text-[9px] text-slate-400">({b.studentsPerYear}/yr)</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-emerald-400">Present</p>
                      <p className="text-xs font-bold text-emerald-400 mt-0.5">{b.presentCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-rose-400">Absent</p>
                      <p className="text-xs font-bold text-rose-400 mt-0.5">{b.absentCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-amber-400">Late</p>
                      <p className="text-xs font-bold text-amber-400 mt-0.5">{b.lateCount}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => {
                        setDepartment(b.department);
                        setProgramFilter(b.program);
                        setActiveTab('register');
                      }}
                      className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open Class Register</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => {
                        setDepartment(b.department);
                        setAutoScope('department');
                        setShowAutoModal(true);
                      }}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 cursor-pointer transition font-medium"
                    >
                      ⚡ Auto-Mark
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: DEFAULTERS RADAR */}
      {/* ============================================================== */}
      {activeTab === 'defaulters' && (
        <div className="space-y-6">
          <div className="bg-slate-900 border theme-border p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <span>Attendance Defaulter Radar (&lt; 75% University Mandatory)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Students requiring immediate parental notification for university condonation eligibility
              </p>
            </div>

            <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold font-mono">
              {defaulters.length} Critical Defaulters
            </span>
          </div>

          <div className="bg-slate-900 border theme-border rounded-2xl overflow-hidden shadow-sm">
            {loadingDefaulters ? (
              <div className="p-12 text-center">
                <div className="w-8 h-8 border-4 border-rose-500/20 border-t-rose-500 rounded-full animate-spin mx-auto" />
                <p className="text-xs text-slate-400 mt-2">Scanning university attendance records...</p>
              </div>
            ) : defaulters.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-200">Zero Critical Defaulters</p>
                <p className="text-xs text-slate-400 mt-1">All enrolled students maintain attendance above 75%.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                      <th className="py-3 px-4 font-semibold">Roll No</th>
                      <th className="py-3 px-4 font-semibold">Student Name</th>
                      <th className="py-3 px-4 font-semibold">Department & Year</th>
                      <th className="py-3 px-4 font-semibold">Parent & Phone</th>
                      <th className="py-3 px-4 font-semibold text-center">Attendance %</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {defaulters.map((d) => (
                      <tr key={d.student.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono font-bold text-amber-400">
                          {d.student.rollNumber}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {d.student.fullName}
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          <div>{d.student.department}</div>
                          <div className="text-[11px] text-slate-400">{d.student.classYear}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-300">
                          <div>{d.student.parentName}</div>
                          <div className="font-mono text-[11px] text-slate-400">{d.student.parentPhone}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-bold font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {d.attendanceRate}% ({d.presentDays}/{d.totalDays} days)
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setFeedback({
                                text: `Dispatched Defaulter Warning SMS to ${d.student.parentName} for student ${d.student.fullName} (${d.attendanceRate}%).`,
                                type: 'success',
                              });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[11px] font-semibold cursor-pointer transition"
                          >
                            Send Warning Notice
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* AUTOMATED ATTENDANCE SIMULATION MODAL */}
      {/* ============================================================== */}
      {showAutoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border theme-border max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Automated Attendance Engine</h3>
                  <p className="text-xs text-slate-400">Run automatic attendance scan with automated parent alerts</p>
                </div>
              </div>
              <button
                onClick={() => !runningAuto && setShowAutoModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Target Scope */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">1. Target Attendance Scope</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoScope('all')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      autoScope === 'all'
                        ? 'bg-amber-500/20 border-amber-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <p className="font-semibold text-xs text-amber-400">Entire College</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">All 2,226 Students • 15 Branches</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoScope('program')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      autoScope === 'program'
                        ? 'bg-amber-500/20 border-amber-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <p className="font-semibold text-xs text-blue-400">By Program</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{programFilter}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAutoScope('department')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      autoScope === 'department'
                        ? 'bg-amber-500/20 border-amber-500 text-white font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <p className="font-semibold text-xs text-emerald-400">Current Branch</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{department}</p>
                  </button>
                </div>
              </div>

              {/* Hardware / Scanning Mode */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">2. Automated Ingestion Mode</label>
                <select
                  value={autoMode}
                  onChange={(e) => setAutoMode(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="biometric">🏷️ Campus Gate Biometric Turnstiles (Simulate Fingerprint / Palm Scanner)</option>
                  <option value="facial_ai">👁️ AI Smart Classroom Facial Recognition Sweep</option>
                  <option value="rfid_gate">💳 Contactless RFID Student ID Smart Gateways</option>
                  <option value="daily_auto">⏱️ Daily 09:30 AM Automated Attendance Schedule</option>
                </select>
              </div>

              {/* Attendance Rate Slider */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-slate-300 font-semibold">3. Projected Attendance Rate</label>
                  <span className="font-bold theme-accent-text font-mono text-sm">{autoRate}%</span>
                </div>
                <input
                  type="range"
                  min="70"
                  max="98"
                  value={autoRate}
                  onChange={(e) => setAutoRate(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                  <span>70% Bad Weather</span>
                  <span>90% Standard Day</span>
                  <span>98% Exam Day</span>
                </div>
              </div>

              {/* Automated SMS Dispatch Toggle */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="autoDispatchSms"
                  checked={autoDispatchSms}
                  onChange={(e) => setAutoDispatchSms(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 border-slate-700 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="autoDispatchSms" className="text-slate-200 text-xs cursor-pointer">
                  Auto-dispatch bilingual SMS in English & Telugu (ద్విభాష) to parents of absent students (DLT Compliant)
                </label>
              </div>

              {/* Progress Bar during simulation */}
              {runningAuto && (
                <div className="space-y-1.5 py-2">
                  <div className="flex justify-between text-xs theme-accent-text font-semibold">
                    <span>Executing automated scan across campus...</span>
                    <span>{autoProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="theme-btn-primary h-full transition-all duration-300"
                      style={{ width: `${autoProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  disabled={runningAuto}
                  onClick={() => setShowAutoModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={runningAuto}
                  onClick={handleExecuteAutomatedAttendance}
                  className="px-5 py-2 rounded-xl theme-btn-primary font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer flex items-center gap-2"
                >
                  {runningAuto ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Scanning Students...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Start Automated Scan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* FINALIZE MODAL */}
      {/* ============================================================== */}
      {showFinalizeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border theme-border max-w-md w-full rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center border theme-border">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Finalize Attendance</h3>
                <p className="text-xs text-slate-400">{department} - {classYear}</p>
              </div>
            </div>

            <p className="text-xs text-slate-300">
              Are you sure you want to finalize attendance for <span className="font-bold text-white">{selectedDate}</span>?
              This will lock the roster and immediately dispatch automated parent alert messages in{' '}
              <span className="font-bold text-emerald-400">English & Telugu (ద్విభాష)</span> to{' '}
              <span className="font-bold text-rose-400">{absentList.length} absent students</span>.
            </p>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-400">
                <span>Present Students:</span>
                <span className="text-emerald-400 font-semibold">{presentCount}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Absent Students:</span>
                <span className="text-rose-400 font-semibold">{absentCount}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Alert Language:</span>
                <span className="text-emerald-400 font-semibold">
                  {smsConfig?.languageMode === 'telugu'
                    ? 'Telugu Only (తెలుగు)'
                    : smsConfig?.languageMode === 'english'
                    ? 'English Only'
                    : 'English & Telugu (ద్విభాష)'}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>SMS Provider:</span>
                <span className="theme-accent-text font-mono font-semibold">
                  {smsConfig?.mockEnabled ? 'Mock Simulator' : smsConfig?.activeProvider.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowFinalizeModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={finalizing}
                onClick={handleConfirmFinalize}
                className="px-4 py-2 rounded-xl theme-btn-primary font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer text-xs flex items-center gap-1.5"
              >
                {finalizing ? 'Sending Alerts...' : 'Confirm & Send SMS'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
