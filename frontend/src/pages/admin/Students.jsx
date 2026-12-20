import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActiveBadge, Field, Modal, PageHeader, Pagination, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { download, studentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear } from '../../utils/format';
import { DEPARTMENTS } from '../../utils/constants';
import {
  blockInvalidNameKey,
  blockInvalidPhoneKey,
  handleSanitizedPaste,
  hasErrors,
  sanitizeName,
  sanitizePhone,
  validateEmail,
  validateName,
  validatePhone,
} from '../../utils/validation';

const blank = () => ({ full_name: '', email: '', phone: '', department: DEPARTMENTS[0], academic_year: currentAcademicYear(), semester: 1, division: '' });

export default function AdminStudents() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', department: '', semester: '', status: 'active' });
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search);
  const { data, loading, error, reload } = useFetch(
    () => studentsApi.list({ ...filters, search, status: filters.status === 'active' ? undefined : filters.status, page, limit: 10 }),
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
    full_name: validateName(f.full_name, { required: true, label: 'Full name' }),
    email: validateEmail(f.email, { required: true, label: 'Email' }),
    phone: validatePhone(f.phone, { required: false, label: 'Contact number' }),
  });

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (hasErrors(errs)) return;
    setBusy(true);
    try {
      const s = await studentsApi.create({ ...form, full_name: form.full_name.trim(), email: form.email.trim(), semester: Number(form.semester) });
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
      if (s.is_active) {
        if (!window.confirm(`Deactivate ${s.full_name}? They will no longer be able to sign in. Their records are kept.`)) return;
        await studentsApi.remove(s.id);
      } else {
        await studentsApi.update(s.id, { is_active: true });
      }
      toast.success(s.is_active ? 'Student deactivated' : 'Student reactivated');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title="Students" subtitle="Registration records">
        <button type="button" className="btn btn-outline-primary" onClick={() => download('/reports/students', {}, 'students.csv').catch((e) => toast.error(errorMessage(e)))}>Export CSV</button>
        <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); setErrors({}); setModal(true); }}>Register student</button>
      </PageHeader>

      <div className="panel">
        <div className="panel-head">
          <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search by name, PRN, email or department" aria-label="Search students" value={filters.search} onChange={setF('search')} />
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select" aria-label="Department" value={filters.department} onChange={setF('department')}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
            <select className="form-select" aria-label="Semester" value={filters.semester} onChange={setF('semester')}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}</select>
            <select className="form-select" aria-label="Status" value={filters.status} onChange={setF('status')}><option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All</option></select>
          </div>
        </div>
        <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No students match these filters." onRetry={reload}>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>PRN</th><th>Name</th><th>Department</th><th>Year / Sem / Div</th><th>Contact</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data?.data?.map((s) => (
                  <tr key={s.id}>
                    <td><span className="pill pill-prn">{s.prn}</span></td>
                    <td><Link className="fw-semibold text-decoration-none" to={`/admin/students/${s.id}`}>{s.full_name}</Link><div className="small text-muted">{s.email}</div></td>
                    <td><span className="pill pill-dept">{s.department}</span></td>
                    <td><span className="pill pill-sem">Sem {s.semester}</span> <span className="small text-muted ms-1">{s.academic_year}{s.division ? ` · ${s.division}` : ''}</span></td>
                    <td>{s.phone || '-'}</td>
                    <td><ActiveBadge active={s.is_active} /></td>
                    <td className="text-end text-nowrap">
                      <Link className="btn btn-sm btn-outline-primary me-1" to={`/admin/students/${s.id}`}>Open</Link>
                      <button type="button" className={`btn btn-sm btn-outline-${s.is_active ? 'danger' : 'success'}`} onClick={() => toggle(s)}>{s.is_active ? 'Deactivate' : 'Reactivate'}</button>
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
              <p className="mb-1"><strong>{created.full_name}</strong> now has PRN <strong>{created.prn}</strong>.</p>
              {created.temporaryPassword && <p className="mb-0">Temporary password: <code>{created.temporaryPassword}</code>. Share it with the student, who can change it after signing in. It is shown only once.</p>}
            </div>
          ) : (
            <form id="student-form" onSubmit={submit} noValidate>
              <div className="row">
                <div className="col-md-6">
                  <Field label="Full name" error={errors.full_name}>
                    <input
                      className={`form-control ${errors.full_name ? 'is-invalid' : ''}`}
                      required
                      value={form.full_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('full_name', sanitizeName))}
                      onChange={(e) => setSanitized('full_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, full_name: validateName(form.full_name, { required: true, label: 'Full name' }) }))}
                    />
                  </Field>
                </div>
                <div className="col-md-6">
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
                <div className="col-md-6">
                  <Field label="Contact number" error={errors.phone}>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit number"
                      className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                      value={form.phone}
                      onKeyDown={blockInvalidPhoneKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizePhone, setSanitized('phone', sanitizePhone))}
                      onChange={(e) => setSanitized('phone', sanitizePhone)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, phone: validatePhone(form.phone, { required: false, label: 'Contact number' }) }))}
                    />
                  </Field>
                </div>
                <div className="col-md-6"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></Field></div>
                <div className="col-md-4"><Field label="Academic year"><input className="form-control" required pattern="\d{4}-\d{2}" value={form.academic_year} onChange={set('academic_year')} /></Field></div>
                <div className="col-md-4"><Field label="Semester"><select className="form-select" value={form.semester} onChange={set('semester')}>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s}>{s}</option>)}</select></Field></div>
                <div className="col-md-4"><Field label="Division"><input className="form-control" maxLength={10} value={form.division} onChange={set('division')} /></Field></div>
              </div>
              <p className="form-text mb-0">The PRN and a temporary password are generated automatically.</p>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
