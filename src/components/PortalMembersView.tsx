import React, { useState, useEffect } from 'react';
import {
  UserPlus,
  UserCog,
  ShieldCheck,
  Search,
  Edit2,
  KeyRound,
  Trash2,
  Power,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Mail,
  Building2,
  Phone,
  Lock,
  Copy,
  Check,
  AlertCircle,
  X,
  Sparkles,
} from 'lucide-react';
import { PortalMember, PortalRole, User } from '../types';
import { api } from '../services/apiClient';

interface PortalMembersViewProps {
  currentUser: User;
}

const PORTAL_ROLES: PortalRole[] = [
  'Dean / Administrator',
  'HOD / Attendance Officer',
  'Staff Coordinator',
];

const COLLEGE_DEPARTMENTS = [
  'General / All Branches',
  'College Administration',
  'Academic Affairs',
  'B-Tech CSE',
  'B-Tech CSM',
  'B-Tech CSIT',
  'B-Tech CSD',
  'B-Tech Biotech',
  'B-Tech Pharma',
  'B-Tech ECE',
  'B-Tech EEE',
  'Diploma CSE',
  'Diploma EEE',
  'Diploma ECE',
  'M-Tech CSE',
  'M-Tech EPS',
  'M-Tech DSCE',
  'MBA',
];

function generateStrongPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*';
  const pick = (pool: string) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(upper),
    pick(digits),
  ];
  return chars.sort(() => Math.random() - 0.5).join('');
}

export const PortalMembersView: React.FC<PortalMembersViewProps> = ({ currentUser }) => {
  const isAdmin = currentUser.role === 'Dean / Administrator';

  const [members, setMembers] = useState<PortalMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Add / Edit Member Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<PortalMember | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<PortalRole>('Staff Coordinator');
  const [formDepartment, setFormDepartment] = useState('B-Tech CSE');
  const [formPhone, setFormPhone] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formActive, setFormActive] = useState(true);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Newly created credential summary banner (in-memory only for one-time handoff)
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    email: string;
    password: string;
    role: string;
  } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<PortalMember | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await api.getMembers({
        role: roleFilter !== 'All' ? roleFilter : undefined,
        search: search.trim() || undefined,
      });
      setMembers(res.members);
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to load portal members.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [roleFilter, search]);

  const openAddModal = () => {
    setEditingMember(null);
    setFormName('');
    setFormEmail('');
    setFormRole('Staff Coordinator');
    setFormDepartment('B-Tech CSE');
    setFormPhone('');
    setFormPassword('');
    setShowPassword(false);
    setFormActive(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (member: PortalMember) => {
    setEditingMember(member);
    setFormName(member.name);
    setFormEmail(member.email);
    setFormRole(member.role);
    setFormDepartment(member.department || 'General / All Branches');
    setFormPhone(member.phone || '');
    setFormPassword('');
    setShowPassword(false);
    setFormActive(member.active);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmitMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);

    try {
      if (editingMember) {
        const res = await api.updateMember(editingMember.id, {
          name: formName,
          email: formEmail,
          role: formRole,
          department: formDepartment,
          phone: formPhone,
          active: formActive,
        });
        setFeedback({ text: res.message, type: 'success' });
      } else {
        const res = await api.createMember({
          name: formName,
          email: formEmail,
          password: formPassword,
          role: formRole,
          department: formDepartment,
          phone: formPhone || undefined,
          active: formActive,
        });
        setFeedback({ text: res.message, type: 'success' });
        setCreatedCredentials({
          name: res.member.name,
          email: res.member.email,
          password: formPassword,
          role: res.member.role,
        });
        setCopiedCreds(false);
      }
      setIsModalOpen(false);
      fetchMembers();
    } catch (err: any) {
      setFormError(err.message || 'Failed to save member.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleToggleActive = async (member: PortalMember) => {
    setFeedback(null);
    try {
      const res = await api.toggleMemberActive(member.id);
      setFeedback({
        text: `${res.member.name}'s sign-in access is now ${res.member.active ? 'ACTIVE' : 'SUSPENDED'}.`,
        type: 'success',
      });
      fetchMembers();
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to update status.', type: 'error' });
    }
  };

  const handleDeleteMember = async (member: PortalMember) => {
    setFeedback(null);
    try {
      const res = await api.deleteMember(member.id);
      setFeedback({ text: res.message, type: 'success' });
      fetchMembers();
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to delete member.', type: 'error' });
    }
  };

  const openResetModal = (member: PortalMember) => {
    setResetTarget(member);
    setNewPassword('');
    setShowResetPassword(false);
    setResetError(null);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setResetSubmitting(true);
    try {
      const res = await api.resetMemberPassword(resetTarget.id, newPassword);
      setFeedback({ text: res.message, type: 'success' });
      setCreatedCredentials({
        name: resetTarget.name,
        email: resetTarget.email,
        password: newPassword,
        role: resetTarget.role,
      });
      setCopiedCreds(false);
      setResetTarget(null);
    } catch (err: any) {
      setResetError(err.message || 'Failed to reset password.');
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdCredentials) return;
    const text = `MTCET Portal Sign-In Details\nName: ${createdCredentials.name}\nRole: ${createdCredentials.role}\nEmail: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`;
    navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  const totalMembers = members.length;
  const activeMembers = members.filter((m) => m.active).length;
  const adminCount = members.filter((m) => m.role === 'Dean / Administrator').length;
  const staffCount = members.filter((m) => m.role !== 'Dean / Administrator').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900 border theme-border p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <UserCog className="w-5 h-5 theme-accent-text" />
            <span>MTCET Portal Members & Sign-In Access</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Add faculty, HODs, and attendance coordinators who are authorized to sign in to the MTCET Portal
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <button
              onClick={openAddModal}
              className="flex items-center gap-2 theme-btn-primary px-4 py-2 rounded-xl text-xs font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Portal Member</span>
            </button>
          )}
          <button
            onClick={fetchMembers}
            title="Refresh Members"
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Role Access Notice for Non-Admins */}
      {!isAdmin && (
        <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-700/50 text-amber-200 text-xs flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            You are signed in as <span className="font-bold">{currentUser.role}</span> (view-only mode). Only{' '}
            <span className="font-bold">Dean / Administrator</span> accounts can add, modify, or revoke portal sign-in members.
          </span>
        </div>
      )}

      {/* Action Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
              : 'bg-rose-950/60 border-rose-700 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="hover:underline font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* One-time Shareable Login Handoff Card after creating/resetting a member */}
      {createdCredentials && (
        <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-4 space-y-3 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                Member Sign-In Credentials Ready ({createdCredentials.name})
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCredentials}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg theme-btn-primary text-xs font-bold cursor-pointer"
              >
                {copiedCreds ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCreds ? 'Copied!' : 'Copy Sign-In Info'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCreatedCredentials(null)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Sign-In Email</span>
              <span className="text-emerald-300">{createdCredentials.email}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Assigned Password</span>
              <span className="text-white">{createdCredentials.password}</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase">Portal Role</span>
              <span className="text-slate-300">{createdCredentials.role}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Share these credentials securely with the staff member so they can sign in on the MTCET Portal login screen. Passwords are stored encrypted on the server and will not be shown again once dismissed.
          </p>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border theme-border p-4 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Members</span>
          <div className="text-2xl font-bold text-white mt-1">{totalMembers}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Authorized portal accounts</p>
        </div>

        <div className="bg-slate-900 border theme-border p-4 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Sign-Ins</span>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{activeMembers}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Enabled for portal access</p>
        </div>

        <div className="bg-slate-900 border theme-border p-4 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Administrators</span>
          <div className="text-2xl font-bold theme-accent-text mt-1">{adminCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Dean / Principal access</p>
        </div>

        <div className="bg-slate-900 border theme-border p-4 rounded-2xl">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">HODs & Coordinators</span>
          <div className="text-2xl font-bold text-blue-400 mt-1">{staffCount}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Department attendance staff</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-slate-900 border theme-border p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...PORTAL_ROLES].map((r) => {
            const active = roleFilter === r;
            return (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'theme-btn-primary shadow-md'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {r === 'All' ? 'All Roles' : r}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member name, email, branch..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 pl-10 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-slate-900 border theme-border rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-slate-700 border-t-emerald-500 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400 mt-2">Loading portal members...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm font-semibold text-slate-300">No portal members match your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/70 border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-semibold">Member Name & Email</th>
                  <th className="py-3 px-4 font-semibold">Portal Role</th>
                  <th className="py-3 px-4 font-semibold">Department / Branch</th>
                  <th className="py-3 px-4 font-semibold">Sign-In Status</th>
                  <th className="py-3 px-4 font-semibold">Last Sign-In</th>
                  {isAdmin && <th className="py-3 px-4 font-semibold text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {members.map((member) => {
                  const isSelf = member.id === currentUser.id;
                  return (
                    <tr key={member.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span>{member.name}</span>
                          {isSelf && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-600/40 text-emerald-300 font-mono">
                              You
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono theme-accent-text mt-0.5">{member.email}</div>
                        {member.phone && (
                          <div className="text-[10px] text-slate-500 font-mono">{member.phone}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            member.role === 'Dean / Administrator'
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/50'
                              : member.role === 'HOD / Attendance Officer'
                              ? 'bg-blue-950/60 text-blue-300 border-blue-600/50'
                              : 'bg-slate-800 text-slate-200 border-slate-700'
                          }`}
                        >
                          {member.role}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        {member.department || 'General / All Branches'}
                      </td>

                      <td className="py-3 px-4">
                        {member.active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/60 text-emerald-300 border border-emerald-700/60">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-950/60 text-rose-300 border border-rose-700/60">
                            <XCircle className="w-3 h-3 text-rose-400" />
                            Suspended
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                        {member.lastLoginAt
                          ? new Date(member.lastLoginAt).toLocaleString()
                          : 'Never signed in'}
                      </td>

                      {isAdmin && (
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(member)}
                              title="Edit Member"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openResetModal(member)}
                              title="Reset Sign-In Password"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700 transition cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleToggleActive(member)}
                              title={isSelf ? 'Cannot suspend your own active session' : member.active ? 'Suspend Access' : 'Activate Access'}
                              className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                member.active
                                  ? 'bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border-slate-700'
                                  : 'bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border-emerald-700'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDeleteMember(member)}
                              title={isSelf ? 'Cannot delete your own active account' : 'Remove Member'}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 border border-slate-700 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Member Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border theme-border max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center border theme-border">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingMember ? 'Edit Portal Member' : 'Add New Portal Member'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {editingMember
                      ? 'Update role, assigned department, or sign-in status'
                      : 'Create a staff login account for the MTCET Portal'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitMember} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Full Name & Title *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Prof. M. Srinivas"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Staff Sign-In Email *</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    placeholder="e.g. srinivas.ece@mtcet.ac.in"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Portal Role *</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as PortalRole)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {PORTAL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Assigned Department</label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={formDepartment}
                      onChange={(e) => setFormDepartment(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                    >
                      {COLLEGE_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Contact Mobile (Optional, E.164)</label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {!editingMember && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-300">Initial Sign-In Password * (min 8 chars)</label>
                    <button
                      type="button"
                      onClick={() => {
                        setFormPassword(generateStrongPassword());
                        setShowPassword(true);
                      }}
                      className="text-[11px] theme-accent-text hover:underline font-semibold cursor-pointer"
                    >
                      Generate Strong Password
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-10 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="memberActiveToggle"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 border-slate-700 focus:ring-emerald-500 cursor-pointer"
                />
                <label htmlFor="memberActiveToggle" className="text-slate-200 cursor-pointer">
                  Enable immediate sign-in access to the MTCET Portal
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="px-5 py-2 rounded-xl theme-btn-primary font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                >
                  {formSubmitting ? 'Saving...' : editingMember ? 'Save Member Changes' : 'Add Member & Enable Sign-In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border theme-border max-w-md w-full rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl theme-accent-muted theme-accent-text flex items-center justify-center border theme-border">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Reset Sign-In Password</h3>
                  <p className="text-xs text-slate-400">
                    {resetTarget.name} ({resetTarget.email})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-300">New Password * (min 8 chars)</label>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPassword(generateStrongPassword());
                      setShowResetPassword(true);
                    }}
                    className="text-[11px] theme-accent-text hover:underline font-semibold cursor-pointer"
                  >
                    Generate Strong Password
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-10 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword(!showResetPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetSubmitting}
                  className="px-4 py-2 rounded-xl theme-btn-primary font-bold shadow-lg shadow-emerald-500/20 transition cursor-pointer disabled:opacity-50"
                >
                  {resetSubmitting ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
