import React, { useState } from 'react';
import { 
  Building2, 
  Lock, 
  Mail, 
  ShieldCheck, 
  ArrowRight, 
  AlertCircle, 
  Sparkles, 
  Cpu, 
  Radio,
  KeyRound,
  Award,
  Eye,
  EyeOff,
  UserCheck
} from 'lucide-react';
import { api } from '../services/apiClient';
import { User } from '../types';
import collegeLogo from '../assets/images/mother_theressa_official_logo.jpg';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('admin@mtcet.ac.in');
  const [password, setPassword] = useState('Admin@1234');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await api.login(email, password);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background aesthetic glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white p-1 shadow-2xl shadow-emerald-900/40 border-2 theme-border flex items-center justify-center overflow-hidden hover:scale-105 transition-transform duration-200">
              <img
                src={collegeLogo}
                alt="Mother Theressa College of Engineering & Technology Official Emblem"
                className="w-full h-full rounded-full object-contain"
              />
            </div>
          </div>
        </div>
        <h2 className="mt-4 text-center text-xl sm:text-2xl font-bold tracking-tight text-white">
          Mother Theressa College of Engineering & Technology
        </h2>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="text-[11px] font-bold text-rose-300 bg-rose-950/50 px-3 py-0.5 rounded-full border border-rose-600/40 tracking-widest uppercase">
            Duty • Devotion • Dedication
          </span>
        </div>
        <p className="mt-1.5 text-center text-xs theme-accent-text font-medium">
          B-Tech • M-Tech • Diploma • MBA Programs
        </p>
        <p className="mt-0.5 text-center text-xs text-slate-400">
          Student Attendance & Automated Parent Alert System
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-900 border theme-border py-8 px-6 sm:px-10 shadow-2xl rounded-2xl">
          {error && (
            <div className="mb-6 p-3.5 bg-rose-950/60 border border-rose-800/80 rounded-xl text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Staff Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="member@mtcet.ac.in"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Staff Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 theme-btn-primary font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-emerald-500/20 transition disabled:opacity-50 cursor-pointer text-sm"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to MTCET Portal</span>
                  <ArrowRight className="w-4 h-4 text-slate-950" />
                </>
              )}
            </button>
          </form>

          {/* Quick-fill Demo Staff Accounts */}
          <div className="mt-8 pt-6 border-t border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-3">
              <KeyRound className="w-3.5 h-3.5 text-blue-400" />
              <span>Select Authorized Role (Fast-Track Login):</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@mtcet.ac.in', 'Admin@1234')}
                className="text-left px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-blue-700/60 hover:bg-slate-800/60 transition cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <p className="text-xs font-semibold text-white group-hover:text-blue-300">
                    Dr. K. V. Subba Rao
                  </p>
                  <p className="text-[11px] text-slate-400">Principal / Administrator (MTCET)</p>
                </div>
                <span className="text-[10px] bg-blue-900/40 text-blue-300 px-2 py-0.5 rounded border border-blue-700/40 font-mono">
                  Principal
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('attendance@mtcet.ac.in', 'Dean@1234')}
                className="text-left px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-blue-700/60 hover:bg-slate-800/60 transition cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <p className="text-xs font-semibold text-white group-hover:text-blue-300">
                    Prof. S. R. Chary
                  </p>
                  <p className="text-[11px] text-slate-400">Academic Attendance Dean (MTCET)</p>
                </div>
                <span className="text-[10px] bg-indigo-900/40 text-indigo-300 px-2 py-0.5 rounded border border-indigo-700/40 font-mono">
                  Dean Login
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('hod.cse@mtcet.ac.in', 'Staff@1234')}
                className="text-left px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-blue-700/60 hover:bg-slate-800/60 transition cursor-pointer flex items-center justify-between group"
              >
                <div>
                  <p className="text-xs font-semibold text-white group-hover:text-blue-300">
                    Prof. K. Venkatesh
                  </p>
                  <p className="text-[11px] text-slate-400">HOD - CSE, CSM, CSIT, CSD</p>
                </div>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono">
                  HOD Login
                </span>
              </button>
            </div>
            <p className="mt-3 text-[11px] text-slate-400 flex items-start gap-1.5 leading-relaxed">
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Faculty and staff added under <strong className="text-slate-200">Portal Members</strong> can sign in directly above using their assigned MTCET email and password.
              </span>
            </p>
          </div>

          {/* System Security Badges */}
          <div className="mt-6 pt-4 border-t border-slate-800/70 flex items-center justify-center gap-4 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Role-Based Access
            </span>
            <span className="flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 theme-accent-text" />
              SMS Mock Engine
            </span>
            <span className="flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-emerald-400" />
              DLT Compliant
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
