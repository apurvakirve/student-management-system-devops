import { useState } from 'react';
import { PageHeader, StateBlock, StatCard, GradeBadge, Field } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, download, reportsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { currentAcademicYear } from '../../utils/format';
import { DEPARTMENTS } from '../../utils/constants';

export default function CourseReports({ admin }) {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [courseId, setCourseId] = useState('');
  const [year, setYear] = useState(currentAcademicYear());
  const report = useFetch(() => (courseId ? reportsApi.course(courseId, { academic_year: year }) : Promise.resolve(null)), [courseId, year]);

  const exportCsv = async () => {
    try { await download(`/reports/course/${courseId}`, { academic_year: year, format: 'csv' }, 'course-report.csv'); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Course reports" subtitle="Marks, grade spread and pass rate for one course">
        {courseId && <button type="button" className="btn btn-outline-primary" onClick={exportCsv}>Download CSV</button>}
        {admin && <button type="button" className="btn btn-outline-primary" onClick={() => download('/reports/students', {}, 'students.csv').catch((e) => toast.error(errorMessage(e)))}>Export all students</button>}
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
                <div className="col-6 col-md-3"><StatCard label="Students with records" value={report.data.stats.students} /></div>
                <div className="col-6 col-md-3"><StatCard label={`Average (of ${report.data.stats.maxMarks})`} value={report.data.stats.average} /></div>
                <div className="col-6 col-md-3"><StatCard label="Highest / lowest" value={report.data.stats.highest === null ? '-' : `${report.data.stats.highest} / ${report.data.stats.lowest}`} /></div>
                <div className="col-6 col-md-3"><StatCard accent label="Pass percentage" value={report.data.stats.passPercentage === null ? '-' : `${report.data.stats.passPercentage}%`} /></div>
              </div>
              <div className="panel">
                <div className="panel-head"><h2>{report.data.course.course_code} - {report.data.course.course_name}</h2><small className="text-muted">{Object.entries(report.data.stats.distribution).map(([g, n]) => `${g}: ${n}`).join('   ') || 'No grades yet'}</small></div>
                <StateBlock empty={!report.data.records.length} emptyText="No marks entered for this course and academic year.">
                  <div className="table-wrap"><table className="table">
                    <thead><tr><th>PRN</th><th>Name</th><th>Internal</th><th>Examination</th><th>Total</th><th>Grade</th></tr></thead>
                    <tbody>{report.data.records.map((r) => <tr key={r.id}><td>{r.students?.prn}</td><td>{r.students?.full_name}</td><td>{r.internal_marks ?? '-'}</td><td>{r.external_marks ?? '-'}</td><td>{r.total_marks ?? '-'}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody>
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
  const [filters, setFilters] = useState({ semester: '', academic_year: currentAcademicYear(), department: '' });
  const [rows, setRows] = useState(null);
  const run = async () => {
    try { setRows((await reportsApi.semester(filters)).data); } catch (err) { toast.error(errorMessage(err)); }
  };
  return (
    <div className="panel mt-4">
      <div className="panel-head"><h2>Semester performance</h2></div>
      <div className="panel-body">
        <div className="row g-3 align-items-end">
          <div className="col-md-2"><Field label="Semester"><input type="number" min="1" max="12" className="form-control" value={filters.semester} onChange={(e) => setFilters({ ...filters, semester: e.target.value })} /></Field></div>
          <div className="col-md-3"><Field label="Academic year"><input className="form-control" value={filters.academic_year} onChange={(e) => setFilters({ ...filters, academic_year: e.target.value })} /></Field></div>
          <div className="col-md-4"><Field label="Department"><select className="form-select" value={filters.department} onChange={(e) => setFilters({ ...filters, department: e.target.value })}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></Field></div>
          <div className="col-md-3 mb-3 d-flex gap-2"><button type="button" className="btn btn-primary" disabled={!filters.semester} onClick={run}>Show</button>{rows && <button type="button" className="btn btn-outline-primary" onClick={() => download('/reports/semester', { ...filters, format: 'csv' }, 'semester-performance.csv')}>CSV</button>}</div>
        </div>
        {rows && (rows.length ? (
          <div className="table-wrap"><table className="table"><thead><tr><th>Rank</th><th>PRN</th><th>Name</th><th>Department</th><th>Subjects</th><th>SGPA</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={r.prn}><td>{i + 1}</td><td>{r.prn}</td><td>{r.full_name}</td><td>{r.department}</td><td>{r.subjects}</td><td><strong>{r.sgpa ?? '-'}</strong></td></tr>)}</tbody></table></div>
        ) : <p className="text-muted mb-0">No results found for these filters.</p>)}
      </div>
    </div>
  );
}
