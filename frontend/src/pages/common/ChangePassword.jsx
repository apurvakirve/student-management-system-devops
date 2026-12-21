import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { hydrateUser, useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/resources';
import { errorMessage } from '../../services/api';

export default function ChangePassword() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ new_password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return <Navigate to="/login" replace />;
  if (!user.must_change_password) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.new_password.length < 8) return setError('Use at least 8 characters for your new password.');
    if (form.new_password !== form.confirm) return setError('The passwords do not match.');
    setBusy(true);
    try {
      await authApi.changePassword({ new_password: form.new_password });
      setUser(await hydrateUser({ ...user, must_change_password: false }));
      navigate(`/${user.role}`, { replace: true });
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
    return null;
  };

  return (
    <div className="login-wrap">
      <section className="login-form">
        <div className="login-card">
          <form onSubmit={submit}>
            <h1 className="brand-font fw-bold mb-1" style={{ fontSize: '1.55rem' }}>Set a new password</h1>
            <p className="text-muted mb-4 small">Change the initial password before continuing to the portal.</p>
            {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
            <div className="mb-3">
              <label htmlFor="new-password" className="form-label">New password</label>
              <input
                id="new-password"
                type="password"
                className="form-control"
                autoComplete="new-password"
                minLength={8}
                required
                value={form.new_password}
                onChange={(event) => setForm({ ...form, new_password: event.target.value })}
              />
            </div>
            <div className="mb-4">
              <label htmlFor="confirm-password" className="form-label">Confirm new password</label>
              <input
                id="confirm-password"
                type="password"
                className="form-control"
                autoComplete="new-password"
                required
                value={form.confirm}
                onChange={(event) => setForm({ ...form, confirm: event.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary w-100" disabled={busy}>
              {busy ? 'Updating...' : 'Change password'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
