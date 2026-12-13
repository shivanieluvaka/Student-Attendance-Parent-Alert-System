import React from 'react';
import {
  BookOpenCheck,
  ShieldCheck,
  Smartphone,
  Cpu,
  Globe,
  CheckCircle2,
  AlertTriangle,
  Key,
  Server,
  FileText,
} from 'lucide-react';

export const SetupGuideView: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
        <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <BookOpenCheck className="w-5 h-5 text-blue-400" />
          <span>College SMS Gateway & DLT Compliance Documentation</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Step-by-step instructions for operating the Attendance System, SMS Mocking, and production telecom gateways
        </p>
      </div>

      {/* Section 1: Overview & SMS Mocking Engine */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center font-bold text-xs">
            1
          </div>
          <h3 className="text-base font-bold text-white">
            SMS Mocking & Simulation Engine (No Cost Testing)
          </h3>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          The system comes with an integrated <strong className="text-amber-300">Carrier Simulation Engine</strong> enabled by default. This ensures you can thoroughly test the attendance workflow, automated absentee identification, delivery receipt processing, and retry logic without spending telecom credits or acquiring carrier credentials.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-white mb-1">Predefined Scenarios</h4>
            <ul className="space-y-1.5 text-slate-400 text-[11px]">
              <li>• <strong className="text-emerald-400">100% Perfect Delivery:</strong> Instant delivery for all absentees.</li>
              <li>• <strong className="text-blue-400">Mixed Real-World (Default):</strong> 85% Delivered, 10% In-Transit, 5% Flake.</li>
              <li>• <strong className="text-amber-400">Network Flake (50% failure):</strong> Generates 504 timeouts to test retries.</li>
              <li>• <strong className="text-rose-400">TRAI DND Blocked:</strong> Rejection due to National DND preference.</li>
              <li>• <strong className="text-purple-400">Invalid Mobile Number:</strong> Operator rejection of bad MSISDN.</li>
            </ul>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-white mb-1">Testing Workflow</h4>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-400 text-[11px]">
              <li>Go to <strong className="text-white">Daily Attendance</strong>.</li>
              <li>Mark 2-3 students as <span className="text-rose-400 font-semibold">Absent</span>.</li>
              <li>Click <strong className="text-blue-400">Finalize & Dispatch SMS</strong> and confirm.</li>
              <li>Observe instant notifications in the <strong className="text-white">Parent SMS Alerts</strong> tab.</li>
              <li>If testing with "Network Flake", click <strong className="text-rose-400">Retry Failed</strong> to test self-healing!</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Section 2: Indian SMS Gateway & DLT Compliance (TRAI) */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center justify-center font-bold text-xs">
            2
          </div>
          <h3 className="text-base font-bold text-white">
            Indian SMS Gateway & TRAI DLT Compliance Setup
          </h3>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Under Telecom Regulatory Authority of India (TRAI) directives, colleges operating in India must send automated student attendance alerts via registered Distributed Ledger Technology (DLT) portals (e.g., Vilpower / Jio / Airtel / Smartping / BSNL DLT):
        </p>

        <div className="space-y-3 text-xs">
          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-blue-400 mb-1">1. Entity Registration & 6-Character Sender ID Header</h4>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Register your college on a DLT portal with an Educational Entity Type. Request an approved 6-character alpha header representing your institution (e.g., <code className="text-white bg-slate-800 px-1 rounded">APEXCL</code> or <code className="text-white bg-slate-800 px-1 rounded">APEXIN</code>).
            </p>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-emerald-400 mb-1">2. Transactional Content Template Approval (English & Telugu)</h4>
            <p className="text-slate-400 text-[11px] leading-relaxed mb-2">
              Register both English and Telugu Attendance Alert Content Templates under the Service Implicit / Transactional category:
            </p>
            <div className="space-y-2">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">English Template:</span>
                <div className="p-2.5 bg-slate-900 rounded-lg font-mono text-[11px] text-slate-300 border border-slate-800 mt-1">
                  Dear Parent/Guardian, your child &#123;#var#&#125;, Roll No. &#123;#var#&#125;, has been marked absent at &#123;#var#&#125; on &#123;#var#&#125;. Please contact the college office at &#123;#var#&#125; if you have any questions.
                </div>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Telugu (తెలుగు) Template:</span>
                <div className="p-2.5 bg-slate-900 rounded-lg font-mono text-[11px] text-slate-300 border border-slate-800 mt-1">
                  గౌరవనీయులైన తల్లిదండ్రులు/సంరక్షకులకు, మీ కుమారుడు/కుమార్తె &#123;#var#&#125; (రోల్ నెం: &#123;#var#&#125;), &#123;#var#&#125; తేదీన &#123;#var#&#125; కళాశాలకు రాలేదు (హాజరు కాలేదు). ఏవైనా సందేహాలుంటే కళాశాల కార్యాలయం &#123;#var#&#125; నంబరులో సంప్రదించండి.
                </div>
              </div>
            </div>
            <p className="text-slate-500 text-[10px] mt-1.5">
              Copy the resulting Template IDs into <code className="text-slate-300">SMS_DLT_TEMPLATE_ID</code> and <code className="text-slate-300">SMS_DLT_TELUGU_TEMPLATE_ID</code>.
            </p>
          </div>

          <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
            <h4 className="font-semibold text-emerald-400 mb-1">3. Environment Variables Configuration</h4>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Add the following to your server environment variables or Cloud Run secrets:
            </p>
            <pre className="mt-2 p-2.5 bg-slate-900 rounded-lg font-mono text-[11px] text-emerald-300 overflow-x-auto border border-slate-800">
{`SMS_PROVIDER="msg91" # Or fast2sms
SMS_API_KEY="your_gateway_auth_key"
SMS_SENDER_ID="MTCETX"
SMS_LANGUAGE="bilingual" # bilingual, english, or telugu
SMS_DLT_TEMPLATE_ID="1207161234567890123"
SMS_DLT_TELUGU_TEMPLATE_ID="1207169876543210987"`}
            </pre>
          </div>
        </div>
      </div>

      {/* Section 3: Twilio International Setup */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center justify-center font-bold text-xs">
            3
          </div>
          <h3 className="text-base font-bold text-white">Twilio API Configuration (Global)</h3>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          For global messaging or campuses outside India, configure Twilio by adding the following credentials to your server environment variables:
        </p>

        <pre className="p-3 bg-slate-950 rounded-xl font-mono text-[11px] text-indigo-300 border border-slate-800 overflow-x-auto">
{`SMS_PROVIDER="twilio"
TWILIO_ACCOUNT_SID="ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
TWILIO_AUTH_TOKEN="your_auth_token"
TWILIO_FROM_NUMBER="+1234567890"`}
        </pre>

        <div className="p-3 bg-emerald-950/40 border border-emerald-800/50 rounded-xl text-emerald-300 text-xs flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong>Zero Frontend Credential Exposure:</strong> All carrier API calls occur exclusively server-side. Frontend clients never receive secret keys or auth tokens.
          </span>
        </div>
      </div>
    </div>
  );
};
