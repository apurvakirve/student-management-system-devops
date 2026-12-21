import { useEffect, useState } from 'react';
import { PageHeader, StateBlock, GradeBadge, Field } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, enrolmentsApi, recordsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear, toNumberOrNull } from '../../utils/format';
import { studentName } from '../../utils/format';

// Shared by admin and faculty: faculty only receive their assigned courses from the API.
export default function MarksEntry() {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [courseId, setCourseId] = useState('');
  const [year, setYear] = useState(currentAcademicYear());
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const load = async () => {
    if (!courseId || !/^\d{4}-\d{2}$/.test(year)) return setRows([]);
    setBusy(true);
    setLoadError('');
    try {
      const [enrol, recs] = await Promise.all([
        enrolmentsApi.byCourse(courseId, { academic_year: year }),
        recordsApi.list({ course_id: courseId, academic_year: year, limit: 100 }),
      ]);
      const byStudent = Object.fromEntries(recs.data.map((r) => [r.student_id, r]));
      setRows(enrol.data.filter((e) => e.status === 'enrolled').map((e) => {
        const r = byStudent[e.student_id];
        return { record_id: r?.id, student_id: e.student_id, prn: e.students?.prn, name: studentName(e.students), internal: r?.internal_marks ?? '', external: r?.external_marks ?? '', total: r?.total_marks, grade: r?.grade };
      }));
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setBusy(false);
    }
    return null;
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [courseId, year]);

  const edit = (i, key, value) => setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));

  const save = async () => {
    setSaving(true);
    try {
      const course = courses.data?.data?.find((item) => item.id === courseId);
      const results = await Promise.allSettled(rows.map((row) => {
        const body = {
          student_id: row.student_id,
          course_id: courseId,
          semester: course.semester,
          academic_year: year,
          internal_marks: toNumberOrNull(row.internal),
          external_marks: toNumberOrNull(row.external),
        };
        return row.record_id ? recordsApi.update(row.record_id, body) : recordsApi.create(body);
      }));
      const saved = results.filter((result) => result.status === 'fulfilled').length;
      const failed = results.filter((result) => result.status === 'rejected');
      if (failed.length) toast.error(`${saved} saved, ${failed.length} failed: ${errorMessage(failed[0].reason)}`);
      else toast.success(`Marks saved for ${saved} students`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Marks entry" subtitle="Internal out of 40, examination out of 60. A grade appears once both are entered." />
      <div className="panel mb-4">
        <div className="panel-body row g-3">
          <div className="col-md-7">
            <Field label="Course">
              <select className="form-select" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">Choose a course</option>
                {courses.data?.data?.map((c) => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name} (Sem {c.semester})</option>)}
              </select>
            </Field>
          </div>
          <div className="col-md-3"><Field label="Academic year"><input className="form-control" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2025-26" /></Field></div>
        </div>
      </div>

      {courseId && (
        <div className="panel">
          <div className="panel-head"><h2>Students ({rows.length})</h2><button type="button" className="btn btn-primary" onClick={save} disabled={saving || !rows.length}>{saving ? 'Saving...' : 'Save all marks'}</button></div>
          <StateBlock loading={busy} error={loadError} empty={!rows.length} emptyText="No students are enrolled in this course for that academic year." onRetry={load}>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>PRN</th><th>Name</th><th>Internal (40)</th><th>Examination (60)</th><th>Total</th><th>Grade</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.student_id}>
                      <td>{r.prn}</td><td>{r.name}</td>
                      <td><input type="number" min="0" max="40" step="0.5" className="form-control form-control-sm marks-input" aria-label={`Internal marks for ${r.name}`} value={r.internal} onChange={(e) => edit(i, 'internal', e.target.value)} /></td>
                      <td><input type="number" min="0" max="60" step="0.5" className="form-control form-control-sm marks-input" aria-label={`Examination marks for ${r.name}`} value={r.external} onChange={(e) => edit(i, 'external', e.target.value)} /></td>
                      <td>{r.total ?? '-'}</td><td><GradeBadge grade={r.grade} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </StateBlock>
        </div>
      )}
    </>
  );
}
