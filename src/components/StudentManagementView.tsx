import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Edit2,
  UserX,
  UserCheck,
  Search,
  Filter,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Phone,
  ShieldCheck,
  X,
  RefreshCw,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { Student } from '../types';
import { api } from '../services/apiClient';

interface StudentManagementViewProps {
  onRefreshStats: () => void;
}

// Exactly matches the user specification and college intake
export const MTCET_ALL_COURSES = [
  // B-Tech Courses (4 Years)
  { code: 'B-Tech CSE', label: 'B-Tech CSE (60/yr • Total 240)', program: 'B-Tech', intake: 60, total: 240 },
  { code: 'B-Tech CSM', label: 'B-Tech CSM AI & ML (52/yr • Total 208)', program: 'B-Tech', intake: 52, total: 208 },
  { code: 'B-Tech CSIT', label: 'B-Tech CSIT (24/yr • Total 96)', program: 'B-Tech', intake: 24, total: 96 },
  { code: 'B-Tech CSD', label: 'B-Tech CSD Data Science (40/yr • Total 160)', program: 'B-Tech', intake: 40, total: 160 },
  { code: 'B-Tech Biotech', label: 'B-Tech Biotech (50/yr • Total 200)', program: 'B-Tech', intake: 50, total: 200 },
  { code: 'B-Tech Pharma', label: 'B-Tech Pharma (38/yr • Total 152)', program: 'B-Tech', intake: 38, total: 152 },
  { code: 'B-Tech ECE', label: 'B-Tech ECE (40/yr • Total 160)', program: 'B-Tech', intake: 40, total: 160 },
  { code: 'B-Tech EEE', label: 'B-Tech EEE (30/yr • Total 120)', program: 'B-Tech', intake: 30, total: 120 },

  // Diploma Courses (3 Years)
  { code: 'Diploma CSE', label: 'Diploma CSE (55/yr • Total 165)', program: 'Diploma', intake: 55, total: 165 },
  { code: 'Diploma EEE', label: 'Diploma EEE (40/yr • Total 120)', program: 'Diploma', intake: 40, total: 120 },
  { code: 'Diploma ECE', label: 'Diploma ECE (45/yr • Total 135)', program: 'Diploma', intake: 45, total: 135 },

  // M-Tech Courses (2 Years)
  { code: 'M-Tech CSE', label: 'M-Tech CSE (58/yr • Total 116)', program: 'M-Tech', intake: 58, total: 116 },
  { code: 'M-Tech EPS', label: 'M-Tech EPS (54/yr • Total 108)', program: 'M-Tech', intake: 54, total: 108 },
  { code: 'M-Tech DSCE', label: 'M-Tech DSCE (48/yr • Total 96)', program: 'M-Tech', intake: 48, total: 96 },

  // MBA Courses (2 Years, 150 across 2 years)
  { code: 'MBA', label: 'MBA (75/yr • Total 150)', program: 'MBA', intake: 75, total: 150 },
];

const PROGRAMS = ['All', 'B-Tech', 'Diploma', 'M-Tech', 'MBA'];
const CLASS_YEARS = ['All', '1st Year', '2nd Year', '3rd Year', '4th Year'];
const SECTIONS = ['All', 'A'];

export const StudentManagementView: React.FC<StudentManagementViewProps> = ({ onRefreshStats }) => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [revealedPhones, setRevealedPhones] = useState<Record<string, boolean>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    rollNumber: '',
    fullName: '',
    program: 'B-Tech' as 'B-Tech' | 'M-Tech' | 'Diploma' | 'MBA',
    department: 'B-Tech CSE',
    classYear: '3rd Year',
    section: 'A',
    parentName: '',
    parentPhone: '+91',
    parentConsent: true,
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Load students
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await api.getStudents({
        program: programFilter !== 'All' ? programFilter : undefined,
        department: departmentFilter !== 'All' ? departmentFilter : undefined,
        classYear: classFilter !== 'All' ? classFilter : undefined,
        section: sectionFilter !== 'All' ? sectionFilter : undefined,
        search: search.trim() || undefined,
        page,
        limit: pageSize,
      });
      setStudents(res.students);
      setTotalStudents(res.total ?? res.students.length);
      setTotalPages(res.totalPages ?? Math.ceil((res.total ?? res.students.length) / pageSize));
    } catch (err: any) {
      setBannerMessage({ text: err.message || 'Failed to fetch students.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [programFilter, departmentFilter, classFilter, sectionFilter, search, page, pageSize]);

  // Reset to page 1 on filter changes
  useEffect(() => {
    setPage(1);
  }, [programFilter, departmentFilter, classFilter, sectionFilter, search]);

  const toggleRevealPhone = (studentId: string) => {
    setRevealedPhones((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const maskPhone = (phone: string, isRevealed: boolean) => {
    if (isRevealed || !phone) return phone;
    const prefix = phone.slice(0, 6);
    const suffix = phone.slice(-3);
    return `${prefix}••••${suffix}`;
  };

  // Open modal for add
  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormData({
      rollNumber: '',
      fullName: '',
      program: 'B-Tech',
      department: 'B-Tech CSE',
      classYear: '1st Year',
      section: 'A',
      parentName: '',
      parentPhone: '+91',
      parentConsent: true,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      rollNumber: student.rollNumber,
      fullName: student.fullName,
      program: student.program || (student.department.startsWith('M-Tech') ? 'M-Tech' : student.department.startsWith('Diploma') ? 'Diploma' : student.department.startsWith('MBA') ? 'MBA' : 'B-Tech'),
      department: student.department,
      classYear: student.classYear,
      section: student.section,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      parentConsent: student.parentConsent,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  // Toggle active/inactive
  const handleToggleActive = async (student: Student) => {
    try {
      const res = await api.toggleStudentActive(student.id);
      setBannerMessage({
        text: `Student ${res.student.fullName} has been ${res.student.active ? 'reactivated' : 'deactivated'}.`,
        type: 'success',
      });
      fetchStudents();
      onRefreshStats();
    } catch (err: any) {
      setBannerMessage({ text: err.message || 'Failed to update student status.', type: 'error' });
    }
  };

  // Form submit
  const handleSubmitStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSubmitting(true);

    try {
      if (editingStudent) {
        await api.updateStudent(editingStudent.id, {
          rollNumber: formData.rollNumber,
          fullName: formData.fullName,
          program: formData.program,
          department: formData.department,
          classYear: formData.classYear,
          section: formData.section,
          parentName: formData.parentName,
          parentPhone: formData.parentPhone,
          parentConsent: formData.parentConsent,
        });
        setBannerMessage({
          text: `Student ${formData.fullName} (${formData.rollNumber}) updated successfully.`,
          type: 'success',
        });
      } else {
        await api.createStudent({
          rollNumber: formData.rollNumber,
          fullName: formData.fullName,
          program: formData.program,
          department: formData.department,
          classYear: formData.classYear,
          section: formData.section,
          parentName: formData.parentName,
          parentPhone: formData.parentPhone,
          parentConsent: formData.parentConsent,
          active: true,
        });
        setBannerMessage({
          text: `Added new student ${formData.fullName} (${formData.rollNumber}) to college directory.`,
          type: 'success',
        });
      }

      setIsModalOpen(false);
      fetchStudents();
      onRefreshStats();
    } catch (err: any) {
      setFormError(err.message || 'Error saving student record.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* College Overview & Intake Capacity Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900 border theme-border p-3.5 rounded-2xl">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Overall College</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-white">2,226</span>
            <span className="text-[10px] text-amber-400 font-semibold">15 Branches</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Mother Theressa College</p>
        </div>

        <div className="bg-slate-900 border theme-border p-3.5 rounded-2xl">
          <p className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider">B-Tech Intake</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-white">1,336</span>
            <span className="text-[10px] text-slate-400">8 Branches • 4 Yrs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">CSE, CSM, CSIT, CSD...</p>
        </div>

        <div className="bg-slate-900 border theme-border p-3.5 rounded-2xl">
          <p className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">Diploma Intake</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-white">420</span>
            <span className="text-[10px] text-slate-400">3 Branches • 3 Yrs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">CSE (165), EEE, ECE</p>
        </div>

        <div className="bg-slate-900 border theme-border p-3.5 rounded-2xl">
          <p className="text-[11px] font-semibold text-purple-400 uppercase tracking-wider">M-Tech Intake</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-white">320</span>
            <span className="text-[10px] text-slate-400">3 Branches • 2 Yrs</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">CSE (116), EPS, DSCE</p>
        </div>

        <div className="bg-slate-900 border theme-border p-3.5 rounded-2xl col-span-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider">MBA Intake</p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-bold text-white">150</span>
            <span className="text-[10px] text-slate-400">2 Years (75/yr)</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">Master of Business Admin</p>
        </div>
      </div>

      {/* Header and Add Student CTA */}
      <div className="bg-slate-900 border theme-border p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 theme-accent-text" />
            <span>Student Information Directory</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full theme-accent-muted font-mono font-semibold">
              {totalStudents} Enrolled
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Maintain official records, phone numbers, and DLT SMS consent for all 2,226 students across Mother Theressa College
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="flex items-center gap-2 theme-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer self-start sm:self-auto hover:opacity-95"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Student</span>
        </button>
      </div>

      {/* Banner Feedback */}
      {bannerMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              : 'bg-rose-950/70 border-rose-700 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{bannerMessage.text}</span>
          </div>
          <button
            onClick={() => setBannerMessage(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Program Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {PROGRAMS.map((prog) => {
          const isSelected = programFilter === prog;
          let countLabel = '';
          if (prog === 'All') countLabel = '2,226';
          if (prog === 'B-Tech') countLabel = '1,336';
          if (prog === 'Diploma') countLabel = '420';
          if (prog === 'M-Tech') countLabel = '320';
          if (prog === 'MBA') countLabel = '150';

          return (
            <button
              key={prog}
              onClick={() => {
                setProgramFilter(prog);
                setDepartmentFilter('All');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'theme-btn-primary font-bold'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border theme-border'
              }`}
            >
              <span>{prog}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-black/25 font-bold' : 'bg-slate-800 text-slate-400'}`}>
                {countLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-slate-900 border theme-border p-4 rounded-2xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, roll, phone..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 pl-10 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
            >
              <option value="All">All Branches / Courses</option>
              {(programFilter === 'All'
                ? MTCET_ALL_COURSES
                : MTCET_ALL_COURSES.filter((c) => c.program === programFilter)
              ).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.intake}/yr)
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              {CLASS_YEARS.map((c) => (
                <option key={c} value={c}>
                  Year: {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  Section: {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              <option value={25}>Show 25 per page</option>
              <option value={50}>Show 50 per page</option>
              <option value={100}>Show 100 per page</option>
            </select>
          </div>
        </div>

        {/* Results summary and Pagination Header */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800">
          <div>
            Showing <span className="font-semibold text-white">{students.length > 0 ? (page - 1) * pageSize + 1 : 0}</span> to{' '}
            <span className="font-semibold text-white">{Math.min(page * pageSize, totalStudents)}</span> of{' '}
            <span className="font-semibold text-amber-400">{totalStudents}</span> students
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 disabled:opacity-40 transition cursor-pointer border border-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono text-[11px] text-slate-300">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 disabled:opacity-40 transition cursor-pointer border border-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-slate-900 border theme-border rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin mx-auto" />
            <p className="text-xs text-slate-400 mt-2">Loading students directory...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm font-semibold text-slate-300">No student records match the search filters.</p>
            <p className="text-xs text-slate-400 mt-1">Try clearing the search query or department filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4 font-semibold">Roll No</th>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Program & Branch</th>
                  <th className="py-3 px-4 font-semibold">Parent / Guardian</th>
                  <th className="py-3 px-4 font-semibold">Parent Mobile (E.164)</th>
                  <th className="py-3 px-4 font-semibold">DLT Consent</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {students.map((student) => {
                  const isRevealed = Boolean(revealedPhones[student.id]);

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-slate-800/40 transition ${
                        !student.active ? 'opacity-60 bg-slate-950/40' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold theme-accent-text">
                        {student.rollNumber}
                      </td>

                      <td className="py-3 px-4 font-semibold text-white">
                        {student.fullName}
                      </td>

                      <td className="py-3 px-4 text-slate-300">
                        <div className="font-medium text-slate-200">{student.department}</div>
                        <div className="text-[11px] text-slate-400">
                          {student.classYear} - Sec {student.section}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-200">
                        {student.parentName}
                      </td>

                      <td className="py-3 px-4 font-mono">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <span>{maskPhone(student.parentPhone, isRevealed)}</span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPhone(student.id)}
                            title="Toggle Mask"
                            className="text-slate-500 hover:text-slate-300 transition"
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {student.parentConsent ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-950/60 text-emerald-300 border border-emerald-700/60">
                            Opted In
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-950/60 text-amber-300 border border-amber-700/60">
                            Revoked
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {student.active ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                            Deactivated
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEditModal(student)}
                            title="Edit Student"
                            className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleToggleActive(student)}
                            title={student.active ? 'Deactivate student' : 'Reactivate student'}
                            className={`p-1.5 rounded-lg transition cursor-pointer ${
                              student.active
                                ? 'text-slate-400 hover:text-rose-400 hover:bg-rose-950/30'
                                : 'text-slate-500 hover:text-emerald-400 hover:bg-emerald-950/30'
                            }`}
                          >
                            {student.active ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Bottom Pagination Bar */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div>
            Showing Page <span className="text-white font-bold">{page}</span> of{' '}
            <span className="text-white font-bold">{totalPages}</span> ({totalStudents} total students)
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(1)}
              disabled={page <= 1 || loading}
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              First
            </button>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              Next
            </button>
            <button
              onClick={() => setPage(totalPages)}
              disabled={page >= totalPages || loading}
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
            >
              Last
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 max-w-lg w-full rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingStudent ? 'Edit Student Record' : 'Register New Student'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {editingStudent ? 'Update details and parental SMS contacts' : 'Mother Theressa College official roster'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitStudent} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value.toUpperCase() })}
                    placeholder="e.g. 24MT1A0501"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 font-medium mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Sai Teja Reddy"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Program *</label>
                  <select
                    value={formData.program}
                    onChange={(e) => {
                      const prog = e.target.value as any;
                      const defaultDept = MTCET_ALL_COURSES.find(c => c.program === prog)?.code || 'B-Tech CSE';
                      setFormData({ ...formData, program: prog, department: defaultDept });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500 font-medium"
                  >
                    <option value="B-Tech">B-Tech</option>
                    <option value="Diploma">Diploma</option>
                    <option value="M-Tech">M-Tech</option>
                    <option value="MBA">MBA</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-slate-400 font-medium mb-1">Department / Branch *</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    {MTCET_ALL_COURSES.filter(c => c.program === formData.program).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-medium mb-1">Class Year *</label>
                  <select
                    value={formData.classYear}
                    onChange={(e) => setFormData({ ...formData, classYear: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    {formData.program !== 'MBA' && formData.program !== 'M-Tech' && (
                      <option value="3rd Year">3rd Year</option>
                    )}
                    {formData.program === 'B-Tech' && (
                      <option value="4th Year">4th Year</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-medium mb-1">Section *</label>
                  <select
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-3">
                <p className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                  Parent / Guardian Alert Information
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Parent Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.parentName}
                      onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                      placeholder="e.g. Ramesh Reddy"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">Parent Mobile (E.164) *</label>
                    <input
                      type="text"
                      required
                      value={formData.parentPhone}
                      onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                      placeholder="+919876543210"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="parentConsent"
                  checked={formData.parentConsent}
                  onChange={(e) => setFormData({ ...formData, parentConsent: e.target.checked })}
                  className="w-4 h-4 rounded text-amber-500 border-slate-700 focus:ring-amber-500 cursor-pointer"
                />
                <label htmlFor="parentConsent" className="text-slate-300 text-xs cursor-pointer">
                  Parent has provided verified SMS consent (DLT Indian Telecom Compliant)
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
                  {formSubmitting ? 'Saving...' : editingStudent ? 'Save Changes' : 'Register Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
