import { useEffect, useState } from 'react';
import { PageHeader, Field } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, facultyApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import {
  blockInvalidNameKey,
  blockInvalidPhoneKey,
  handleSanitizedPaste,
  hasErrors,
  sanitizeName,
  sanitizePhone,
  validateName,
  validatePhone,
} from '../../utils/validation';

export default function Account() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState({ full_name: user.full_name || '', phone: '' });
  const [profileErrors, setProfileErrors] = useState({});

  useEffect(() => {
    if (user.role === 'faculty') facultyApi.me().then((f) => setProfile({ full_name: f.full_name, phone: f.phone || '' })).catch(() => {});
  }, [user.role]);

  const setProfileSanitized = (k, sanitizer) => (val) => {
    setProfile((prev) => ({ ...prev, [k]: sanitizer(val) }));
    if (profileErrors[k]) setProfileErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.new_password !== pw.confirm) return toast.error('The new passwords do not match');
    setBusy(true);
    try {
      await authApi.changePassword({ current_password: pw.current_password, new_password: pw.new_password });
      toast.success('Password updated');
      setPw({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
    return null;
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const errs = {
      full_name: validateName(profile.full_name, { required: true, label: 'Full name' }),
      phone: validatePhone(profile.phone, { required: false, label: 'Phone number' }),
    };
    setProfileErrors(errs);
    if (hasErrors(errs)) return;
    try {
      const row = await facultyApi.updateMe({ ...profile, full_name: profile.full_name.trim() });
      setUser({ ...user, full_name: row.full_name });
      toast.success('Profile saved');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="My account" subtitle={`${user.email} - ${user.role}`} />
      <div className="row g-4">
        {user.role === 'faculty' && (
          <div className="col-lg-6">
            <form className="panel" onSubmit={saveProfile} noValidate>
              <div className="panel-head"><h2>Faculty profile</h2></div>
              <div className="panel-body">
                <Field label="Faculty code"><input className="form-control" value={user.faculty_code || ''} disabled /></Field>
                <Field label="Full name" error={profileErrors.full_name}>
                  <input
                    className={`form-control ${profileErrors.full_name ? 'is-invalid' : ''}`}
                    value={profile.full_name}
                    onKeyDown={blockInvalidNameKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setProfileSanitized('full_name', sanitizeName))}
                    onChange={(e) => setProfileSanitized('full_name', sanitizeName)(e.target.value)}
                    onBlur={() => setProfileErrors((p) => ({ ...p, full_name: validateName(profile.full_name, { required: true, label: 'Full name' }) }))}
                  />
                </Field>
                <Field label="Phone" error={profileErrors.phone}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit number"
                    className={`form-control ${profileErrors.phone ? 'is-invalid' : ''}`}
                    value={profile.phone}
                    onKeyDown={blockInvalidPhoneKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizePhone, setProfileSanitized('phone', sanitizePhone))}
                    onChange={(e) => setProfileSanitized('phone', sanitizePhone)(e.target.value)}
                    onBlur={() => setProfileErrors((p) => ({ ...p, phone: validatePhone(profile.phone, { required: false, label: 'Phone number' }) }))}
                  />
                </Field>
                <button type="submit" className="btn btn-primary">Save profile</button>
              </div>
            </form>
          </div>
        )}
        <div className="col-lg-6">
          <form className="panel" onSubmit={changePassword}>
            <div className="panel-head"><h2>Change password</h2></div>
            <div className="panel-body">
              <Field label="Current password"><input type="password" className="form-control" autoComplete="current-password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} required /></Field>
              <Field label="New password" hint="At least 8 characters with a letter and a number."><input type="password" className="form-control" autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} required minLength={8} /></Field>
              <Field label="Confirm new password"><input type="password" className="form-control" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required /></Field>
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Updating...' : 'Update password'}</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
