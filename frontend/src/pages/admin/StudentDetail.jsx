import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ActiveBadge, Field, GradeBadge, PageHeader, StateBlock } from '../../components/ui';
import PersonalDetailsPanel, { DocumentsPanel } from '../../components/PersonalDetailsPanel';
import useFetch from '../../hooks/useFetch';
import { enrolmentsApi, recordsApi, studentsApi } from '../../services/resources';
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

export default function AdminStudentDetail() {
  const { id } = useParams();
  const toast = useToast();
  const student = useFetch(() => studentsApi.get(id), [id]);
  const enrolments = useFetch(() => enrolmentsApi.byStudent(id), [id]);
  const results = useFetch(() => recordsApi.byStudent(id), [id]);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (student.data) {
      const { full_name, email, phone, department, academic_year, semester, division } = student.data;
      setForm({ full_name, email, phone: phone || '', department, academic_year, semester, division: division || '' });
      setErrors({});
    }
  }, [student.data]);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };
  const setSanitized = (k, sanitizer) => (val) => {
    setForm((prev) => ({ ...prev, [k]: sanitizer(val) }));
    if (errors[k]) setErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {
      full_name: validateName(form.full_name, { required: true, label: 'Full name' }),
      email: validateEmail(form.email, { required: true, label: 'Email' }),
      phone: validatePhone(form.phone, { required: false, label: 'Contact number' }),
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    try {
      await studentsApi.update(id, { ...form, full_name: form.full_name.trim(), email: form.email.trim(), semester: Number(form.semester) });
      toast.success('Registration details updated');
      student.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title={student.data?.full_name || 'Student'} subtitle={student.data ? `PRN ${student.data.prn}` : ''}>
        <Link to="/admin/students" className="btn btn-outline-secondary">Back to students</Link>
      </PageHeader>
      <StateBlock loading={student.loading} error={student.error} onRetry={student.reload}>
        {student.data && form && (
          <>
            <form className="panel mb-4" onSubmit={save} noValidate>
              <div className="panel-head"><h2>Registration</h2><ActiveBadge active={student.data.is_active} /></div>
              <div className="panel-body"><div className="row">
                <div className="col-md-4">
                  <Field label="Full name" error={errors.full_name}>
                    <input
                      className={`form-control ${errors.full_name ? 'is-invalid' : ''}`}
                      value={form.full_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('full_name', sanitizeName))}
                      onChange={(e) => setSanitized('full_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, full_name: validateName(form.full_name, { required: true, label: 'Full name' }) }))}
                      required
                    />
                  </Field>
                </div>
                <div className="col-md-4">
                  <Field label="Email" error={errors.email}>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      value={form.email}
                      onChange={set('email')}
                      onBlur={() => setErrors((p) => ({ ...p, email: validateEmail(form.email, { required: true, label: 'Email' }) }))}
                      required
                    />
                  </Field>
                </div>
                <div className="col-md-4">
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
                <div className="col-md-4"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{[...new Set([form.department, ...DEPARTMENTS])].map((d) => <option key={d}>{d}</option>)}</select></Field></div>
                <div className="col-md-3"><Field label="Academic year"><input className="form-control" value={form.academic_year} onChange={set('academic_year')} /></Field></div>
                <div className="col-md-2"><Field label="Semester"><input type="number" min="1" max="12" className="form-control" value={form.semester} onChange={set('semester')} /></Field></div>
                <div className="col-md-3"><Field label="Division"><input className="form-control" value={form.division} onChange={set('division')} /></Field></div>
              </div>
              <button type="submit" className="btn btn-primary">Save registration</button></div>
            </form>

            <PersonalDetailsPanel studentId={id} studentName={student.data.full_name} isAdmin />
            <DocumentsPanel studentId={id} />

            <div className="row g-4 mt-1">
              <div className="col-lg-6">
                <div className="panel"><div className="panel-head"><h2>Enrolled courses</h2></div>
                  <StateBlock loading={enrolments.loading} error={enrolments.error} empty={!enrolments.data?.data?.length} emptyText="Not enrolled in any course.">
                    <div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Sem</th><th>Year</th><th>Status</th></tr></thead>
                      <tbody>{enrolments.data?.data?.map((e) => <tr key={e.id}><td>{e.courses?.course_code} {e.courses?.course_name}</td><td>{e.semester}</td><td>{e.academic_year}</td><td>{e.status}</td></tr>)}</tbody></table></div>
                  </StateBlock>
                </div>
              </div>
              <div className="col-lg-6">
                <div className="panel"><div className="panel-head"><h2>Results</h2><strong>CGPA {results.data?.cgpa ?? '-'}</strong></div>
                  <StateBlock loading={results.loading} error={results.error} empty={!results.data?.records?.length} emptyText="No marks recorded yet.">
                    <div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Sem</th><th>Total</th><th>Grade</th></tr></thead>
                      <tbody>{results.data?.records?.map((r) => <tr key={r.id}><td>{r.courses?.course_code}</td><td>{r.semester}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody></table></div>
                  </StateBlock>
                </div>
              </div>
            </div>
          </>
        )}
      </StateBlock>
    </>
  );
}
