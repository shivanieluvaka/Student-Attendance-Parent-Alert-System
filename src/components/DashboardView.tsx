import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Send,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  Sliders,
  Calendar,
  ArrowUpRight,
  TrendingUp,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Shield,
  Smartphone,
  Zap,
  Building,
  GraduationCap,
  Award,
  ChevronRight,
} from 'lucide-react';
import { DashboardStats, SmsSettings } from '../types';
import { api } from '../services/apiClient';

interface DashboardViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: any) => void;
  onDateChange: (date: string) => void;
  selectedDate: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  loading,
  onRefresh,
  onNavigateTab,
  onDateChange,
  selectedDate,
}) => {
  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>({});
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryBatchLoading, setRetryBatchLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Quick Automated Attendance from Dashboard
  const [autoRunning, setAutoRunning] = useState(false);

  const toggleRevealPhone = (studentId: string) => {
    setRevealedPhones((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const maskPhone = (phone: string, isRevealed: boolean) => {
    if (isRevealed || !phone) return phone;
    if (phone.length <= 5) return '•••••';
    const prefix = phone.slice(0, 6);
    const suffix = phone.slice(-3);
    return `${prefix}••••${suffix}`;
  };

  const handleQuickAutoAttendance = async () => {
    setAutoRunning(true);
    setActionMessage(null);
    try {
      const res = await api.autoRunAttendance({
        date: selectedDate,
        scope: 'all',
        attendanceRate: 91,
        mode: 'biometric',
        dispatchSms: true,
      });
      setActionMessage({
        text: `⚡ Automated Attendance complete for entire college (${res.result.totalStudents} students)! ${res.result.presentCount} Present, ${res.result.absentCount} Absent. Dispatched ${res.result.smsDispatched} automated parent SMS alerts.`,
        type: 'success',
      });
      onRefresh();
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Automated attendance run failed.', type: 'error' });
    } finally {
      setAutoRunning(false);
    }
  };

  const handleRetrySingle = async (notifId: string) => {
    setRetryingId(notifId);
    setActionMessage(null);
    try {
      const res = await api.retryNotification(notifId);
      setActionMessage({
        text: `SMS retry completed for ${res.notification.studentName}. Status: ${res.notification.status.toUpperCase()}`,
        type: res.notification.status === 'failed' ? 'error' : 'success',
      });
      onRefresh();
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Retry failed.', type: 'error' });
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    setRetryBatchLoading(true);
    setActionMessage(null);
    try {
      const res = await api.retryAllFailedNotifications(selectedDate);
      setActionMessage({
        text: res.message,
        type: 'success',
      });
      onRefresh();
    } catch (err: any) {
      setActionMessage({ text: err.message || 'Batch retry failed.', type: 'error' });
    } finally {
      setRetryBatchLoading(false);
    }
  };

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  const { totalStudents, presentToday, absentToday, lateToday, attendancePercentage, smsMetrics, absentStudentDetails, trend, branchBreakdown } = stats;

  return (
    <div className="space-y-6">
      {/* Top Header with Date Filter, Auto-Run CTA, and Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border theme-border p-4 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Mother Theressa College Attendance Console</span>
            {loading && <RefreshCw className="w-4 h-4 theme-accent-text animate-spin" />}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time daily roster status for 2,226 students across 15 branches, automated parent alerts & carrier delivery
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={handleQuickAutoAttendance}
            disabled={autoRunning}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl theme-btn-primary font-bold text-xs shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${autoRunning ? 'animate-spin' : ''}`} />
            <span>{autoRunning ? 'Running Auto Scan...' : '⚡ Auto-Mark Entire College'}</span>
          </button>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 theme-accent-text" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-sm text-white focus:outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={onRefresh}
            title="Refresh Data"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Action Notification Message Toast */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-lg ${
            actionMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-slate-900 border theme-border p-4 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Enrolled</span>
            <div className="w-8 h-8 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">{totalStudents}</span>
              <span className="text-xs theme-accent-text font-semibold">Overall College</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">15 Academic Branches</p>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-slate-900 border theme-border p-4 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Present Today</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-400 tracking-tight">{presentToday}</span>
              <span className="text-xs font-semibold text-emerald-400">({attendancePercentage}%)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Verified on biometric & turnstiles</p>
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-slate-900 border theme-border p-4 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Absent Today</span>
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <UserX className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-rose-400 tracking-tight">{absentToday}</span>
              <span className="text-xs text-slate-400">Late: {lateToday}</span>
            </div>
            <p className="text-[11px] text-rose-400/90 mt-1">Automated parent SMS dispatched</p>
          </div>
        </div>

        {/* Automated Parent SMS Sent */}
        <div className="bg-slate-900 border theme-border p-4 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Parent SMS Delivery</span>
            <div className="w-8 h-8 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tracking-tight">{smsMetrics.sent}</span>
              <span className="text-xs text-emerald-400 font-semibold">{smsMetrics.delivered} Delivered</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
              <span>Failed: {smsMetrics.failed}</span>
              <span className="theme-accent-text font-mono text-[10px]">EN + TE • MTCETX</span>
            </div>
          </div>
        </div>
      </div>

      {/* Program Intake Capacity Summary Cards (User Quota Breakdown) */}
      <div className="bg-slate-900 border theme-border p-5 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <GraduationCap className="w-5 h-5 theme-accent-text" />
              <span>College Programs & Student Quota Distribution</span>
            </h3>
            <p className="text-xs text-slate-400">
              Mother Theressa College of Engineering & Technology exact academic capacities
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('attendance')}
            className="text-xs theme-accent-text hover:opacity-80 font-semibold flex items-center gap-1 cursor-pointer"
          >
            <span>View Full 15-Branch Matrix</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* B-Tech */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-blue-400 uppercase font-mono">B-Tech Programs</span>
              <span className="text-xs font-bold text-white font-mono">1,336 Students</span>
            </div>
            <p className="text-[11px] text-slate-400">4 Years Duration • 8 Engineering Disciplines</p>
            <div className="text-[10px] text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5 font-mono">
              <div className="flex justify-between"><span>CSE (60/yr):</span><span className="text-slate-300">240</span></div>
              <div className="flex justify-between"><span>CSM AI&ML (52/yr):</span><span className="text-slate-300">208</span></div>
              <div className="flex justify-between"><span>CSIT (24/yr):</span><span className="text-slate-300">96</span></div>
              <div className="flex justify-between"><span>CSD Data Sci (40/yr):</span><span className="text-slate-300">160</span></div>
              <div className="flex justify-between"><span>Biotech (50/yr):</span><span className="text-slate-300">200</span></div>
              <div className="flex justify-between"><span>Pharma (38/yr):</span><span className="text-slate-300">152</span></div>
              <div className="flex justify-between"><span>ECE (40/yr):</span><span className="text-slate-300">160</span></div>
              <div className="flex justify-between"><span>EEE (30/yr):</span><span className="text-slate-300">120</span></div>
            </div>
          </div>

          {/* Diploma */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-emerald-400 uppercase font-mono">Diploma Programs</span>
              <span className="text-xs font-bold text-white font-mono">420 Students</span>
            </div>
            <p className="text-[11px] text-slate-400">3 Years Duration • 3 Polytechnic Branches</p>
            <div className="text-[10px] text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5 font-mono">
              <div className="flex justify-between"><span>Diploma CSE (55/yr):</span><span className="text-slate-300">165</span></div>
              <div className="flex justify-between"><span>Diploma EEE (40/yr):</span><span className="text-slate-300">120</span></div>
              <div className="flex justify-between"><span>Diploma ECE (45/yr):</span><span className="text-slate-300">135</span></div>
            </div>
          </div>

          {/* M-Tech */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-purple-400 uppercase font-mono">M-Tech Programs</span>
              <span className="text-xs font-bold text-white font-mono">320 Students</span>
            </div>
            <p className="text-[11px] text-slate-400">2 Years Post-Graduation • 3 Disciplines</p>
            <div className="text-[10px] text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5 font-mono">
              <div className="flex justify-between"><span>M-Tech CSE (58/yr):</span><span className="text-slate-300">116</span></div>
              <div className="flex justify-between"><span>M-Tech EPS (54/yr):</span><span className="text-slate-300">108</span></div>
              <div className="flex justify-between"><span>M-Tech DSCE (48/yr):</span><span className="text-slate-300">96</span></div>
            </div>
          </div>

          {/* MBA */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-amber-400 uppercase font-mono">MBA Program</span>
              <span className="text-xs font-bold text-white font-mono">150 Students</span>
            </div>
            <p className="text-[11px] text-slate-400">2 Years Master of Business Admin</p>
            <div className="text-[10px] text-slate-400 space-y-0.5 border-t border-slate-800/80 pt-1.5 font-mono">
              <div className="flex justify-between"><span>MBA 1st Year:</span><span className="text-slate-300">75</span></div>
              <div className="flex justify-between"><span>MBA 2nd Year:</span><span className="text-slate-300">75</span></div>
              <div className="flex justify-between font-bold text-amber-400 pt-1 border-t border-slate-800">
                <span>Total 2 Years:</span>
                <span>150</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Absent Students Section for Selected Date */}
      <div className="bg-slate-900 border theme-border rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>Absent Students & Automated SMS Alert Log</span>
              <span className="text-xs font-mono theme-accent-text">
                ({absentStudentDetails.length} recorded on {selectedDate})
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Automated parent alerts dispatched in English & Telugu (ద్విభాష) through DLT Sender ID: MTCETX
            </p>
          </div>

          <div className="flex items-center gap-2">
            {smsMetrics.failed > 0 && (
              <button
                onClick={handleRetryAllFailed}
                disabled={retryBatchLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${retryBatchLoading ? 'animate-spin' : ''}`} />
                <span>Retry All {smsMetrics.failed} Failed</span>
              </button>
            )}
            <button
              onClick={() => onNavigateTab('notifications')}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer"
            >
              Full SMS Log
            </button>
          </div>
        </div>

        {absentStudentDetails.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 text-emerald-500/40 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">No Absent Students Recorded for {selectedDate}</p>
            <p className="text-xs text-slate-400 mt-1">
              Either all students were present, or attendance has not been marked yet.
            </p>
            <button
              onClick={() => onNavigateTab('attendance')}
              className="mt-4 px-4 py-2 theme-btn-primary text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <span>Go to Daily Attendance</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-semibold">Student Name & Roll No</th>
                  <th className="py-3 px-4 font-semibold">Department & Class</th>
                  <th className="py-3 px-4 font-semibold">Parent / Guardian</th>
                  <th className="py-3 px-4 font-semibold">Parent Mobile</th>
                  <th className="py-3 px-4 font-semibold">SMS Alert Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {absentStudentDetails.slice(0, 30).map((item) => {
                  const isRevealed = Boolean(revealedPhones[item.studentId]);
                  const notifStatus = item.notificationStatus;

                  return (
                    <tr key={item.studentId} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{item.fullName}</div>
                        <div className="text-[11px] font-mono theme-accent-text">{item.rollNumber}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        <div>{item.department}</div>
                        <div className="text-[11px] text-slate-400">
                          {item.classYear} - Sec {item.section}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-slate-200">{item.parentName}</div>
                        <div className="text-[10px] text-slate-400">
                          {item.parentConsent ? (
                            <span className="text-emerald-400">✓ DLT Opted-In</span>
                          ) : (
                            <span className="text-amber-400">⚠ No Consent</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-slate-300">
                          <span>{maskPhone(item.parentPhone, isRevealed)}</span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPhone(item.studentId)}
                            title={isRevealed ? 'Mask number' : 'Click to reveal full phone number'}
                            className="p-1 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          {notifStatus === 'delivered' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-950/60 text-emerald-300 border border-emerald-700/60">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              Delivered
                            </span>
                          )}
                          {notifStatus === 'sent' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-950/60 text-blue-300 border border-blue-700/60">
                              <Send className="w-3 h-3 text-blue-400" />
                              Sent (Carrier)
                            </span>
                          )}
                          {notifStatus === 'failed' && (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-950/60 text-rose-300 border border-rose-700/60">
                                <XCircle className="w-3 h-3 text-rose-400" />
                                Delivery Failed
                              </span>
                              {item.notificationError && (
                                <p className="text-[10px] text-rose-400 mt-0.5 max-w-xs truncate" title={item.notificationError}>
                                  {item.notificationError}
                                </p>
                              )}
                            </div>
                          )}
                          {notifStatus === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-950/60 text-amber-300 border border-amber-700/60">
                              <Clock className="w-3 h-3 text-amber-400" />
                              Pending Dispatch
                            </span>
                          )}
                          {notifStatus === 'unnotified' && (
                            <span className="text-[11px] text-slate-500">Unnotified</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        {item.notificationId && notifStatus === 'failed' && (
                          <button
                            onClick={() => handleRetrySingle(item.notificationId!)}
                            disabled={retryingId === item.notificationId}
                            className="px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[11px] font-semibold cursor-pointer transition disabled:opacity-50"
                          >
                            {retryingId === item.notificationId ? 'Retrying...' : 'Retry SMS'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {absentStudentDetails.length > 30 && (
              <div className="p-3 bg-slate-950/60 border-t border-slate-800 text-center text-xs text-slate-400">
                <span>Showing first 30 of {absentStudentDetails.length} absent students. </span>
                <button
                  onClick={() => onNavigateTab('notifications')}
                  className="theme-accent-text hover:underline font-semibold"
                >
                  View full SMS notifications log
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
