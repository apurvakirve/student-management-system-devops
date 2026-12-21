import { useState } from 'react';
import { PageHeader } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, facultyApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import useFetch from '../../hooks/useFetch';

export default function Account() {
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const faculty = useFetch(() => (user.role === 'faculty' ? facultyApi.me() : Promise.resolve(null)), [user.role]);

  const sendPasswordReset = async () => {
    setBusy(true);
    try {
      await authApi.resetPassword({ email: user.email });
      toast.success('If the account exists, password reset instructions have been sent to its email address.');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My account" subtitle={`${user.email} - ${user.role}`} />
      <div className="row g-4">
        {user.role === 'faculty' && (
          <div className="col-lg-6">
            <div className="panel">
              <div className="panel-head"><h2>Faculty profile</h2></div>
              <div className="panel-body">
                {faculty.data && (
                  <>
                    <p><span className="text-muted">Faculty code</span><br /><strong>{faculty.data.faculty_code}</strong></p>
                    <p className="mb-0"><span className="text-muted">Department</span><br /><strong>{faculty.data.department || '-'}</strong></p>
                  </>
                )}
                {faculty.error && <div className="alert alert-danger mb-0">{faculty.error}</div>}
              </div>
            </div>
          </div>
        )}
        <div className="col-lg-6">
          <div className="panel">
            <div className="panel-head"><h2>Password</h2></div>
            <div className="panel-body">
              <p className="text-muted">Request a password reset link at your account email address.</p>
              <button type="button" className="btn btn-primary" onClick={sendPasswordReset} disabled={busy}>
                {busy ? 'Sending...' : 'Send password reset link'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
