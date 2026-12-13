import React from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  Users,
  MessageSquareWarning,
  Settings,
  ShieldAlert,
  BookOpenCheck,
  Cpu,
  ChevronRight,
  Flame,
  UserCog,
} from 'lucide-react';
import { SmsSettings } from '../types';
import collegeLogo from '../assets/images/mother_theressa_official_logo.jpg';

export type NavTab = 'dashboard' | 'attendance' | 'students' | 'notifications' | 'sms-settings' | 'members' | 'audit' | 'guide';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  smsConfig: SmsSettings | null;
  pendingFailedCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  smsConfig,
  pendingFailedCount = 0,
}) => {
  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'attendance' as NavTab,
      label: 'Daily Attendance',
      icon: CalendarCheck2,
      badge: null,
    },
    {
      id: 'students' as NavTab,
      label: 'Student Directory',
      icon: Users,
      badge: null,
    },
    {
      id: 'notifications' as NavTab,
      label: 'Parent SMS Alerts',
      icon: MessageSquareWarning,
      badge: pendingFailedCount > 0 ? `${pendingFailedCount} failed` : null,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    },
    {
      id: 'sms-settings' as NavTab,
      label: 'SMS Simulation & Gateway',
      icon: Settings,
      badge: smsConfig?.mockEnabled ? 'MOCK' : 'LIVE',
      badgeColor: smsConfig?.mockEnabled
        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    },
    {
      id: 'members' as NavTab,
      label: 'Portal Members',
      icon: UserCog,
      badge: null,
    },
    {
      id: 'audit' as NavTab,
      label: 'Security Audit Logs',
      icon: ShieldAlert,
      badge: null,
    },
    {
      id: 'guide' as NavTab,
      label: 'DLT & SMS Guide',
      icon: BookOpenCheck,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 theme-bg-surface border-r theme-border flex flex-col justify-between shrink-0 min-h-[calc(100vh-65px)] transition-colors duration-300">
      {/* Navigation Links */}
      <div className="p-4 space-y-2">
        {/* College Emblem Card */}
        <div className="p-3 bg-slate-950/80 border theme-border rounded-2xl shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-full bg-white p-0.5 shrink-0 border theme-border shadow flex items-center justify-center overflow-hidden">
              <img
                src={collegeLogo}
                alt="Mother Theressa College Logo"
                className="w-full h-full rounded-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white tracking-tight truncate">Mother Theressa</p>
              <p className="text-[10px] theme-accent-text font-mono truncate font-semibold">College of Engg & Tech</p>
              <span className="inline-block mt-0.5 px-1.5 py-0.2 text-[9px] font-bold tracking-wider uppercase theme-accent-muted rounded">
                2,226 Students
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 px-3 pt-2">
          Management Console
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                isActive
                  ? 'theme-btn-primary font-bold'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'inherit' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border uppercase ${
                    isActive ? 'bg-black/30 border-black/20 font-bold' : item.badgeColor
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-slate-800/80">
        <div className="bg-slate-950/70 border theme-border rounded-xl p-3">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="w-4 h-4 theme-accent-text" />
            <span className="text-xs font-semibold text-slate-200">SMS Engine Status</span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-400">
            <div className="flex justify-between">
              <span>Mode:</span>
              <span
                className={`font-semibold ${
                  smsConfig?.mockEnabled ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {smsConfig?.mockEnabled ? 'Mock Simulation' : 'Live Carrier'}
              </span>
            </div>
            {smsConfig?.mockEnabled && (
              <div className="flex justify-between">
                <span>Scenario:</span>
                <span className="text-slate-300 capitalize text-[11px] font-mono">
                  {smsConfig.mockScenario.replace('_', ' ')}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span>DLT Template:</span>
              <span className="text-slate-300 text-[11px]">Approved</span>
            </div>
          </div>
          <button
            onClick={() => onSelectTab('sms-settings')}
            className="mt-3 w-full text-center text-xs theme-accent-muted py-1.5 rounded-lg transition cursor-pointer flex items-center justify-center gap-1 font-semibold"
          >
            <span>Change Settings</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </aside>
  );
};
