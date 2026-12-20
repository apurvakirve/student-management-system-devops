import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';
import {
  AccountIcon,
  AnnouncementsIcon,
  AttendanceIcon,
  CoursesIcon,
  DashboardIcon,
  EnrolmentsIcon,
  FacultyIcon,
  GradCapIcon,
  LogoutIcon,
  MarksIcon,
  MenuIcon,
  RecordsIcon,
  ReportsIcon,
  ResultsIcon,
  StudentsIcon,
} from './Icons';

const NAV = {
  admin: [
    ['/admin', 'Dashboard', DashboardIcon, true],
    ['/admin/students', 'Students', StudentsIcon],
    ['/admin/faculty', 'Faculty', FacultyIcon],
    ['/admin/courses', 'Courses', CoursesIcon],
    ['/admin/enrolments', 'Enrolments', EnrolmentsIcon],
    ['/admin/marks', 'Marks entry', MarksIcon],
    ['/admin/records', 'Academic records', RecordsIcon],
    ['/admin/reports', 'Reports', ReportsIcon],
    ['/admin/announcements', 'Announcements', AnnouncementsIcon],
    ['/admin/account', 'My account', AccountIcon],
  ],
  faculty: [
    ['/faculty', 'Dashboard', DashboardIcon, true],
    ['/faculty/courses', 'My courses', CoursesIcon],
    ['/faculty/marks', 'Marks entry', MarksIcon],
    ['/faculty/attendance', 'Attendance', AttendanceIcon],
    ['/faculty/reports', 'Course reports', ReportsIcon],
    ['/faculty/announcements', 'Announcements', AnnouncementsIcon],
    ['/faculty/account', 'My account', AccountIcon],
  ],
  student: [
    ['/student', 'Dashboard', DashboardIcon, true],
    ['/student/profile', 'My profile', AccountIcon],
    ['/student/courses', 'Courses', CoursesIcon],
    ['/student/results', 'Results', ResultsIcon],
    ['/student/attendance', 'Attendance', AttendanceIcon],
    ['/student/announcements', 'Announcements', AnnouncementsIcon],
    ['/student/account', 'My account', AccountIcon],
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const signOut = async () => { await logout(); navigate('/login'); };
  const roleLabel = user.role === 'admin' ? 'Administration' : user.role === 'faculty' ? 'Faculty portal' : 'Student portal';

  return (
    <div className="shell">
      <div className="mobile-bar">
        <div className="d-flex align-items-center gap-2">
          <span className="brand-mark" style={{ width: 32, height: 32, borderRadius: 8 }}><GradCapIcon size={17} /></span>
          <span className="brand-font text-white fw-bold">CampusSMS</span>
        </div>
        <button type="button" className="btn btn-sm btn-outline-light d-inline-flex align-items-center gap-1" onClick={() => setOpen(!open)} aria-expanded={open}>
          <MenuIcon size={16} /> Menu
        </button>
      </div>

      <div className={`sidebar-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><GradCapIcon size={20} /></div>
          <div className="brand-text">
            Student Management
            <small>{roleLabel}</small>
          </div>
        </div>
        <nav className="nav flex-column" onClick={() => setOpen(false)}>
          {NAV[user.role].map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className="nav-link">
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="who">
          <div className="who-row">
            <span className="who-avatar" aria-hidden="true">{initials(user.full_name || user.email)}</span>
            <div className="who-meta">
              <strong>{user.full_name || user.email}</strong>
              <span>{user.prn || user.faculty_code || user.email}</span>
            </div>
          </div>
          <button type="button" className="btn signout-btn" onClick={signOut}>
            <LogoutIcon size={15} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="content"><Outlet /></div>
      </main>
    </div>
  );
}
