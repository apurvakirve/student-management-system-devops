import { PageHeader, StatCard, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { attendanceApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

export default function StudentAttendance() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(
    () => (user.studentId ? attendanceApi.student(user.studentId) : Promise.reject(new Error('Student profile is not linked to this account.'))),
    [user.studentId]
  );
  const entries = data?.data || [];
  const grouped = Object.values(entries.reduce((courses, entry) => {
    const key = entry.course_id;
    if (!courses[key]) {
      courses[key] = { course: entry.courses, total: 0, present: 0, percentage: 0 };
    }
    courses[key].total += 1;
    if (entry.status === 'present') courses[key].present += 1;
    courses[key].percentage = Math.round((courses[key].present / courses[key].total) * 100);
    return courses;
  }, {}));
  const overall = entries.length
    ? Math.round((entries.filter((entry) => entry.status === 'present').length / entries.length) * 100)
    : null;
  return (
    <>
      <PageHeader title="Attendance" subtitle="Lectures attended per course" />
      <StateBlock loading={loading} error={error} empty={data && !entries.length} emptyText="No attendance has been recorded yet." onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4"><div className="col-6 col-md-3"><StatCard accent label="Overall attendance" value={overall === null ? '-' : `${overall}%`} /></div></div>
            <div className="panel"><div className="table-wrap"><table className="table"><thead><tr><th>Course</th><th>Lectures</th><th>Present</th><th style={{ minWidth: 200 }}>Attendance</th></tr></thead>
              <tbody>{grouped.map((a) => (
                <tr key={a.course?.id}><td>{a.course?.course_code} {a.course?.course_name}</td><td>{a.total}</td><td>{a.present}</td>
                  <td><div className="d-flex align-items-center gap-2"><div className="progress flex-grow-1" style={{ height: 8 }}><div className={`progress-bar ${a.percentage < 75 ? 'bg-danger' : 'bg-success'}`} style={{ width: `${a.percentage}%` }} /></div><span>{a.percentage}%</span></div>{a.percentage < 75 && <small className="text-danger">Below 75% requirement</small>}</td></tr>
              ))}</tbody></table></div></div>
          </>
        )}
      </StateBlock>
    </>
  );
}
