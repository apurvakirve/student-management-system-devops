import { useState } from 'react';
import { ActiveBadge, Field, Modal, PageHeader, Pagination, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { facultyApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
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

const blank = () => ({ full_name: '', email: '', phone: '', department: DEPARTMENTS[0] });

export default function AdminFaculty() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => facultyApi.list({ search: q, page, limit: 10, status: 'all' }), [q, page]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState({});
  const [created, setCreated] = useState(null);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const setSanitized = (k, sanitizer) => (val) => {
    setForm((prev) => ({ ...prev, [k]: sanitizer(val) }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const submit = async (e) => {
    e.preventDefault();
    const errs = {
      full_name: validateName(form.full_name, { required: true, label: 'Full name' }),
      email: validateEmail(form.email, { required: true, label: 'Email' }),
      phone: validatePhone(form.phone, { required: false, label: 'Phone number' }),
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    try {
      setCreated(await facultyApi.create({ ...form, full_name: form.full_name.trim(), email: form.email.trim() }));
      setForm(blank());
      setErrors({});
      reload();
    } catch (err) { toast.error(errorMessage(err)); }
  };
  const toggle = async (f) => {
    try {
      if (f.is_active) {
        if (!window.confirm(`Deactivate ${f.full_name}?`)) return;
        await facultyApi.remove(f.id);
      } else {
        await facultyApi.update(f.id, { is_active: true });
      }
      reload();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Faculty" subtitle="Faculty accounts and course load">
        <button type="button" className="btn btn-primary" onClick={() => { setCreated(null); setErrors({}); setModal(true); }}>Add faculty</button>
      </PageHeader>
      <div className="panel">
        <div className="panel-head"><input className="form-control" style={{ maxWidth: 320 }} placeholder="Search by name, code or email" aria-label="Search faculty" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No faculty found." onRetry={reload}>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Code</th><th>Name</th><th>Department</th><th>Phone</th><th>Courses</th><th>Status</th><th /></tr></thead>
            <tbody>{data?.data?.map((f) => (
              <tr key={f.id}><td><span className="pill pill-prn">{f.faculty_code}</span></td><td><span className="fw-semibold text-dark">{f.full_name}</span><div className="small text-muted">{f.email}</div></td><td><span className="pill pill-dept">{f.department}</span></td><td>{f.phone || '-'}</td><td><span className="pill pill-sem">{f.assigned_courses} courses</span></td><td><ActiveBadge active={f.is_active} /></td>
                <td className="text-end"><button type="button" className={`btn btn-sm btn-outline-${f.is_active ? 'danger' : 'success'}`} onClick={() => toggle(f)}>{f.is_active ? 'Deactivate' : 'Reactivate'}</button></td></tr>
            ))}</tbody>
          </table></div>
          <Pagination pagination={data?.pagination} onPage={setPage} />
        </StateBlock>
      </div>

      {modal && (
        <Modal title={created ? 'Faculty account created' : 'Add faculty'} onClose={() => setModal(false)}
          footer={created ? <button type="button" className="btn btn-primary" onClick={() => setModal(false)}>Done</button> : <><button type="button" className="btn btn-light" onClick={() => setModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" form="faculty-form">Create account</button></>}>
          {created ? (
            <div className="alert alert-success mb-0">
              <p className="mb-1"><strong>{created.full_name}</strong> is registered as <strong>{created.faculty_code}</strong>.</p>
              {created.temporaryPassword && <p className="mb-0">Temporary password: <code>{created.temporaryPassword}</code> (shown only once).</p>}
            </div>
          ) : (
            <form id="faculty-form" onSubmit={submit} noValidate>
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
              <div className="row">
                <div className="col-md-6"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></Field></div>
                <div className="col-md-6">
                  <Field label="Phone" error={errors.phone}>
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
                      onBlur={() => setErrors((p) => ({ ...p, phone: validatePhone(form.phone, { required: false, label: 'Phone number' }) }))}
                    />
                  </Field>
                </div>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
