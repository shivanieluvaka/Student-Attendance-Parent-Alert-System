/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { api } from './services/apiClient';
import { User, SmsSettings, DashboardStats } from './types';
import { LoginPage } from './components/LoginPage';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { AttendanceView } from './components/AttendanceView';
import { StudentManagementView } from './components/StudentManagementView';
import { NotificationsView } from './components/NotificationsView';
import { SmsSettingsView } from './components/SmsSettingsView';
import { AuditLogView } from './components/AuditLogView';
import { SetupGuideView } from './components/SetupGuideModal';
import { PortalMembersView } from './components/PortalMembersView';

export default function App() {
  const [user, setUser] = useState<User | null>(api.getUser());
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [smsConfig, setSmsConfig] = useState<SmsSettings | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [theme, setTheme] = useState<string>(() => {
    const saved = localStorage.getItem('mtcet_theme');
    // If empty or previously set to royal-amber, switch to the new emerald-campus theme
    if (!saved || saved === 'royal-amber') {
      return 'emerald-campus';
    }
    return saved;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mtcet_theme', theme);
  }, [theme]);

  // Initial user session and data fetch
  useEffect(() => {
    if (api.isAuthenticated()) {
      api.fetchMe().then((res) => {
        setUser(res.user);
      }).catch(() => {
        setUser(null);
      });
    }
  }, []);

  // Fetch dashboard stats & SMS settings whenever user is signed in or date changes
  const refreshStats = async (date: string = selectedDate) => {
    if (!api.isAuthenticated()) return;
    setLoadingStats(true);
    try {
      const data = await api.getDashboardStats(date);
      setStats(data);
      setSmsConfig(data.smsConfig);
    } catch {
      // ignore
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    if (user) {
      refreshStats(selectedDate);
    }
  }, [user, selectedDate]);

  const handleLogout = () => {
    api.logout();
    setUser(null);
  };

  const handleLoginSuccess = (signedInUser: User) => {
    setUser(signedInUser);
    refreshStats();
  };

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen theme-bg-main text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 transition-colors duration-300">
      {/* Header */}
      <Header
        user={user}
        smsConfig={smsConfig}
        onLogout={handleLogout}
        onOpenSmsSettings={() => setCurrentTab('sms-settings')}
        currentTheme={theme}
        onThemeChange={setTheme}
      />

      {/* Main Content Layout */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Sidebar */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          smsConfig={smsConfig}
          pendingFailedCount={stats?.smsMetrics.failed || 0}
        />

        {/* Dynamic Tab Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          {currentTab === 'dashboard' && (
            <DashboardView
              stats={stats}
              loading={loadingStats}
              onRefresh={() => refreshStats(selectedDate)}
              onNavigateTab={setCurrentTab}
              onDateChange={(date) => {
                setSelectedDate(date);
                refreshStats(date);
              }}
              selectedDate={selectedDate}
            />
          )}

          {currentTab === 'attendance' && (
            <AttendanceView
              smsConfig={smsConfig}
              onRefreshStats={refreshStats}
              onNavigateTab={setCurrentTab}
            />
          )}

          {currentTab === 'students' && (
            <StudentManagementView onRefreshStats={refreshStats} />
          )}

          {currentTab === 'notifications' && (
            <NotificationsView
              smsConfig={smsConfig}
              onRefreshStats={refreshStats}
            />
          )}

          {currentTab === 'sms-settings' && (
            <SmsSettingsView
              smsConfig={smsConfig}
              onConfigUpdated={(updated) => {
                setSmsConfig(updated);
                refreshStats();
              }}
              onRefreshStats={refreshStats}
            />
          )}

          {currentTab === 'members' && <PortalMembersView currentUser={user} />}

          {currentTab === 'audit' && <AuditLogView />}

          {currentTab === 'guide' && <SetupGuideView />}
        </main>
      </div>
    </div>
  );
}
