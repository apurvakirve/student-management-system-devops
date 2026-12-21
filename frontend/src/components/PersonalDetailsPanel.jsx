import { useEffect, useRef, useState } from 'react';
import { studentsApi } from '../services/resources';
import { errorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { Avatar, Field, StateBlock } from './ui';
import { DOC_TYPES } from '../utils/constants';
import { formatDate } from '../utils/format';
import {
  blockInvalidNameKey,
  blockInvalidPhoneKey,
  handleSanitizedPaste,
  hasErrors,
  sanitizeName,
  sanitizePhone,
  validateName,
  validatePhone,
} from '../utils/validation';

const EMPTY = {
  date_of_birth: '', gender: '', phone_number: '', permanent_address: '', current_address: '',
  guardian_name: '', guardian_relationship: '', guardian_phone: '', emergency_contact_name: '', emergency_contact_phone: '',
};

// Used by the admin (everything editable) and by students (own record, DOB/gender locked).
export default function PersonalDetailsPanel({ studentId, studentName, isAdmin }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => studentsApi.getDetails(studentId), [studentId]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [photo, setPhoto] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setPhoto(data.profile_picture_url || null);
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] ?? ''])));
    setErrors({});
  }, [data]);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const setSanitized = (k, sanitizer) => (val) => {
    setForm((prev) => ({ ...prev, [k]: sanitizer(val) }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const locked = !isAdmin;

  const save = async (e) => {
    e.preventDefault();
    const errs = {
      phone_number: validatePhone(form.phone_number, { required: false, label: 'Phone number' }),
      guardian_name: validateName(form.guardian_name, { required: false, label: 'Guardian name' }),
      guardian_phone: validatePhone(form.guardian_phone, { required: false, label: 'Guardian phone' }),
      emergency_contact_name: validateName(form.emergency_contact_name, { required: false, label: 'Emergency contact name' }),
      emergency_contact_phone: validatePhone(form.emergency_contact_phone, { required: false, label: 'Emergency contact phone' }),
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    setSaving(true);
    try {
      await studentsApi.updateDetails(studentId, {
        ...form,
        date_of_birth: form.date_of_birth || null,
        gender: form.gender || null,
        phone_number: form.phone_number || null,
        current_address: form.current_address || null,
        permanent_address: form.permanent_address || null,
        guardian_name: form.guardian_name.trim(),
        guardian_relationship: form.guardian_relationship || null,
        guardian_phone: form.guardian_phone || null,
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: form.emergency_contact_phone || null,
      });
      toast.success('Personal details saved');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await studentsApi.uploadPhoto(studentId, file);
      reload();
      toast.success('Photograph updated');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="panel">
      <div className="panel-head"><h2>Personal details</h2></div>
      <div className="panel-body">
        <StateBlock loading={loading} error={error} onRetry={reload}>
          <div className="d-flex align-items-center gap-3 mb-4">
            <Avatar name={studentName} src={photo} large />
            <div>
              <label className="btn btn-sm btn-outline-primary mb-1">
                Upload photograph
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onPhoto} />
              </label>
              <div className="form-text">Optional. JPG, PNG or WebP, up to 5 MB.</div>
            </div>
          </div>

          <form onSubmit={save} noValidate>
            <div className="row">
              <div className="col-md-4"><Field label="Date of birth" hint={locked ? 'Ask the office to change this' : undefined}><input type="date" className="form-control" disabled={locked} value={form.date_of_birth || ''} onChange={set('date_of_birth')} /></Field></div>
              <div className="col-md-4"><Field label="Gender"><select className="form-select" disabled={locked} value={form.gender || ''} onChange={set('gender')}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></Field></div>
              <div className="col-md-4">
                <Field label="Phone" error={errors.phone_number}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit number"
                    className={`form-control ${errors.phone_number ? 'is-invalid' : ''}`}
                    value={form.phone_number || ''}
                    onKeyDown={blockInvalidPhoneKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizePhone, setSanitized('phone_number', sanitizePhone))}
                    onChange={(e) => setSanitized('phone_number', sanitizePhone)(e.target.value)}
                    onBlur={() => setErrors((p) => ({ ...p, phone_number: validatePhone(form.phone_number, { required: false, label: 'Phone number' }) }))}
                  />
                </Field>
              </div>
              <div className="col-md-6"><Field label="Permanent address"><textarea rows="2" className="form-control" value={form.permanent_address || ''} onChange={set('permanent_address')} /></Field></div>
              <div className="col-md-6"><Field label="Current address"><textarea rows="2" className="form-control" value={form.current_address || ''} onChange={set('current_address')} /></Field></div>
              <div className="col-md-4">
                <Field label="Guardian name" error={errors.guardian_name}>
                  <input
                    className={`form-control ${errors.guardian_name ? 'is-invalid' : ''}`}
                    value={form.guardian_name || ''}
                    onKeyDown={blockInvalidNameKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('guardian_name', sanitizeName))}
                    onChange={(e) => setSanitized('guardian_name', sanitizeName)(e.target.value)}
                    onBlur={() => setErrors((p) => ({ ...p, guardian_name: validateName(form.guardian_name, { required: false, label: 'Guardian name' }) }))}
                  />
                </Field>
              </div>
              <div className="col-md-4"><Field label="Relation"><input className="form-control" value={form.guardian_relationship || ''} onChange={set('guardian_relationship')} /></Field></div>
              <div className="col-md-4">
                <Field label="Guardian phone" error={errors.guardian_phone}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit number"
                    className={`form-control ${errors.guardian_phone ? 'is-invalid' : ''}`}
                    value={form.guardian_phone || ''}
                    onKeyDown={blockInvalidPhoneKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizePhone, setSanitized('guardian_phone', sanitizePhone))}
                    onChange={(e) => setSanitized('guardian_phone', sanitizePhone)(e.target.value)}
                    onBlur={() => setErrors((p) => ({ ...p, guardian_phone: validatePhone(form.guardian_phone, { required: false, label: 'Guardian phone' }) }))}
                  />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="Emergency contact name" error={errors.emergency_contact_name}>
                  <input
                    className={`form-control ${errors.emergency_contact_name ? 'is-invalid' : ''}`}
                    value={form.emergency_contact_name || ''}
                    onKeyDown={blockInvalidNameKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('emergency_contact_name', sanitizeName))}
                    onChange={(e) => setSanitized('emergency_contact_name', sanitizeName)(e.target.value)}
                    onBlur={() => setErrors((p) => ({ ...p, emergency_contact_name: validateName(form.emergency_contact_name, { required: false, label: 'Emergency contact name' }) }))}
                  />
                </Field>
              </div>
              <div className="col-md-6">
                <Field label="Emergency contact phone" error={errors.emergency_contact_phone}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit number"
                    className={`form-control ${errors.emergency_contact_phone ? 'is-invalid' : ''}`}
                    value={form.emergency_contact_phone || ''}
                    onKeyDown={blockInvalidPhoneKey}
                    onPaste={(e) => handleSanitizedPaste(e, sanitizePhone, setSanitized('emergency_contact_phone', sanitizePhone))}
                    onChange={(e) => setSanitized('emergency_contact_phone', sanitizePhone)(e.target.value)}
                    onBlur={() => setErrors((p) => ({ ...p, emergency_contact_phone: validatePhone(form.emergency_contact_phone, { required: false, label: 'Emergency contact phone' }) }))}
                  />
                </Field>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save details'}</button>
          </form>
        </StateBlock>
      </div>
    </div>
  );
}

export function DocumentsPanel({ studentId }) {
  const toast = useToast();
  const input = useRef(null);
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const { data, loading, error, reload } = useFetch(() => studentsApi.documents(studentId), [studentId]);

  const onFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await studentsApi.uploadDocument(studentId, file, docType);
      toast.success('Document uploaded');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete ${d.file_name}?`)) return;
    try { await studentsApi.deleteDocument(studentId, d.id); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <div className="panel mt-4">
      <div className="panel-head">
        <h2>Documents</h2>
        <div className="d-flex gap-2">
          <select className="form-select form-select-sm" value={docType} onChange={(e) => setDocType(e.target.value)} aria-label="Document type">
            {DOC_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <label className="btn btn-sm btn-outline-primary mb-0 text-nowrap">
            Upload file
            <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" hidden onChange={onFile} />
          </label>
        </div>
      </div>
      <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No documents uploaded. PDF, JPG or PNG up to 5 MB." onRetry={reload}>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>File</th><th>Type</th><th>Uploaded</th><th /></tr></thead>
            <tbody>
              {data?.data?.map((d) => (
                <tr key={d.id}>
                  <td><a href={d.signed_url || '#'} target="_blank" rel="noreferrer">{d.file_name}</a></td>
                  <td>{d.document_type}</td>
                  <td>{formatDate(d.uploaded_at)}</td>
                  <td className="text-end"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(d)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </StateBlock>
    </div>
  );
}
