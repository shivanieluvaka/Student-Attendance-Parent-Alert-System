import React, { useState } from 'react';
import { 
  Building2, 
  ShieldCheck, 
  Cpu, 
  Radio, 
  LogOut, 
  Sliders, 
  AlertTriangle,
  Award,
  Palette,
  Check
} from 'lucide-react';
import { SmsSettings, User } from '../types';
import collegeLogo from '../assets/images/mother_theressa_official_logo.jpg';

export interface ThemeOption {
  id: string;
  name: string;
  color: string;
  bgPreview: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'emerald-campus', name: 'Emerald Campus & Mint', color: '#10b981', bgPreview: 'bg-emerald-500' },
  { id: 'crimson-maroon', name: 'Crimson Collegiate', color: '#f43f5e', bgPreview: 'bg-rose-500' },
  { id: 'ocean-sapphire', name: 'Ocean Sapphire', color: '#38bdf8', bgPreview: 'bg-sky-500' },
  { id: 'imperial-amethyst', name: 'Imperial Amethyst', color: '#a855f7', bgPreview: 'bg-purple-500' },
  { id: 'royal-amber', name: 'Royal Amber & Navy', color: '#f59e0b', bgPreview: 'bg-amber-500' },
];

interface HeaderProps {
  user: User | null;
  smsConfig: SmsSettings | null;
  onLogout: () => void;
  onOpenSmsSettings: () => void;
  currentTheme?: string;
  onThemeChange?: (themeId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  smsConfig,
  onLogout,
  onOpenSmsSettings,
  currentTheme = 'emerald-campus',
  onThemeChange,
}) => {
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const activeThemeObj = THEME_OPTIONS.find((t) => t.id === currentTheme) || THEME_OPTIONS[0];

  return (
    <header className="theme-bg-surface border-b theme-border sticky top-0 z-30 transition-colors duration-300">
      {/* Top SMS Mocking Mode Persistent Alert Banner if Mocking is Active */}
      {smsConfig?.mockEnabled && (
        <div className="theme-bg-surface border-b theme-border px-4 py-1.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2 shadow-inner">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="font-semibold tracking-wide uppercase theme-accent-text">
              ⚡ SMS Mock Mode Active:
            </span>
            <span className="text-slate-400 hidden sm:inline">
              Simulated carrier delivery enabled. No real SMS sent or billed.
            </span>
            <span className="theme-accent-muted theme-accent-text px-2 py-0.5 rounded font-mono border theme-border text-[11px]">
              Scenario: {smsConfig.mockScenario.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          <button
            onClick={onOpenSmsSettings}
            className="flex items-center gap-1.5 theme-accent-muted hover:opacity-90 theme-accent-text px-2.5 py-1 rounded text-xs font-medium border theme-border transition cursor-pointer"
          >
            <Sliders className="w-3 h-3" />
            <span>Configure Mock Scenarios</span>
          </button>
        </div>
      )}

      {/* Main Header Bar */}
      <div className="px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Left: Branding */}
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-full bg-white p-0.5 shadow-lg border theme-border flex items-center justify-center overflow-hidden">
              <img
                src={collegeLogo}
                alt="Mother Theressa College of Engineering & Technology Official Logo"
                className="w-full h-full rounded-full object-contain"
              />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">
                {smsConfig?.collegeName || 'Mother Theressa College of Engineering and Technology'}
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full theme-accent-muted">
                <Award className="w-3 h-3 theme-accent-text" />
                Estd. 1999 • Peddapalli
              </span>
            </div>
            <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
              <span className="font-semibold theme-accent-text">2,226 Students</span>
              <span>•</span>
              <span>15 Branches (B-Tech • Diploma • M-Tech • MBA)</span>
              <span>•</span>
              <span className="text-emerald-400 font-medium">Automated Attendance & Alerts</span>
            </p>
          </div>
        </div>

        {/* Right: Theme Switcher + SMS Status Chip + User Profile */}
        <div className="flex items-center gap-2.5">
          {/* Theme Color Switcher */}
          <div className="relative">
            <button
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              title="Change College Portal Theme Colour"
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border theme-border bg-slate-900/80 hover:bg-slate-800 text-xs font-medium text-slate-200 transition cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 theme-accent-text" />
              <span className="hidden md:inline">Theme:</span>
              <span className="flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${activeThemeObj.bgPreview}`} />
                <span className="text-xs font-semibold text-white">{activeThemeObj.name}</span>
              </span>
            </button>

            {showThemeMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border theme-border shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                  Select Theme Palette
                </div>
                <div className="mt-1 space-y-1">
                  {THEME_OPTIONS.map((theme) => {
                    const isSelected = theme.id === currentTheme;
                    return (
                      <button
                        key={theme.id}
                        onClick={() => {
                          onThemeChange?.(theme.id);
                          setShowThemeMenu(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                          isSelected
                            ? 'bg-slate-800/90 text-white border theme-border font-bold'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-3.5 h-3.5 rounded-full ${theme.bgPreview} shadow-sm border border-white/20`} />
                          <span>{theme.name}</span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 theme-accent-text" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* SMS Status Badge */}
          <button
            onClick={onOpenSmsSettings}
            title="Click to manage SMS Gateway & Mock settings"
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
              smsConfig?.mockEnabled
                ? 'bg-amber-950/50 border-amber-700/60 text-amber-300 hover:bg-amber-900/50'
                : 'bg-emerald-950/50 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/50'
            }`}
          >
            {smsConfig?.mockEnabled ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                <span>Simulated SMS</span>
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5 text-emerald-400" />
                <span>Live Gateway ({smsConfig?.activeProvider.toUpperCase()})</span>
              </>
            )}
          </button>

          {/* User Profile Info */}
          {user && (
            <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l theme-border">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <p className="text-[11px] theme-accent-text font-mono">{user.role}</p>
              </div>
              <div className="w-8 h-8 rounded-full theme-accent-muted flex items-center justify-center font-bold text-xs">
                {user.name.charAt(0)}
              </div>
              <button
                onClick={onLogout}
                title="Sign Out"
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-xl transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
