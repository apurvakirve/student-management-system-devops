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
  handleSanitizedPaste,
  hasErrors,
  sanitizeName,
  validateEmail,
  validateName,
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
      const { first_name, middle_name, last_name, email, department, admission_year, semester } = student.data;
      setForm({
        first_name: first_name || '',
        middle_name: middle_name || '',
        last_name: last_name || '',
        email: email || '',
        department: department || '',
        admission_year: admission_year || '',
        semester: semester || 1,
      });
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
      first_name: validateName(form.first_name, { required: true, label: 'First name' }),
      last_name: validateName(form.last_name, { required: true, label: 'Last name' }),
      email: validateEmail(form.email, { required: true, label: 'Email' }),
      admission_year: Number.isInteger(Number(form.admission_year)) && Number(form.admission_year) >= 2000 && Number(form.admission_year) <= 2100
        ? ''
        : 'Admission year must be between 2000 and 2100.',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    try {
      await studentsApi.update(id, {
        ...form,
        first_name: form.first_name.trim(),
        middle_name: form.middle_name.trim() || null,
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        semester: Number(form.semester),
        admission_year: Number(form.admission_year),
      });
      toast.success('Registration details updated');
      student.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <PageHeader title={student.data ? [student.data.first_name, student.data.middle_name, student.data.last_name].filter(Boolean).join(' ') : 'Student'} subtitle={student.data ? `PRN ${student.data.prn}` : ''}>
        <Link to="/admin/students" className="btn btn-outline-secondary">Back to students</Link>
      </PageHeader>
      <StateBlock loading={student.loading} error={student.error} onRetry={student.reload}>
        {student.data && form && (
          <>
            <form className="panel mb-4" onSubmit={save} noValidate>
              <div className="panel-head"><h2>Registration</h2><ActiveBadge active={student.data.status === 'active'} /></div>
              <div className="panel-body"><div className="row">
                <div className="col-md-4">
                  <Field label="First name" error={errors.first_name}>
                    <input
                      className={`form-control ${errors.first_name ? 'is-invalid' : ''}`}
                      value={form.first_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('first_name', sanitizeName))}
                      onChange={(e) => setSanitized('first_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, first_name: validateName(form.first_name, { required: true, label: 'First name' }) }))}
                      required
                    />
                  </Field>
                </div>
                <div className="col-md-4"><Field label="Middle name"><input className="form-control" value={form.middle_name} onChange={set('middle_name')} /></Field></div>
                <div className="col-md-4">
                  <Field label="Last name" error={errors.last_name}>
                    <input
                      className={`form-control ${errors.last_name ? 'is-invalid' : ''}`}
                      value={form.last_name}
                      onKeyDown={blockInvalidNameKey}
                      onPaste={(e) => handleSanitizedPaste(e, sanitizeName, setSanitized('last_name', sanitizeName))}
                      onChange={(e) => setSanitized('last_name', sanitizeName)(e.target.value)}
                      onBlur={() => setErrors((p) => ({ ...p, last_name: validateName(form.last_name, { required: true, label: 'Last name' }) }))}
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
                <div className="col-md-4"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{[...new Set([form.department, ...DEPARTMENTS])].map((d) => <option key={d}>{d}</option>)}</select></Field></div>
                <div className="col-md-4"><Field label="Admission year" error={errors.admission_year}><input type="number" min="2000" max="2100" className={`form-control ${errors.admission_year ? 'is-invalid' : ''}`} value={form.admission_year} onChange={set('admission_year')} /></Field></div>
                <div className="col-md-4"><Field label="Semester"><input type="number" min="1" max="8" className="form-control" value={form.semester} onChange={set('semester')} /></Field></div>
              </div>
              <button type="submit" className="btn btn-primary">Save registration</button></div>
            </form>

            <PersonalDetailsPanel studentId={id} studentName={[student.data.first_name, student.data.middle_name, student.data.last_name].filter(Boolean).join(' ')} isAdmin />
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
                <div className="panel"><div className="panel-head"><h2>Results</h2><strong>{results.data?.data?.length || 0} records</strong></div>
                  <StateBlock loading={results.loading} error={results.error} empty={!results.data?.data?.length} emptyText="No marks recorded yet.">
                    <div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Sem</th><th>Total</th><th>Grade</th></tr></thead>
                      <tbody>{results.data?.data?.map((r) => <tr key={r.id}><td>{r.courses?.course_code}</td><td>{r.semester}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody></table></div>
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
