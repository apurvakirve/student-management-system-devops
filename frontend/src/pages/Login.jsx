import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../services/api';
import { validateEmail } from '../utils/validation';
import { CoursesIcon, GradCapIcon, ShieldIcon, StudentsIcon } from '../components/Icons';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [emailError, setEmailError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const eErr = validateEmail(form.email, { required: true, label: 'Email' });
    setEmailError(eErr);
    if (eErr) return;
    setBusy(true);
    try {
      const u = await login(form.email.trim(), form.password);
      navigate(`/${u.role}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <section className="login-art">
        <div className="login-brand">
          <span className="login-brand-mark"><GradCapIcon size={22} /></span>
          <span className="brand-font text-white">Student Management System</span>
        </div>
        <div className="my-4">
          <h1 className="brand-font mb-3">One register for every student.</h1>
          <p className="login-subtitle mb-0">
            Streamlined registrations, attendance tracking, marks entry, and semester analytics in one modern college portal.
          </p>
          <div className="role-cards">
            <div className="role-card">
              <div className="role-card-icon blue"><ShieldIcon size={19} /></div>
              <div>
                <strong>Admin Portal</strong>
                <span>Registrations, courses, enrolments &amp; department reports</span>
              </div>
            </div>
            <div className="role-card">
              <div className="role-card-icon indigo"><CoursesIcon size={19} /></div>
              <div>
                <strong>Faculty Portal</strong>
                <span>Class lists, attendance registers &amp; marks entry</span>
              </div>
            </div>
            <div className="role-card">
              <div className="role-card-icon emerald"><StudentsIcon size={19} /></div>
              <div>
                <strong>Student Portal</strong>
                <span>Personal profile, enrolled courses, results &amp; attendance</span>
              </div>
            </div>
          </div>
        </div>
        <div className="small text-secondary" style={{ color: '#64748b' }}>Academic Operations Suite</div>
      </section>

      <section className="login-form">
        <div className="login-card">
          <form onSubmit={submit} noValidate>
            <h2 className="brand-font fw-bold mb-1" style={{ fontSize: '1.55rem' }}>Welcome back</h2>
            <p className="text-muted mb-4 small">Sign in with the email and password issued by your college.</p>
            {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
            <div className="mb-3">
              <label htmlFor="email" className="form-label">Email address</label>
              <input
                id="email"
                type="email"
                placeholder="name@college.edu"
                className={`form-control ${emailError ? 'is-invalid' : ''}`}
                autoComplete="username"
                required
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  if (emailError) setEmailError('');
                }}
                onBlur={() => {
                  if (form.email) setEmailError(validateEmail(form.email, { required: true, label: 'Email' }));
                }}
              />
              {emailError && <div className="invalid-feedback d-block">{emailError}</div>}
            </div>
            <div className="mb-4">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                className="form-control"
                autoComplete="current-password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary w-100 py-2" disabled={busy || !form.email || !form.password}>
              {busy ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
