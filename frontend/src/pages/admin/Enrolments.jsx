import { useState } from 'react';
import { Field, Modal, PageHeader, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { coursesApi, enrolmentsApi, studentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear } from '../../utils/format';
import { studentName } from '../../utils/format';

export default function AdminEnrolments() {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [filters, setFilters] = useState({ course_id: '', academic_year: currentAcademicYear() });
  const { data, loading, error, reload } = useFetch(() => enrolmentsApi.list({ academic_year: filters.academic_year, status: 'enrolled' }), [filters.academic_year]);
  const rows = (data?.data || []).filter((enrolment) => !filters.course_id || enrolment.course_id === filters.course_id);
  const [modal, setModal] = useState(false);

  const drop = async (e) => {
    if (!window.confirm(`Drop ${studentName(e.students)} from ${e.courses?.course_code}?`)) return;
    try { await enrolmentsApi.remove(e.id); toast.success('Enrolment dropped'); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Course enrolments" subtitle="Who is studying what, this academic year">
        <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>Enrol students</button>
      </PageHeader>
      <div className="panel">
        <div className="panel-head">
          <div className="d-flex gap-2 flex-wrap">
            <select className="form-select" aria-label="Course" value={filters.course_id} onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}>
              <option value="">All courses</option>
              {courses.data?.data?.map((c) => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
            </select>
            <input className="form-control" style={{ width: 130 }} aria-label="Academic year" value={filters.academic_year} onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })} />
          </div>
        </div>
        <StateBlock loading={loading} error={error} empty={!rows.length} emptyText="No enrolments for this selection." onRetry={reload}>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>PRN</th><th>Student</th><th>Course</th><th>Sem</th><th>Year</th><th /></tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id}><td><span className="pill pill-prn">{e.students?.prn}</span></td><td className="fw-medium">{studentName(e.students)}</td><td><span className="pill pill-dept me-1">{e.courses?.course_code}</span> {e.courses?.course_name}</td><td><span className="pill pill-sem">Sem {e.semester}</span></td><td>{e.academic_year}</td>
                <td className="text-end"><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => drop(e)}>Drop</button></td></tr>
            ))}</tbody>
          </table></div>
        </StateBlock>
      </div>
      {modal && <EnrolModal courses={courses.data?.data || []} defaultYear={filters.academic_year} onClose={(changed) => { setModal(false); if (changed) reload(); }} />}
    </>
  );
}

function EnrolModal({ courses, defaultYear, onClose }) {
  const toast = useToast();
  const [courseId, setCourseId] = useState('');
  const [year, setYear] = useState(defaultYear);
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const [picked, setPicked] = useState({});
  const course = courses.find((c) => c.id === courseId);
  // Suggest students of the course's department and semester first
  const students = useFetch(() => studentsApi.list({ search: q, department: course?.department, status: 'active', limit: 50 }), [q, course?.department]);

  const toggle = (id) => setPicked((p) => ({ ...p, [id]: !p[id] }));
  const ids = Object.keys(picked).filter((k) => picked[k]);

  const submit = async () => {
    try {
      const res = await enrolmentsApi.createMany({
        course_id: courseId,
        semester: course.semester,
        academic_year: year,
        student_ids: ids,
      });
      const msg = `${res.enrolled.length} enrolled` + (res.skipped.length ? `, ${res.skipped.length} failed (${res.skipped[0].reason})` : '');
      (res.enrolled.length ? toast.success : toast.error)(msg);
      onClose(true);
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <Modal wide title="Enrol students" onClose={() => onClose(false)} footer={<><button type="button" className="btn btn-light" onClick={() => onClose(false)}>Cancel</button><button type="button" className="btn btn-primary" disabled={!courseId || !ids.length} onClick={submit}>Enrol {ids.length || ''} students</button></>}>
      <div className="row">
        <div className="col-md-8"><Field label="Course"><select className="form-select" value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose a course</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name} (Sem {c.semester})</option>)}</select></Field></div>
        <div className="col-md-4"><Field label="Academic year"><input className="form-control" value={year} onChange={(e) => setYear(e.target.value)} /></Field></div>
      </div>
      <Field label="Find students" hint={course ? `Showing ${course.department} students` : 'Choose a course first to narrow by department'}><input className="form-control" placeholder="Name, PRN or email" value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
      <StateBlock loading={students.loading} error={students.error} empty={!students.data?.data?.length} emptyText="No students found.">
        <div className="border rounded" style={{ maxHeight: 280, overflowY: 'auto' }}>
          {students.data?.data?.map((s) => (
            <label key={s.id} className="d-flex gap-2 align-items-center px-3 py-2 border-bottom mb-0">
              <input type="checkbox" className="form-check-input mt-0" checked={!!picked[s.id]} onChange={() => toggle(s.id)} />
              <span>{studentName(s)}</span><small className="text-muted ms-auto">{s.prn} - Sem {s.semester}</small>
            </label>
          ))}
        </div>
      </StateBlock>
    </Modal>
  );
}
