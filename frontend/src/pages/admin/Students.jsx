import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActiveBadge, Field, Modal, PageHeader, Pagination, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { studentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { studentName } from '../../utils/format';
import { DEPARTMENTS } from '../../utils/constants';
import {
  blockInvalidNameKey,
  handleSanitizedPaste,
  hasErrors,
  sanitizeName,
  validateEmail,
  validateName,
} from '../../utils/validation';

const blank = () => ({
  prn: '',
  first_name: '',
  middle_name: '',
  last_name: '',
  email: '',
  password: '',
  department: DEPARTMENTS[0],
  semester: 1,
  admission_year: new Date().getFullYear(),
});

export default function AdminStudents() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', department: '', semester: '', status: 'active' });
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search);
  const { data, loading, error, reload } = useFetch(
    () => studentsApi.list({ ...filters, search, status: filters.status || undefined, page, limit: 10 }),
    [search, filters.department, filters.semester, filters.status, page]
  );
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState({});
  const [created, setCreated] = useState(null);
  const [busy, setBusy] = useState(false);

  const setF = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const setSanitized = (k, sanitizer) => (val) => {
    setForm((prev) => ({ ...prev, [k]: sanitizer(val) }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const validate = (f) => ({
    prn: /^[A-Z0-9-]{6,20}$/.test(f.prn.trim()) ? '' : 'PRN must be 6-20 uppercase letters, numbers or hyphens.',
    first_name: validateName(f.first_name, { required: true, label: 'First name' }),
    last_name: validateName(f.last_name, { required: true, label: 'Last name' }),
    email: validateEmail(f.email, { required: true, label: 'Email' }),
    password: f.password.trim().length >= 8 ? '' : 'Password must be at least 8 characters.',
    admission_year: Number.isInteger(Number(f.admission_year)) && Number(f.admission_year) >= 2000 && Number(f.admission_year) <= 2100
      ? ''
      : 'Admission year must be between 2000 and 2100.',
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const s = await studentsApi.create({
        ...form,
        prn: form.prn.trim(),
        first_name: form.first_name.trim(),
        middle_name: form.middle_name.trim() || null,
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        password: form.password.trim(),
        semester: Number(form.semester),
        admission_year: Number(form.admission_year),
      });
      setCreated(s);
      setForm(blank());
      setErrors({});
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (s) => {
    try {
      if (s.status === 'active') {
        if (!window.confirm(`Deactivate ${studentName(s)}? Their records are kept.`)) return;
        await studentsApi.remove(s.id);
      } else {
        await studentsApi.update(s.id, { status: 'active' });
      }
      toast.success(s.status === 'active' ? 'Student deactivated' : 'Student reactivated');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Students" subtitle="Registration records">
        <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); setErrors({}); setModal(true); }}>Register student</button>
      </PageHeader>

      <div className="panel">
        <div className="panel-head">
          <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search by name, PRN or email" aria-label="Search students" value={filters.search} onChange={setF('search')} />
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select" aria-label="Department" value={filters.department} onChange={setF('department')}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
            <select className="form-select" aria-label="Semester" value={filters.semester} onChange={setF('semester')}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}</select>
            <select className="form-select" aria-label="Status" value={filters.status} onChange={setF('status')}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="graduated">Graduated</option><option value="suspended">Suspended</option></select>
          </div>
        </div>
        <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No students match these filters." onRetry={reload}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>PRN</th><th>Name</th><th>Department</th><th>Admission year / semester</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data?.data?.map((s) => (
                  <tr key={s.id}>
                    <td><span className="pill pill-prn">{s.prn}</span></td>
                    <td><Link className="fw-semibold text-decoration-none" to={`/admin/students/${s.id}`}>{studentName(s)}</Link><div className="small text-muted">{s.email}</div></td>
                    <td><span className="pill pill-dept">{s.department}</span></td>
                    <td><span className="small text-muted">{s.admission_year}</span> <span className="pill pill-sem">Sem {s.semester}</span></td>
                    <td><ActiveBadge active={s.status === 'active'} /></td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-sm btn-outline-primary me-1" to={`/admin/students/${s.id}`}>Open</Link>
                      <button type="button" className={`btn btn-sm btn-outline-${s.status === 'active' ? 'danger' : 'success'}`} onClick={() => toggle(s)}>{s.status === 'active' ? 'Deactivate' : 'Reactivate'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data?.pagination} onPage={setPage} />
        </StateBlock>
      </div>

      {modal && (
        <Modal title={created ? 'Student registered' : 'Register student'} onClose={() => setModal(false)}
          footer={created ? <button type="button" className="btn btn-primary" onClick={() => setModal(false)}>Done</button> : <><button type="button" className="btn btn-light" onClick={() => setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" form="student-form" disabled={busy}>{busy ? 'Registering...' : 'Register student'}</button></>}>
          {created ? (
            <div className="alert alert-success mb-0">
              <p className="mb-1"><strong>{studentName(created)}</strong> is registered with PRN <strong>{created.prn}</strong>.</p>
              <p className="mb-0">Share the login password you entered with the student. They can change it anytime from their Account page.</p>
            </div>
          ) : (
            <form id="student-form" onSubmit={submit} noValidate>
              <div className="row">
                <div className="col-md-4"><Field label="PRN" error={errors.prn}><input className={`form-control ${errors.prn ? 'is-invalid' : ''}`} required value={form.prn} onChange={set('prn')} /></Field></div>
                <div className="col-md-4">
                  <Field label="First name" error={errors.first_name}>
                    <input
                      className={`form-control ${errors.first_name ? 'is-invalid' : ''}`}
                      required
                      value={form.first_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('first_name', sanitizeName))}
                      onChange={(e) => setSanitized('first_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, first_name: validateName(form.first_name, { required: true, label: 'First name' }) }))}
                    />
                  </Field>
                </div>
                <div className="col-md-4"><Field label="Middle name"><input className="form-control" value={form.middle_name} onChange={set('middle_name')} /></Field></div>
                <div className="col-md-4">
                  <Field label="Last name" error={errors.last_name}>
                    <input
                      className={`form-control ${errors.last_name ? 'is-invalid' : ''}`}
                      required
                      value={form.last_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('last_name', sanitizeName))}
                      onChange={(e) => setSanitized('last_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, last_name: validateName(form.last_name, { required: true, label: 'Last name' }) }))}
                    />
                  </Field>
                </div>
                <div className="col-md-4">
                  <Field label="Email" error={errors.email}>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      required
                      value={form.email}
                      onChange={set('email')}
                      onBlur={() => setErrors((p) => ({ ...p, email: validateEmail(form.email, { required: true, label: 'Email' }) }))}
                    />
                  </Field>
                </div>
                <div className="col-md-4">
                  <Field label="Login password" error={errors.password}>
                    <input
                      type="password"
                      minLength={8}
                      placeholder="Minimum 8 characters"
                      className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                      required
                      value={form.password}
                      onChange={set('password')}
                    />
                  </Field>
                </div>
                <div className="col-md-4"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></Field></div>
                <div className="col-md-4"><Field label="Admission year" error={errors.admission_year}><input type="number" min="2000" max="2100" className={`form-control ${errors.admission_year ? 'is-invalid' : ''}`} required value={form.admission_year} onChange={set('admission_year')} /></Field></div>
                <div className="col-md-4"><Field label="Semester"><select className="form-select" value={form.semester} onChange={set('semester')}>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s}>{s}</option>)}</select></Field></div>
              </div>
              <p className="form-text mb-0">Enter the college-issued PRN. Contact details and photos can be added later.</p>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
