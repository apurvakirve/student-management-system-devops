import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import ProtectedRoute from './ProtectedRoute';
import { Spinner } from '../components/ui';
import Login from '../pages/Login';
import NotFound from '../pages/common/NotFound';
import Account from '../pages/common/Account';
import Announcements from '../pages/common/Announcements';
import MarksEntry from '../pages/common/MarksEntry';
import CourseReports from '../pages/common/CourseReports';
import AdminDashboard from '../pages/admin/Dashboard';
import AdminStudents from '../pages/admin/Students';
import AdminStudentDetail from '../pages/admin/StudentDetail';
import AdminFaculty from '../pages/admin/Faculty';
import AdminCourses from '../pages/admin/Courses';
import AdminEnrolments from '../pages/admin/Enrolments';
import AdminRecords from '../pages/admin/AcademicRecords';
import FacultyDashboard from '../pages/faculty/Dashboard';
import FacultyCourses from '../pages/faculty/MyCourses';
import FacultyAttendance from '../pages/faculty/Attendance';
import StudentDashboard from '../pages/student/Dashboard';
import StudentProfile from '../pages/student/Profile';
import StudentCourses from '../pages/student/Courses';
import StudentResults from '../pages/student/Results';
import StudentAttendance from '../pages/student/Attendance';
import ChangePassword from '../pages/common/ChangePassword';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? (user.must_change_password ? '/change-password' : `/${user.role}`) : '/login'} replace />;
}

function PasswordChangeGate() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.must_change_password) return <Navigate to={`/${user.role}`} replace />;
  return <ChangePassword />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<PasswordChangeGate />} />
      <Route path="/" element={<Home />} />

      <Route path="/admin" element={<ProtectedRoute role="admin"><Layout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/:id" element={<AdminStudentDetail />} />
        <Route path="faculty" element={<AdminFaculty />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="enrolments" element={<AdminEnrolments />} />
        <Route path="marks" element={<MarksEntry />} />
        <Route path="records" element={<AdminRecords />} />
        <Route path="reports" element={<CourseReports admin />} />
        <Route path="announcements" element={<Announcements canPost />} />
        <Route path="account" element={<Account />} />
      </Route>

      <Route path="/faculty" element={<ProtectedRoute role="faculty"><Layout /></ProtectedRoute>}>
        <Route index element={<FacultyDashboard />} />
        <Route path="courses" element={<FacultyCourses />} />
        <Route path="marks" element={<MarksEntry />} />
        <Route path="attendance" element={<FacultyAttendance />} />
        <Route path="reports" element={<CourseReports />} />
        <Route path="announcements" element={<Announcements canPost />} />
        <Route path="account" element={<Account />} />
      </Route>

      <Route path="/student" element={<ProtectedRoute role="student"><Layout /></ProtectedRoute>}>
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="courses" element={<StudentCourses />} />
        <Route path="results" element={<StudentResults />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="account" element={<Account />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
