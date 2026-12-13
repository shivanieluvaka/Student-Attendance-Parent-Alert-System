import React, { useState, useEffect } from 'react';
import {
  MessageSquareWarning,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Filter,
  Eye,
  EyeOff,
  AlertTriangle,
  RotateCcw,
  Calendar,
  Smartphone,
  Cpu,
  Radio,
  FileText,
  X,
  Copy,
  Check,
  Globe,
} from 'lucide-react';
import { NotificationRecord, SmsDeliveryStatus, SmsSettings } from '../types';
import { api } from '../services/apiClient';

interface NotificationsViewProps {
  smsConfig: SmsSettings | null;
  onRefreshStats: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ smsConfig, onRefreshStats }) => {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryingAll, setRetryingAll] = useState(false);
  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>({});

  const [inspectingItem, setInspectingItem] = useState<NotificationRecord | null>(null);
  const [inspectTab, setInspectTab] = useState<'bilingual' | 'english' | 'telugu'>('bilingual');
  const [copied, setCopied] = useState(false);
  const [bannerFeedback, setBannerFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await api.getNotifications({
        status: statusFilter !== 'All' ? statusFilter : undefined,
        date: selectedDate || undefined,
        search: search.trim() || undefined,
      });
      let list = res.notifications;
      if (languageFilter !== 'all') {
        list = list.filter((n) => n.language === languageFilter);
      }
      setNotifications(list);
    } catch (err: any) {
      setBannerFeedback({ text: err.message || 'Failed to load notifications.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [statusFilter, languageFilter, selectedDate, search]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleRevealPhone = (id: string) => {
    setRevealedPhones((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const maskPhone = (phone: string, isRevealed: boolean) => {
    if (isRevealed || !phone) return phone;
    const prefix = phone.slice(0, 6);
    const suffix = phone.slice(-3);
    return `${prefix}••••${suffix}`;
  };

  const handleRetrySingle = async (notifId: string) => {
    setRetryingId(notifId);
    setBannerFeedback(null);
    try {
      const res = await api.retryNotification(notifId);
      setBannerFeedback({
        text: `SMS retry completed for ${res.notification.studentName}. New status: ${res.notification.status.toUpperCase()}`,
        type: res.notification.status === 'failed' ? 'error' : 'success',
      });
      fetchNotifications();
      onRefreshStats();
    } catch (err: any) {
      setBannerFeedback({ text: err.message || 'Retry failed.', type: 'error' });
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    setRetryingAll(true);
    setBannerFeedback(null);
    try {
      const targetDate = selectedDate || new Date().toISOString().split('T')[0];
      const res = await api.retryAllFailedNotifications(targetDate);
      setBannerFeedback({
        text: res.message,
        type: 'success',
      });
      fetchNotifications();
      onRefreshStats();
    } catch (err: any) {
      setBannerFeedback({ text: err.message || 'Batch retry failed.', type: 'error' });
    } finally {
      setRetryingAll(false);
    }
  };

  const failedCount = notifications.filter((n) => n.status === 'failed').length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Batch Retry */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-blue-400" />
            <span>Parent SMS Notification Hub</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit trail of all automated absent notices, carrier delivery IDs, and retry queues
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {failedCount > 0 && (
            <button
              onClick={handleRetryAllFailed}
              disabled={retryingAll}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-lg shadow-rose-600/30 transition cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${retryingAll ? 'animate-spin' : ''}`} />
              <span>Retry All {failedCount} Failed Alerts</span>
            </button>
          )}

          <button
            onClick={fetchNotifications}
            title="Refresh Logs"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Banner Feedback */}
      {bannerFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md ${
            bannerFeedback.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{bannerFeedback.text}</span>
          </div>
          <button
            onClick={() => setBannerFeedback(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Status Filter Tabs & Search */}
      <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-4">
        {/* Status Pill Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
          {['All', 'delivered', 'sent', 'failed', 'pending'].map((st) => {
            const isSelected = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {st === 'All' ? 'All Alerts' : st}
              </button>
            );
          })}
        </div>

        {/* Search & Date Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll number, or phone..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 pl-10 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
            <Globe className="w-4 h-4 text-emerald-400" />
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer flex-1"
            >
              <option value="all" className="bg-slate-900">All Languages</option>
              <option value="bilingual" className="bg-slate-900">English & Telugu (ద్విభాష)</option>
              <option value="english" className="bg-slate-900">English Only</option>
              <option value="telugu" className="bg-slate-900">Telugu Only (తెలుగు)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer flex-1"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate('')}
                className="text-[10px] text-slate-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400 mt-2">Loading notification history...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm font-semibold text-slate-300">No notification logs match your filter criteria.</p>
            <p className="text-xs text-slate-400 mt-1">
              Finalizing class attendance will automatically generate parent notifications here in English & Telugu.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-semibold">Student & Roll No</th>
                  <th className="py-3 px-4 font-semibold">Recipient Mobile</th>
                  <th className="py-3 px-4 font-semibold">Language</th>
                  <th className="py-3 px-4 font-semibold">Gateway / Mode</th>
                  <th className="py-3 px-4 font-semibold">Carrier Msg ID</th>
                  <th className="py-3 px-4 font-semibold">Delivery Status</th>
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {notifications.map((item) => {
                  const isRevealed = Boolean(revealedPhones[item.id]);

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{item.studentName}</div>
                        <div className="text-[11px] font-mono theme-accent-text">
                          {item.rollNumber} • {item.classYear} Sec {item.section}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-slate-200">{item.parentName}</div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400 mt-0.5">
                          <span>{maskPhone(item.parentPhone, isRevealed)}</span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPhone(item.id)}
                            title="Toggle Mask"
                            className="text-slate-500 hover:text-slate-300 transition"
                          >
                            {isRevealed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/70 border border-emerald-600/50 text-emerald-300">
                          <Globe className="w-2.5 h-2.5" />
                          {item.language === 'telugu' ? 'తెలుగు' : item.language === 'english' ? 'English' : 'EN + TE (ద్విభాష)'}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {item.isMock ? (
                          <div className="flex flex-col">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400">
                              <Cpu className="w-3 h-3" />
                              Mock Simulation
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {item.mockScenario || 'mixed'}
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-400">
                              <Radio className="w-3 h-3" />
                              {item.provider.toUpperCase()}
                            </span>
                            <span className="text-[10px] text-slate-400">Live Gateway</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-[11px] text-slate-300">
                        {item.providerMessageId || 'N/A'}
                      </td>

                      <td className="py-3 px-4">
                        {item.status === 'delivered' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-700/60">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            Delivered
                          </span>
                        )}
                        {item.status === 'sent' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-950/60 text-blue-300 border border-blue-700/60">
                            <Send className="w-3 h-3 text-blue-400" />
                            Sent (Carrier)
                          </span>
                        )}
                        {item.status === 'failed' && (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-950/60 text-rose-300 border border-rose-700/60">
                              <XCircle className="w-3 h-3 text-rose-400" />
                              Failed
                            </span>
                            {item.errorMessage && (
                              <p className="text-[10px] text-rose-400 mt-0.5 max-w-xs truncate" title={item.errorMessage}>
                                {item.errorMessage}
                              </p>
                            )}
                          </div>
                        )}
                        {item.status === 'pending' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-950/60 text-amber-300 border border-amber-700/60">
                            <Clock className="w-3 h-3 text-amber-400" />
                            Pending
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-400 text-[11px]">
                        <div>{new Date(item.lastAttemptAt).toLocaleDateString()}</div>
                        <div className="text-[10px] text-slate-500">
                          {new Date(item.lastAttemptAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setInspectingItem(item)}
                            title="Inspect Message & DLT Payload"
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {item.status === 'failed' && (
                            <button
                              onClick={() => handleRetrySingle(item.id)}
                              disabled={retryingId === item.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 text-rose-200 border border-rose-700/50 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw
                                className={`w-3 h-3 ${retryingId === item.id ? 'animate-spin' : ''}`}
                              />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SMS Inspection / DLT Preview Modal */}
      {inspectingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border theme-border max-w-xl w-full rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center border theme-border">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>SMS Payload Inspection</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-600/40">
                      {inspectingItem.language === 'telugu' ? 'తెలుగు' : inspectingItem.language === 'english' ? 'English' : 'EN + TE (ద్విభాష)'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Recipient: {inspectingItem.parentName} ({inspectingItem.parentPhone})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectingItem(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Language Selection Tabs for inspection */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setInspectTab('bilingual')}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    inspectTab === 'bilingual' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English & Telugu (Combined)
                </button>
                <button
                  type="button"
                  onClick={() => setInspectTab('english')}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    inspectTab === 'english' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English Only
                </button>
                <button
                  type="button"
                  onClick={() => setInspectTab('telugu')}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    inspectTab === 'telugu' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  తెలుగు (Telugu)
                </button>
              </div>

              {/* Copy Button */}
              <button
                type="button"
                onClick={() => {
                  const currentText =
                    inspectTab === 'english'
                      ? (inspectingItem.messageEnglish || inspectingItem.messageText)
                      : inspectTab === 'telugu'
                      ? (inspectingItem.messageTelugu || inspectingItem.messageText)
                      : inspectingItem.messageText;
                  handleCopy(currentText);
                }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>

            {/* Message Body Phone Simulator Screen */}
            <div className="space-y-1.5">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-slate-200 text-xs leading-relaxed font-sans shadow-inner whitespace-pre-line">
                {inspectTab === 'english'
                  ? (inspectingItem.messageEnglish || inspectingItem.messageText)
                  : inspectTab === 'telugu'
                  ? (inspectingItem.messageTelugu || inspectingItem.messageText)
                  : inspectingItem.messageText}
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 px-1">
                <span>
                  Character Count:{' '}
                  {(inspectTab === 'english'
                    ? (inspectingItem.messageEnglish || inspectingItem.messageText)
                    : inspectTab === 'telugu'
                    ? (inspectingItem.messageTelugu || inspectingItem.messageText)
                    : inspectingItem.messageText
                  ).length}{' '}
                  chars
                </span>
                <span className="text-emerald-400 font-mono">
                  DLT Category: Service Implicit / Attendance Alert
                </span>
              </div>
            </div>

            {/* Technical Metadata Grid */}
            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Delivery Status:</span>
                <span className="font-semibold text-white capitalize">{inspectingItem.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Gateway Provider:</span>
                <span className="font-mono text-emerald-400 uppercase">
                  {inspectingItem.isMock ? `Mock (${inspectingItem.mockScenario})` : inspectingItem.provider}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Provider Message ID:</span>
                <span className="font-mono text-slate-200">{inspectingItem.providerMessageId || 'None'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Retry Count:</span>
                <span className="text-slate-200">
                  {inspectingItem.retryCount} / {inspectingItem.maxRetries}
                </span>
              </div>
              {inspectingItem.errorMessage && (
                <div className="pt-2 border-t border-slate-800 text-rose-400">
                  <span className="font-semibold">Error Trace: </span>
                  <span>{inspectingItem.errorMessage}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInspectingItem(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
