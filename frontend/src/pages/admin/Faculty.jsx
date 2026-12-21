import { useState } from 'react';
import { ActiveBadge, Field, Modal, PageHeader, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { authApi, facultyApi, facultyCoursesApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { DEPARTMENTS } from '../../utils/constants';

const blank = () => ({ email: '', full_name: '', faculty_code: '', department: DEPARTMENTS[0], password: '' });

export default function AdminFaculty() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => facultyApi.list(), []);
  const assignments = useFetch(() => facultyCoursesApi.list(), []);
  const faculty = (data?.data || []).filter((person) =>
    [person.full_name, person.faculty_code, person.email, person.department]
      .some((value) => value?.toLowerCase().includes(q.toLowerCase()))
  );
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(blank());
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const validForm = () =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    form.full_name.trim() &&
    form.faculty_code.trim() &&
    form.department.trim() &&
    form.password.trim().length >= 8;

  const submit = async (event) => {
    event.preventDefault();
    if (!validForm()) {
      toast.error('Enter a valid email, full name, faculty code, department, and a password of at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const facultyRecord = await facultyApi.create({
        email: form.email.trim(),
        full_name: form.full_name.trim(),
        faculty_code: form.faculty_code.trim(),
        department: form.department,
        password: form.password.trim(),
      });
      setCreated(facultyRecord);
      setForm(blank());
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (person) => {
    const active = !person.is_active;
    if (!active && !window.confirm(`Deactivate ${person.full_name || person.email}?`)) return;
    try {
      await authApi.updateAccountStatus(person.id, active);
      toast.success(active ? 'Faculty account activated' : 'Faculty account deactivated');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Faculty" subtitle="Faculty profiles and account status">
        <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); setForm(blank()); setModal(true); }}>Add faculty record</button>
      </PageHeader>
      <div className="panel">
        <div className="panel-head">
          <input className="form-control" style={{ maxWidth: 320 }} placeholder="Search name, code or email" aria-label="Search faculty" value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <StateBlock loading={loading || assignments.loading} error={error || assignments.error} empty={!faculty.length} emptyText="No faculty found." onRetry={() => { reload(); assignments.reload(); }}>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Code</th><th>Name</th><th>Department</th><th>Assigned courses</th><th>Status</th><th /></tr></thead>
            <tbody>{faculty.map((person) => (
              <tr key={person.id}>
                <td><span className="pill pill-prn">{person.faculty_code}</span></td>
                <td><span className="fw-semibold text-dark">{person.full_name || '-'}</span><div className="small text-muted">{person.email}</div></td>
                <td><span className="pill pill-dept">{person.department || '-'}</span></td>
                <td>{(assignments.data?.data || []).filter((assignment) => assignment.faculty_id === person.id).length}</td>
                <td><ActiveBadge active={person.is_active} /></td>
                <td className="text-end"><button type="button" className={`btn btn-sm btn-outline-${person.is_active ? 'danger' : 'success'}`} onClick={() => toggle(person)}>{person.is_active ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}</tbody>
          </table></div>
        </StateBlock>
      </div>

      {modal && (
        <Modal title={created ? 'Faculty record created' : 'Add faculty record'} onClose={() => setModal(false)}
          footer={created ? <button type="button" className="btn btn-primary" onClick={() => setModal(false)}>Done</button> : <><button type="button" className="btn btn-light" onClick={() => setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" form="faculty-form" disabled={busy}>{busy ? 'Saving...' : 'Save faculty record'}</button></>}>
          {created ? (
            <div className="alert alert-success mb-0">
              <p className="mb-1"><strong>{created.profiles?.full_name}</strong> has faculty code <strong>{created.faculty_code}</strong>.</p>
              <p className="mb-0">Share the login password you entered with the faculty member. They can change it anytime from their Account page.</p>
            </div>
          ) : (
            <form id="faculty-form" onSubmit={submit}>
              <Field label="Full name"><input className="form-control" required value={form.full_name} onChange={set('full_name')} /></Field>
              <Field label="Email"><input type="email" className="form-control" required value={form.email} onChange={set('email')} /></Field>
              <Field label="Login password"><input type="password" className="form-control" minLength={8} placeholder="Minimum 8 characters" required value={form.password} onChange={set('password')} /></Field>
              <Field label="Faculty code">
                <input className="form-control" required value={form.faculty_code} onChange={set('faculty_code')} />
              </Field>
              <Field label="Department">
                <select className="form-select" value={form.department} onChange={set('department')}>
                  {DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}
                </select>
              </Field>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
