import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from '../features/auth/pages/LoginPage';
import DashboardLayout from '../components/layout/DashboardLayout';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import { StudentListPage, EnrollPage, StudentDetailPage, AdmissionsPage } from '../features/students';
import { StaffListPage, StaffRegisterPage, StaffDetailPage, StaffAttendancePage, LeaveManagementPage, DepartmentsPage } from '../features/staff';
import { UserManagementPage, SettingsPage, ApprovalsPage, ActivityLogPage } from '../features/admin';
import { AcademicOverviewPage, ExamResultsPage, ReportCardsPage, AssessmentsPage, AcademicAttendancePage } from '../features/academics';
import { ParentDashboardPage, ChildPerformancePage, ParentAttendancePage } from '../features/portals/parent';
import { TeacherDashboardPage, GradeEntryPage, MarkAttendancePage, TeacherTimetablePage, TeacherAssignmentsPage } from '../features/portals/teacher';
import { StudentDashboardPage, MyResultsPage, MyAttendancePage, StudentAssignmentsPage, StudentTimetablePage } from '../features/portals/student';
import { AnnouncementsPage, MessagingPage, EventsPage } from '../features/communication';
import { ToastContainer } from '../components/feedback/Toast';
import { ConfirmationModal } from '../components/feedback/ConfirmationModal';
import { isFirebaseConfigured, pullAndHydrateAll } from '../services/adapters/firebaseSync';

const DB_KEYS = [
  'advance_users',
  'advance_students',
  'advance_staff',
  'advance_staff_attendance',
  'advance_assessments',
  'advance_exam_results',
  'advance_student_attendance',
  'advance_announcements',
  'advance_messages',
  'advance_conversations',
  'advance_events',
  'advance_leave_requests',
  'advance_settings',
  'advance_activity_logs',
  'advance_departments',
  'advance_assignments',
  'advance_submissions',
];

export default function App() {
  const [isSyncing, setIsSyncing] = useState(() => isFirebaseConfigured());

  useEffect(() => {
    if (!isSyncing) return;

    let active = true;
    async function performStartupSync() {
      try {
        await pullAndHydrateAll(DB_KEYS);
      } catch (error) {
        console.error('Failed to sync with remote database on startup:', error);
      } finally {
        if (active) {
          setIsSyncing(false);
        }
      }
    }
    performStartupSync();

    return () => {
      active = false;
    };
  }, [isSyncing]);

  if (isSyncing) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-6"></div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">Synchronizing Cloud Database</h1>
        <p className="text-slate-400 max-w-sm text-center">
          Retrieving school records from your free Firebase database. This will take just a moment...
        </p>
      </div>
    );
  }

  return (
    <>
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      
      {/* Protected Routes Wrapper */}
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        
        {/* Admin Panel Module Routes */}
        <Route path="/admin" element={<Navigate to="/admin/users" replace />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/settings" element={<SettingsPage />} />
        <Route path="/admin/approvals" element={<ApprovalsPage />} />
        <Route path="/admin/activity-log" element={<ActivityLogPage />} />
        
        {/* Students Module Routes */}
        <Route path="/students" element={<StudentListPage />} />
        <Route path="/students/enroll" element={<EnrollPage />} />
        <Route path="/students/admissions" element={<AdmissionsPage />} />
        <Route path="/students/:id" element={<StudentDetailPage />} />

        {/* Staff Module Routes */}
        <Route path="/staff" element={<StaffListPage />} />
        <Route path="/staff/register" element={<StaffRegisterPage />} />
        <Route path="/staff/attendance" element={<StaffAttendancePage />} />
        <Route path="/staff/leave" element={<LeaveManagementPage />} />
        <Route path="/staff/departments" element={<DepartmentsPage />} />
        <Route path="/staff/:id" element={<StaffDetailPage />} />

        {/* Academics Module Routes */}
        <Route path="/academics" element={<AcademicOverviewPage />} />
        <Route path="/academics/results" element={<ExamResultsPage />} />
        <Route path="/academics/report-cards" element={<ReportCardsPage />} />
        <Route path="/academics/assessments" element={<AssessmentsPage />} />
        <Route path="/academics/attendance" element={<AcademicAttendancePage />} />

        {/* Reports Module Routes */}
        <Route path="/reports" element={<Navigate to="/reports/academic" replace />} />
        <Route path="/reports/academic" element={<AcademicOverviewPage />} />
        <Route path="/reports/audit" element={<ActivityLogPage />} />

        {/* Parent Portal Routes */}
        <Route path="/parent" element={<ParentDashboardPage />} />
        <Route path="/parent/performance" element={<ChildPerformancePage />} />
        <Route path="/parent/attendance" element={<ParentAttendancePage />} />
        <Route path="/parent/messages" element={<MessagingPage />} />
        <Route path="/parent/announcements" element={<AnnouncementsPage />} />

        {/* Teacher Portal Routes */}
        <Route path="/teacher" element={<TeacherDashboardPage />} />
        <Route path="/teacher/grades" element={<GradeEntryPage />} />
        <Route path="/teacher/attendance" element={<MarkAttendancePage />} />
        <Route path="/teacher/timetable" element={<TeacherTimetablePage />} />
        <Route path="/teacher/assignments" element={<TeacherAssignmentsPage />} />
        <Route path="/teacher/messages" element={<MessagingPage />} />

        {/* Student Portal Routes */}
        <Route path="/student" element={<StudentDashboardPage />} />
        <Route path="/student/results" element={<MyResultsPage />} />
        <Route path="/student/attendance" element={<MyAttendancePage />} />
        <Route path="/student/assignments" element={<StudentAssignmentsPage />} />
        <Route path="/student/timetable" element={<StudentTimetablePage />} />
        <Route path="/student/announcements" element={<AnnouncementsPage />} />

        {/* Communication Module Routes */}
        <Route path="/communication" element={<Navigate to="/communication/announcements" replace />} />
        <Route path="/communication/announcements" element={<AnnouncementsPage />} />
        <Route path="/communication/messages" element={<MessagingPage />} />
        <Route path="/communication/events" element={<EventsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    <ToastContainer />
    <ConfirmationModal />
    </>
  );
}
