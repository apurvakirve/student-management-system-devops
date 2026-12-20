import { GradeBadge, PageHeader, StatCard, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { recordsApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

export default function StudentResults() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => recordsApi.byStudent(user.studentId), [user.studentId]);
  return (
    <>
      <PageHeader title="Results" subtitle="Internal and examination marks, grades and GPA">
        <button type="button" className="btn btn-outline-primary" onClick={() => window.print()}>Print results</button>
      </PageHeader>
      <StateBlock loading={loading} error={error} empty={data && !data.semesters.length} emptyText="No results are published yet." onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4"><div className="col-6 col-md-3"><StatCard accent label="Cumulative GPA (10 point scale)" value={data.cgpa ?? '-'} /></div><div className="col-6 col-md-3"><StatCard label="Courses graded" value={data.records.length} /></div></div>
            {data.semesters.map((s) => (
              <div className="panel mb-4" key={s.semester}>
                <div className="panel-head"><h2>Semester {s.semester}</h2><strong>SGPA {s.sgpa ?? '-'}</strong></div>
                <div className="table-wrap"><table className="table"><thead><tr><th>Code</th><th>Course</th><th>Credits</th><th>Internal</th><th>Examination</th><th>Total</th><th>Grade</th></tr></thead>
                  <tbody>{s.records.map((r) => <tr key={r.id}><td><span className="pill pill-prn">{r.courses?.course_code}</span></td><td className="fw-medium">{r.courses?.course_name}</td><td>{r.courses?.credits}</td><td>{r.internal_marks}</td><td>{r.external_marks}</td><td className="fw-semibold">{r.total_marks}</td><td><GradeBadge grade={r.grade} /></td></tr>)}</tbody></table></div>
              </div>
            ))}
          </>
        )}
      </StateBlock>
    </>
  );
}
