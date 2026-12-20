import { PageHeader, StatCard, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { attendanceApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

export default function StudentAttendance() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => attendanceApi.student(user.studentId), [user.studentId]);
  return (
    <>
      <PageHeader title="Attendance" subtitle="Lectures attended per course" />
      <StateBlock loading={loading} error={error} empty={data && !data.data.length} emptyText="No attendance has been recorded yet." onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4"><div className="col-6 col-md-3"><StatCard accent label="Overall attendance" value={data.overall === null ? '-' : `${data.overall}%`} /></div></div>
            <div className="panel"><div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Lectures</th><th>Present</th><th style={{ minWidth: 200 }}>Attendance</th></tr></thead>
              <tbody>{data.data.map((a) => (
                <tr key={a.course.id}><td>{a.course.course_code} {a.course.course_name}</td><td>{a.total}</td><td>{a.present}</td>
                  <td><div className="d-flex align-items-center gap-2"><div className="progress flex-grow-1" style={{ height: 8 }}><div className={`progress-bar ${a.percentage < 75 ? 'bg-danger' : 'bg-success'}`} style={{ width: `${a.percentage}%` }} /></div><span>{a.percentage}%</span></div>{a.percentage < 75 && <small className="text-danger">Below 75% requirement</small>}</td></tr>
              ))}</tbody></table></div></div>
          </>
        )}
      </StateBlock>
    </>
  );
}
