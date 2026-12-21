import { useState } from 'react';
import { PageHeader, StateBlock, StatCard, GradeBadge, Field } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, reportsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear } from '../../utils/format';
import { studentName } from '../../utils/format';

export default function CourseReports({ admin }) {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [courseId, setCourseId] = useState('');
  const [year, setYear] = useState(currentAcademicYear());
  const report = useFetch(() => (courseId ? reportsApi.course(courseId) : Promise.resolve(null)), [courseId]);
  const rows = (report.data?.data || []).filter((record) => !year || record.academic_year === year);
  const totals = rows.map((record) => Number(record.total_marks || 0));
  const distribution = rows.reduce((counts, record) => {
    if (record.grade) counts[record.grade] = (counts[record.grade] || 0) + 1;
    return counts;
  }, {});
  const average = totals.length ? (totals.reduce((sum, total) => sum + total, 0) / totals.length).toFixed(1) : '-';
  const passCount = rows.filter((record) => record.grade && record.grade !== 'F').length;
  const passPercentage = rows.length ? `${Math.round((passCount / rows.length) * 100)}%` : '-';
  const selectedCourse = courses.data?.data?.find((course) => course.id === courseId);

  return (
    <>
      <PageHeader title="Course reports" subtitle="Marks, grade spread and pass rate for one course">
      </PageHeader>

      <div className="panel mb-4"><div className="panel-body row g-3">
        <div className="col-md-7"><Field label="Course"><select className="form-select" value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose a course</option>{courses.data?.data?.map((c) => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}</select></Field></div>
        <div className="col-md-3"><Field label="Academic year"><input className="form-control" value={year} onChange={(e) => setYear(e.target.value)} /></Field></div>
      </div></div>

      {courseId && (
        <StateBlock loading={report.loading} error={report.error} onRetry={report.reload}>
          {report.data && (
            <>
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3"><StatCard label="Students with records" value={rows.length} /></div>
                <div className="col-6 col-md-3"><StatCard label="Average total marks" value={average} /></div>
                <div className="col-6 col-md-3"><StatCard label="Highest / lowest" value={totals.length ? `${Math.max(...totals)} / ${Math.min(...totals)}` : '-'} /></div>
                <div className="col-6 col-md-3"><StatCard accent label="Pass percentage" value={passPercentage} /></div>
              </div>
              <div className="panel">
                <div className="panel-head"><h2>{selectedCourse?.course_code} - {selectedCourse?.course_name}</h2><small className="text-muted">{Object.entries(distribution).map(([g, n]) => `${g}: ${n}`).join('   ') || 'No grades yet'}</small></div>
                <StateBlock empty={!rows.length} emptyText="No marks entered for this course and academic year.">
                  <div className="table-wrap"><table className="table">
                    <thead><tr><th>PRN</th><th>Name</th><th>Internal</th><th>Examination</th><th>Total</th><th>Grade</th></tr></thead>
                    <tbody>{rows.map((r) => <tr key={r.id}><td>{r.students?.prn}</td><td>{studentName(r.students)}</td><td>{r.internal_marks ?? '-'}</td><td>{r.external_marks ?? '-'}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody>
                  </table></div>
                </StateBlock>
              </div>
            </>
          )}
        </StateBlock>
      )}
      {admin && <SemesterReport toast={toast} />}
    </>
  );
}

function SemesterReport({ toast }) {
  const [semester, setSemester] = useState('');
  const [rows, setRows] = useState(null);
  const run = async () => {
    try { setRows((await reportsApi.semester({ semester })).data); } catch (err) { toast.error(errorMessage(err)); }
  };
  return (
    <div className="panel mt-4">
      <div className="panel-head"><h2>Semester performance</h2></div>
      <div className="panel-body">
        <div className="row g-3 align-items-end">
          <div className="col-md-3"><Field label="Semester"><input type="number" min="1" max="8" className="form-control" value={semester} onChange={(e) => setSemester(e.target.value)} /></Field></div>
          <div className="col-md-3 mb-3"><button type="button" className="btn btn-primary" disabled={!semester} onClick={run}>Show</button></div>
        </div>
        {rows && (rows.length ? (
          <div className="table-wrap"><table className="table"><thead><tr><th>PRN</th><th>Name</th><th>Course</th><th>Academic year</th><th>Total</th><th>Grade</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id}><td>{r.students?.prn}</td><td>{studentName(r.students)}</td><td>{r.courses?.course_code} {r.courses?.course_name}</td><td>{r.academic_year}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody></table></div>
        ) : <p className="text-muted mb-0">No results found for these filters.</p>)}
      </div>
    </div>
  );
}
