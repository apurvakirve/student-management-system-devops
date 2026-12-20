import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Field, GradeBadge, Modal, PageHeader, Pagination, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, recordsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { toNumberOrNull } from '../../utils/format';

export default function AdminRecords() {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [filters, setFilters] = useState({ course_id: '', semester: '', academic_year: '' });
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => recordsApi.list({ ...filters, page, limit: 15 }), [filters.course_id, filters.semester, filters.academic_year, page]);
  const [edit, setEdit] = useState(null);
  const [marks, setMarks] = useState({ internal: '', external: '' });

  const setF = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1); };
  const open = (r) => { setEdit(r); setMarks({ internal: r.internal_marks ?? '', external: r.external_marks ?? '' }); };

  const save = async (e) => {
    e.preventDefault();
    try {
      await recordsApi.update(edit.id, { internal_marks: toNumberOrNull(marks.internal), external_marks: toNumberOrNull(marks.external) });
      toast.success('Marks updated');
      setEdit(null);
      reload();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Academic records" subtitle="All marks and grades across courses">
        <Link to="/admin/marks" className="btn btn-primary">Open marks entry</Link>
      </PageHeader>
      <div className="panel">
        <div className="panel-head"><div className="d-flex gap-2 flex-wrap">
          <select className="form-select" aria-label="Course" value={filters.course_id} onChange={setF('course_id')}><option value="">All courses</option>{courses.data?.data?.map((c) => <option key={c.id} value={c.id}>{c.course_code}</option>)}</select>
          <select className="form-select" aria-label="Semester" value={filters.semester} onChange={setF('semester')}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}</select>
          <input className="form-control" style={{ width: 130 }} placeholder="Year e.g. 2025-26" aria-label="Academic year" value={filters.academic_year} onChange={setF('academic_year')} />
        </div></div>
        <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No academic records found." onRetry={reload}>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>PRN</th><th>Student</th><th>Course</th><th>Sem</th><th>Internal</th><th>Exam</th><th>Total</th><th>Grade</th><th /></tr></thead>
            <tbody>{data?.data?.map((r) => (
              <tr key={r.id}><td><span className="pill pill-prn">{r.students?.prn}</span></td><td><Link className="fw-medium text-decoration-none" to={`/admin/students/${r.student_id}`}>{r.students?.full_name}</Link></td><td><span className="pill pill-dept">{r.courses?.course_code}</span></td><td><span className="pill pill-sem">Sem {r.semester}</span></td>
                <td>{r.internal_marks ?? '-'}</td><td>{r.external_marks ?? '-'}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td>
                <td className="text-end"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => open(r)}>Edit</button></td></tr>
            ))}</tbody>
          </table></div>
          <Pagination pagination={data?.pagination} onPage={setPage} />
        </StateBlock>
      </div>
      {edit && (
        <Modal title={`Edit marks - ${edit.students?.full_name}`} onClose={() => setEdit(null)} footer={<><button type="button" className="btn btn-light" onClick={() => setEdit(null)}>Cancel</button><button type="submit" className="btn btn-primary" form="mark-form">Save marks</button></>}>
          <form id="mark-form" onSubmit={save}>
            <p className="text-muted">{edit.courses?.course_code} {edit.courses?.course_name}, {edit.academic_year}</p>
            <div className="row">
              <div className="col-6"><Field label="Internal (max 40)"><input type="number" min="0" max="40" step="0.5" className="form-control" value={marks.internal} onChange={(e) => setMarks({ ...marks, internal: e.target.value })} /></Field></div>
              <div className="col-6"><Field label="Examination (max 60)"><input type="number" min="0" max="60" step="0.5" className="form-control" value={marks.external} onChange={(e) => setMarks({ ...marks, external: e.target.value })} /></Field></div>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
