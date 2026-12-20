import { useState } from 'react';
import { ActiveBadge, Field, Modal, PageHeader, Pagination, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { coursesApi, facultyApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear } from '../../utils/format';
import { DEPARTMENTS } from '../../utils/constants';

const blank = () => ({ course_code: '', course_name: '', department: DEPARTMENTS[0], semester: 1, credits: 3 });

export default function AdminCourses() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', department: '', semester: '' });
  const [page, setPage] = useState(1);
  const search = useDebounce(filters.search);
  const { data, loading, error, reload } = useFetch(() => coursesApi.list({ ...filters, search, page, limit: 10 }), [search, filters.department, filters.semester, page]);
  const [edit, setEdit] = useState(null); // course object or {} for new
  const [form, setForm] = useState(blank());
  const [assign, setAssign] = useState(null);

  const setF = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const open = (course) => { setForm(course ? { course_code: course.course_code, course_name: course.course_name, department: course.department, semester: course.semester, credits: course.credits } : blank()); setEdit(course || {}); };

  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, semester: Number(form.semester), credits: Number(form.credits) };
    try {
      if (edit.id) await coursesApi.update(edit.id, body); else await coursesApi.create(body);
      toast.success(edit.id ? 'Course updated' : 'Course created');
      setEdit(null);
      reload();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const deactivate = async (c) => {
    if (!window.confirm(`Deactivate ${c.course_code}? Existing enrolments and marks are kept.`)) return;
    try { await coursesApi.remove(c.id); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Courses" subtitle="Catalogue, departments and faculty assignment">
        <button type="button" className="btn btn-primary" onClick={() => open(null)}>Create course</button>
      </PageHeader>
      <div className="panel">
        <div className="panel-head">
          <input className="form-control" style={{ maxWidth: 280 }} placeholder="Search code or name" aria-label="Search courses" value={filters.search} onChange={setF('search')} />
          <div className="d-flex gap-2">
            <select className="form-select" aria-label="Department" value={filters.department} onChange={setF('department')}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
            <select className="form-select" aria-label="Semester" value={filters.semester} onChange={setF('semester')}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}</select>
          </div>
        </div>
        <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No courses yet. Create the first one." onRetry={reload}>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Code</th><th>Course</th><th>Department</th><th>Sem</th><th>Credits</th><th>Faculty</th><th>Status</th><th /></tr></thead>
            <tbody>{data?.data?.map((c) => (
              <tr key={c.id}><td><span className="pill pill-prn">{c.course_code}</span></td><td className="fw-medium">{c.course_name}</td><td><span className="pill pill-dept">{c.department}</span></td><td><span className="pill pill-sem">Sem {c.semester}</span></td><td>{c.credits}</td>
                <td>{c.faculty_courses?.length ? c.faculty_courses.map((fc) => `${fc.faculty?.full_name} (${fc.academic_year})`).join(', ') : <span className="text-muted">Not assigned</span>}</td>
                <td><ActiveBadge active={c.is_active} /></td>
                <td className="text-end text-nowrap">
                  <button type="button" className="btn btn-sm btn-outline-primary me-1" onClick={() => setAssign(c)}>Faculty</button>
                  <button type="button" className="btn btn-sm btn-outline-secondary me-1" onClick={() => open(c)}>Edit</button>
                  {c.is_active && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deactivate(c)}>Deactivate</button>}
                </td></tr>
            ))}</tbody>
          </table></div>
          <Pagination pagination={data?.pagination} onPage={setPage} />
        </StateBlock>
      </div>

      {edit && (
        <Modal title={edit.id ? 'Edit course' : 'Create course'} onClose={() => setEdit(null)} footer={<><button type="button" className="btn btn-light" onClick={() => setEdit(null)}>Cancel</button><button type="submit" className="btn btn-primary" form="course-form">Save course</button></>}>
          <form id="course-form" onSubmit={save}>
            <div className="row">
              <div className="col-md-4"><Field label="Course code"><input className="form-control" required value={form.course_code} onChange={set('course_code')} /></Field></div>
              <div className="col-md-8"><Field label="Course name"><input className="form-control" required value={form.course_name} onChange={set('course_name')} /></Field></div>
              <div className="col-md-6"><Field label="Department"><select className="form-select" value={form.department} onChange={set('department')}>{[...new Set([form.department, ...DEPARTMENTS])].map((d) => <option key={d}>{d}</option>)}</select></Field></div>
              <div className="col-md-3"><Field label="Semester"><input type="number" min="1" max="12" className="form-control" value={form.semester} onChange={set('semester')} /></Field></div>
              <div className="col-md-3"><Field label="Credits"><input type="number" min="1" max="10" className="form-control" value={form.credits} onChange={set('credits')} /></Field></div>
            </div>
          </form>
        </Modal>
      )}
      {assign && <AssignFaculty course={assign} onClose={() => { setAssign(null); reload(); }} />}
    </>
  );
}

function AssignFaculty({ course, onClose }) {
  const toast = useToast();
  const faculty = useFetch(() => facultyApi.list({ limit: 100 }), []);
  const current = useFetch(() => coursesApi.list({ search: course.course_code, limit: 10, status: 'all' }), [course.id]);
  const [facultyId, setFacultyId] = useState('');
  const [year, setYear] = useState(currentAcademicYear());
  const assignments = current.data?.data?.find((c) => c.id === course.id)?.faculty_courses || [];

  const add = async () => {
    try { await coursesApi.assignFaculty(course.id, { faculty_id: facultyId, academic_year: year }); toast.success('Faculty assigned'); current.reload(); } catch (err) { toast.error(errorMessage(err)); }
  };
  const remove = async (a) => {
    try { await coursesApi.unassignFaculty(course.id, a.id); current.reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <Modal title={`Faculty for ${course.course_code}`} onClose={onClose} footer={<button type="button" className="btn btn-primary" onClick={onClose}>Done</button>}>
      <div className="row g-2 align-items-end mb-3">
        <div className="col-md-6"><Field label="Faculty member"><select className="form-select" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}><option value="">Choose</option>{faculty.data?.data?.filter((f) => f.is_active).map((f) => <option key={f.id} value={f.id}>{f.full_name} ({f.faculty_code})</option>)}</select></Field></div>
        <div className="col-md-3"><Field label="Academic year"><input className="form-control" value={year} onChange={(e) => setYear(e.target.value)} /></Field></div>
        <div className="col-md-3 mb-3"><button type="button" className="btn btn-primary w-100" disabled={!facultyId} onClick={add}>Assign</button></div>
      </div>
      <h3 className="fs-6">Current assignments</h3>
      {assignments.length ? (
        <ul className="list-group">{assignments.map((a) => <li key={a.id} className="list-group-item d-flex justify-content-between align-items-center">{a.faculty?.full_name} <span className="text-muted small">{a.academic_year}</span><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(a)}>Remove</button></li>)}</ul>
      ) : <p className="text-muted mb-0">No faculty assigned yet.</p>}
    </Modal>
  );
}
