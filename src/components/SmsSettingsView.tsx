import React, { useState } from 'react';
import {
  Settings,
  Cpu,
  Radio,
  Sliders,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Server,
  Zap,
  Info,
  Key,
  Globe,
  SlidersHorizontal,
} from 'lucide-react';
import { SmsSettings, SmsMockScenario, NotificationRecord } from '../types';
import { api } from '../services/apiClient';

interface SmsSettingsViewProps {
  smsConfig: SmsSettings | null;
  onConfigUpdated: (newConfig: SmsSettings) => void;
  onRefreshStats: () => void;
}

const SCENARIOS: {
  id: SmsMockScenario;
  title: string;
  badge: string;
  badgeColor: string;
  description: string;
  behavior: string;
}[] = [
  {
    id: 'perfect',
    title: '100% Perfect Delivery',
    badge: '100% Success',
    badgeColor: 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50',
    description: 'Instant successful delivery for every parent notification without any failures.',
    behavior: 'All absent notifications immediately transition to "Delivered" with simulated carrier DLR IDs.',
  },
  {
    id: 'mixed',
    title: 'Mixed Real-World Distribution (Recommended)',
    badge: 'Standard Mix',
    badgeColor: 'bg-blue-950/60 text-blue-300 border-blue-600/50',
    description: 'Realistic telecom operator behavior with ~85% delivered, 10% in-transit, and 5% retryable network flukes.',
    behavior: 'Simulates authentic telecom variance so staff can experience both delivered and in-transit statuses.',
  },
  {
    id: 'network_flake',
    title: 'Network Congestion & Timeout (50% Failure)',
    badge: 'High Failure (Test Retry)',
    badgeColor: 'bg-amber-950/60 text-amber-300 border-amber-600/50',
    description: 'Simulates 50% carrier route queue saturation and 504 gateway timeouts.',
    behavior: 'Forces temporary retryable delivery failures, allowing administrators to test the "Retry All Failed" button.',
  },
  {
    id: 'dnd_blocked',
    title: 'National DND / NDNC Registry Blocked',
    badge: 'Regulatory Block',
    badgeColor: 'bg-rose-950/60 text-rose-300 border-rose-600/50',
    description: 'Simulates telecom operator rejection due to recipient enrollment in National Do-Not-Disturb registries.',
    behavior: 'Generates error code "TRAI_DND_BLOCKED_403" for regulatory audit validation.',
  },
  {
    id: 'invalid_numbers',
    title: 'Invalid MSISDN / Unallocated Number',
    badge: 'Telco Rejection',
    badgeColor: 'bg-purple-950/60 text-purple-300 border-purple-600/50',
    description: 'Simulates mobile network operator rejection of out-of-service or unallocated telephone numbers.',
    behavior: 'Generates error code "TELCO_UNALLOCATED_NUMBER_400" requiring parent phone verification.',
  },
];

export const SmsSettingsView: React.FC<SmsSettingsViewProps> = ({
  smsConfig,
  onConfigUpdated,
  onRefreshStats,
}) => {
  const [mockEnabled, setMockEnabled] = useState(smsConfig?.mockEnabled ?? true);
  const [mockScenario, setMockScenario] = useState<SmsMockScenario>(smsConfig?.mockScenario ?? 'mixed');
  const [simulatedDelayMs, setSimulatedDelayMs] = useState(smsConfig?.simulatedDelayMs ?? 500);
  const [activeProvider, setActiveProvider] = useState(smsConfig?.activeProvider ?? 'mock');
  const [languageMode, setLanguageMode] = useState<'bilingual' | 'english' | 'telugu'>(smsConfig?.languageMode ?? 'bilingual');
  const [collegeName, setCollegeName] = useState(smsConfig?.collegeName ?? 'Mother Theressa College of Engineering and Technology');
  const [collegePhone, setCollegePhone] = useState(smsConfig?.collegePhone ?? '+91 8728 223456');
  const [smsSenderId, setSmsSenderId] = useState(smsConfig?.smsSenderId ?? 'MTCETX');
  const [dltTemplateId, setDltTemplateId] = useState(smsConfig?.dltTemplateId ?? '1207161234567890123');
  const [dltTemplateTeluguId, setDltTemplateTeluguId] = useState(smsConfig?.dltTemplateTeluguId ?? '1207169876543210987');
  const [previewTab, setPreviewTab] = useState<'bilingual' | 'english' | 'telugu'>('bilingual');

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Test SMS Dispatcher State
  const [testPhone, setTestPhone] = useState('+919876543210');
  const [testStudentName, setTestStudentName] = useState('Rahul Varma');
  const [testRollNumber, setTestRollNumber] = useState('21MT1A0501');
  const [testScenarioOverride, setTestScenarioOverride] = useState<string>('use_default');
  const [testLanguageMode, setTestLanguageMode] = useState<'bilingual' | 'english' | 'telugu'>('bilingual');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<NotificationRecord | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await api.updateSmsSettings({
        mockEnabled,
        mockScenario,
        simulatedDelayMs,
        activeProvider: mockEnabled ? 'mock' : activeProvider,
        languageMode,
        collegeName,
        collegePhone,
        smsSenderId,
        dltTemplateId,
        dltTemplateTeluguId,
      });

      onConfigUpdated(res.settings);
      setSaveMessage({ text: 'SMS gateway, bilingual language & simulation settings saved successfully.', type: 'success' });
      onRefreshStats();
    } catch (err: any) {
      setSaveMessage({ text: err.message || 'Failed to save settings.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestSms = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestLoading(true);
    setTestResult(null);
    setTestError(null);

    try {
      const res = await api.sendTestSms({
        testPhone,
        studentName: testStudentName,
        rollNumber: testRollNumber,
        scenarioOverride: testScenarioOverride === 'use_default' ? undefined : testScenarioOverride,
        languageMode: testLanguageMode,
      });
      setTestResult(res.result);
      onRefreshStats();
    } catch (err: any) {
      setTestError(err.message || 'Test SMS dispatch failed.');
    } finally {
      setTestLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <span>SMS Gateway & Mock Simulation Engine</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Toggle between live telecom gateways and local simulation scenarios with zero carrier cost
          </p>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-2 rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
        >
          {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <SaveIcon className="w-3.5 h-3.5" />}
          <span>Save Configuration</span>
        </button>
      </div>

      {saveMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md ${
            saveMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {saveMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{saveMessage.text}</span>
          </div>
          <button
            onClick={() => setSaveMessage(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary Mode Toggle Card */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                mockEnabled
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {mockEnabled ? <Cpu className="w-5 h-5" /> : <Radio className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Operation Mode:</span>
                <span
                  className={`text-sm px-2.5 py-0.5 rounded-full font-mono border ${
                    mockEnabled
                      ? 'bg-amber-950/60 text-amber-300 border-amber-600/50'
                      : 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                  }`}
                >
                  {mockEnabled ? '⚡ SIMULATED (MOCK) SMS' : '📡 REAL SMS GATEWAY'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {mockEnabled
                  ? 'Mocking enabled: The system will simulate carrier delivery statuses without contacting real telecom gateways.'
                  : 'Real mode enabled: Outgoing alerts will be submitted to the configured carrier (Twilio / MSG91 / Fast2SMS).'}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 font-medium">Real Gateway</span>
            <button
              type="button"
              onClick={() => setMockEnabled(!mockEnabled)}
              className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                mockEnabled ? 'bg-amber-500' : 'bg-blue-600'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  mockEnabled ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-xs text-amber-400 font-semibold">Mock Mode</span>
          </div>
        </div>

        {/* Warning if switching to Real Gateway without credentials */}
        {!mockEnabled && (
          <div className="p-3.5 bg-blue-950/40 border border-blue-700/60 rounded-xl text-xs text-blue-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Real Gateway Requirements: </span>
              <span>
                To transmit live SMS via telecom networks, ensure your server environment variables (TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN or SMS_API_KEY) are configured. If unconfigured, the gateway will return friendly missing credential errors.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Mock Scenarios Selection (Visible when Mock Mode is active) */}
      {mockEnabled && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Predefined Mock Simulation Scenarios</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select how the simulation engine handles parent SMS delivery when attendance is finalized
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {SCENARIOS.map((sc) => {
              const isSelected = mockScenario === sc.id;
              return (
                <div
                  key={sc.id}
                  onClick={() => setMockScenario(sc.id)}
                  className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-blue-950/40 border-blue-500 ring-1 ring-blue-500/50 shadow-md'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h4 className="text-xs font-bold text-white">{sc.title}</h4>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${sc.badgeColor}`}>
                        {sc.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mb-3">{sc.description}</p>
                  </div>
                  <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                    <span className="font-semibold text-slate-400">Effect: </span>
                    <span>{sc.behavior}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Artificial Latency Slider */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <label className="block text-xs font-semibold text-white">
                Simulated Carrier Latency: <span className="text-blue-400">{simulatedDelayMs} ms</span>
              </label>
              <p className="text-[11px] text-slate-400">
                Adds realistic artificial round-trip time for telecom gateway dispatch and delivery confirmation
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-64">
              <span className="text-[11px] text-slate-500">0ms</span>
              <input
                type="range"
                min="0"
                max="2000"
                step="100"
                value={simulatedDelayMs}
                onChange={(e) => setSimulatedDelayMs(Number(e.target.value))}
                className="w-full accent-blue-500 cursor-pointer"
              />
              <span className="text-[11px] text-slate-500">2s</span>
            </div>
          </div>
        </div>
      )}

      {/* Real Gateway Provider Options (Visible when Real Mode is active) */}
      {!mockEnabled && (
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Real SMS Gateway Selection</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Choose the carrier adapter connected to your server environment secrets
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Twilio */}
            <div
              onClick={() => setActiveProvider('twilio')}
              className={`p-4 rounded-xl border transition cursor-pointer ${
                activeProvider === 'twilio'
                  ? 'bg-blue-950/40 border-blue-500 ring-1 ring-blue-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-white">Twilio API</h4>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    smsConfig?.realGatewayConfigured.twilio
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {smsConfig?.realGatewayConfigured.twilio ? 'Configured' : 'Env Missing'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Global telecommunication gateway using TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.
              </p>
            </div>

            {/* MSG91 */}
            <div
              onClick={() => setActiveProvider('msg91')}
              className={`p-4 rounded-xl border transition cursor-pointer ${
                activeProvider === 'msg91'
                  ? 'bg-blue-950/40 border-blue-500 ring-1 ring-blue-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-white">MSG91 (India DLT)</h4>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    smsConfig?.realGatewayConfigured.msg91
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {smsConfig?.realGatewayConfigured.msg91 ? 'Configured' : 'Env Missing'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Indian telecommunications gateway with TRAI DLT flow template ID and approved sender ID.
              </p>
            </div>

            {/* Fast2SMS */}
            <div
              onClick={() => setActiveProvider('fast2sms')}
              className={`p-4 rounded-xl border transition cursor-pointer ${
                activeProvider === 'fast2sms'
                  ? 'bg-blue-950/40 border-blue-500 ring-1 ring-blue-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold text-white">Fast2SMS Gateway</h4>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    smsConfig?.realGatewayConfigured.fast2sms
                      ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {smsConfig?.realGatewayConfigured.fast2sms ? 'Configured' : 'Env Missing'}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Direct bulk SMS integration for Indian numbers using authorization token.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* College Branding & DLT Template Settings */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Server className="w-4 h-4 text-blue-400" />
          <span>College Header & Transactional Template Settings</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-300 mb-1">College Official Name</label>
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">College Office Contact Number</label>
            <input
              type="text"
              value={collegePhone}
              onChange={(e) => setCollegePhone(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Indian SMS Sender ID (6-char DLT Header)
            </label>
            <input
              type="text"
              maxLength={6}
              value={smsSenderId}
              onChange={(e) => setSmsSenderId(e.target.value.toUpperCase())}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono uppercase"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">English DLT Template ID</label>
            <input
              type="text"
              value={dltTemplateId}
              onChange={(e) => setDltTemplateId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-300 mb-1">Telugu (తెలుగు) DLT Template ID</label>
            <input
              type="text"
              value={dltTemplateTeluguId}
              onChange={(e) => setDltTemplateTeluguId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>
        </div>
      </div>

      {/* Language & Bilingual Template Configuration (English & Telugu) */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>SMS Language & Bilingual Dispatch (English & Telugu)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose whether parent alerts are dispatched in combined bilingual format (English + Telugu), English only, or Telugu only.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-950/70 border border-emerald-600/50 text-emerald-300 inline-flex items-center gap-1.5 self-start sm:self-auto">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Active: {languageMode === 'bilingual' ? 'English & Telugu (ద్విభాష)' : languageMode.toUpperCase()}</span>
          </span>
        </div>

        {/* Language Selection Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              setLanguageMode('bilingual');
              setPreviewTab('bilingual');
            }}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
              languageMode === 'bilingual'
                ? 'theme-bg-surface border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">English & Telugu (ద్విభాష)</span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-emerald-950/70 text-emerald-300 border border-emerald-600/40">
                Recommended
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Dispatches both English and Telugu translations combined in one notice. Ensures all parents in Telangana & AP clearly comprehend absenteeism alerts.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setLanguageMode('english');
              setPreviewTab('english');
            }}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
              languageMode === 'english'
                ? 'theme-bg-surface border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">English Only</span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-800 text-slate-300">
                Standard
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Dispatches the formal English transactional text registered with TRAI DLT portals.
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setLanguageMode('telugu');
              setPreviewTab('telugu');
            }}
            className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
              languageMode === 'telugu'
                ? 'theme-bg-surface border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">Telugu Only (తెలుగు మాత్రమే)</span>
              <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-indigo-950/70 text-indigo-300 border border-indigo-700/40">
                మాతృభాష
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Dispatches pure Telugu transactional message for regional native language communication.
            </p>
          </button>
        </div>

        {/* Live Message Preview & DLT Text Display */}
        <div className="space-y-2 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300">Live SMS Dispatch Preview:</span>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewTab('bilingual')}
                  className={`px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                    previewTab === 'bilingual' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English & Telugu
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('english')}
                  className={`px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                    previewTab === 'english' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('telugu')}
                  className={`px-2 py-0.5 rounded-md font-medium transition cursor-pointer ${
                    previewTab === 'telugu' ? 'theme-btn-primary' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  తెలుగు (Telugu)
                </button>
              </div>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">
              Sender: {smsSenderId} (DLT Registered)
            </span>
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
            {previewTab === 'bilingual' && (
              <div className="text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line">
                <span className="font-semibold text-emerald-400">[MTCET Attendance Alert / హాజరు హెచ్చరిక]</span>{'\n'}
                Dear Parent/Guardian, your child <span className="font-semibold text-white">Rahul Varma</span>, Roll No. <span className="font-mono text-emerald-400">21MT1A0501</span>, has been marked absent at <span className="font-semibold text-white">{collegeName}</span> on 2026-10-28. Please contact the college office at <span className="font-mono text-emerald-400">{collegePhone}</span> if you have any questions.{'\n\n'}
                <span className="font-semibold text-emerald-400">[తెలుగు వివరణ]:</span>{'\n'}
                గౌరవనీయులైన తల్లిదండ్రులు/సంరక్షకులకు, మీ కుమారుడు/కుమార్తె <span className="font-semibold text-white">Rahul Varma</span> (రోల్ నెం: <span className="font-mono text-emerald-400">21MT1A0501</span>), 2026-10-28 తేదీన <span className="font-semibold text-white">{collegeName}</span> కళాశాలకు రాలేదు (హాజరు కాలేదు). ఏవైనా సందేహాలుంటే కళాశాల కార్యాలయం <span className="font-mono text-emerald-400">{collegePhone}</span> నంబరులో సంప్రదించండి.
              </div>
            )}

            {previewTab === 'english' && (
              <div className="text-xs text-slate-200 leading-relaxed font-sans">
                Dear Parent/Guardian, your child <span className="font-semibold text-white">Rahul Varma</span>, Roll No. <span className="font-mono text-emerald-400">21MT1A0501</span>, has been marked absent at <span className="font-semibold text-white">{collegeName}</span> on 2026-10-28. Please contact the college office at <span className="font-mono text-emerald-400">{collegePhone}</span> if you have any questions.
              </div>
            )}

            {previewTab === 'telugu' && (
              <div className="text-xs text-slate-200 leading-relaxed font-sans">
                గౌరవనీయులైన తల్లిదండ్రులు/సంరక్షకులకు, మీ కుమారుడు/కుమార్తె <span className="font-semibold text-white">Rahul Varma</span> (రోల్ నెం: <span className="font-mono text-emerald-400">21MT1A0501</span>), 2026-10-28 తేదీన <span className="font-semibold text-white">{collegeName}</span> కళాశాలకు రాలేదు (హాజరు కాలేదు). ఏవైనా సందేహాలుంటే కళాశాల కార్యాలయం <span className="font-mono text-emerald-400">{collegePhone}</span> నంబరులో సంప్రదించండి.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Interactive SMS Test Box */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>Interactive Live SMS Test Dispatcher</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Transmit a sample alert to any mobile number in English & Telugu to verify carrier reception
            </p>
          </div>
        </div>

        <form onSubmit={handleSendTestSms} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Recipient Mobile (E.164)</label>
              <input
                type="text"
                required
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Sample Student Name</label>
              <input
                type="text"
                required
                value={testStudentName}
                onChange={(e) => setTestStudentName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Message Language</label>
              <select
                value={testLanguageMode}
                onChange={(e) => setTestLanguageMode(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="bilingual">English & Telugu (ద్విభాష)</option>
                <option value="english">English Only</option>
                <option value="telugu">Telugu Only (తెలుగు)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Test Scenario Override</label>
              <select
                value={testScenarioOverride}
                onChange={(e) => setTestScenarioOverride(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="use_default">Current Active ({mockScenario})</option>
                <option value="perfect">Force 100% Success</option>
                <option value="network_flake">Force Network Flake (50% error)</option>
                <option value="dnd_blocked">Force DND Blocked</option>
                <option value="invalid_numbers">Force Invalid Number Rejection</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-[11px] text-slate-400">
              {mockEnabled
                ? '⚡ Will be simulated through mock engine in English & Telugu'
                : `📡 Will be sent via real carrier (${activeProvider})`}
            </p>

            <button
              type="submit"
              disabled={testLoading}
              className="px-5 py-2 rounded-xl theme-btn-primary font-semibold shadow-lg shadow-emerald-600/30 transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {testLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Dispatch Test SMS</span>
            </button>
          </div>
        </form>

        {/* Test Result Card */}
        {testResult && (
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200">Dispatcher Execution Result:</span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] ${
                  testResult.status === 'delivered'
                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/60'
                    : testResult.status === 'sent'
                    ? 'bg-blue-950/60 text-blue-300 border border-blue-700/60'
                    : 'bg-rose-950/60 text-rose-300 border border-rose-700/60'
                }`}
              >
                {testResult.status}
              </span>
            </div>
            <div className="p-3 bg-slate-900 rounded-lg text-slate-300 text-[11px] leading-relaxed">
              {testResult.messageText}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-400 pt-1">
              <div>
                <span>Provider: </span>
                <span className="font-mono text-white">
                  {testResult.isMock ? `Mock (${testResult.mockScenario})` : testResult.provider}
                </span>
              </div>
              <div>
                <span>Message ID: </span>
                <span className="font-mono text-white">{testResult.providerMessageId || 'None'}</span>
              </div>
              <div>
                <span>Recipient: </span>
                <span className="font-mono text-white">{testResult.parentPhone}</span>
              </div>
              <div>
                <span>Timestamp: </span>
                <span className="text-white">{new Date(testResult.lastAttemptAt).toLocaleTimeString()}</span>
              </div>
            </div>
            {testResult.errorMessage && (
              <div className="pt-2 text-rose-400 text-[11px]">
                <span className="font-semibold">Reason: </span>
                <span>{testResult.errorMessage}</span>
              </div>
            )}
          </div>
        )}

        {testError && (
          <div className="p-3.5 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{testError}</span>
          </div>
        )}
      </div>
    </div>
  );
};

function SaveIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}
