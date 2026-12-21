import { PageHeader, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, enrolmentsApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

export default function StudentCourses() {
  const { user } = useAuth();
  const available = useFetch(() => coursesApi.list({ department: user.department }), [user.department]);
  const enrolled = useFetch(
    () => (user.studentId ? enrolmentsApi.byStudent(user.studentId) : Promise.reject(new Error('Student profile is not linked to this account.'))),
    [user.studentId]
  );

  const enrolmentRows = enrolled.data?.data || [];
  const enrolledCourseIds = new Set(enrolmentRows.filter((e) => e.status === 'enrolled').map((e) => e.course_id));
  const bySemester = enrolmentRows.filter((e) => e.status === 'enrolled').reduce((acc, e) => {
    (acc[e.semester] = acc[e.semester] || []).push(e);
    return acc;
  }, {});

  return (
    <>
      <PageHeader title="Courses" subtitle="What you are enrolled in, and what your department offers" />
      <div className="panel mb-4">
        <div className="panel-head"><h2>My enrolled courses</h2></div>
        <StateBlock loading={enrolled.loading} error={enrolled.error} empty={!Object.keys(bySemester).length} emptyText="You are not enrolled in any course yet. Contact the college office." onRetry={enrolled.reload}>
          {Object.keys(bySemester).sort((a, b) => a - b).map((sem) => (
            <div key={sem}>
              <div className="px-3 pt-3 fw-semibold">Semester {sem}</div>
              <div className="table-wrap"><table className="table"><thead><tr><th>Code</th><th>Course</th><th>Credits</th><th>Year</th><th>Status</th></tr></thead>
                <tbody>{bySemester[sem].map((e) => <tr key={e.id}><td><span className="pill pill-prn">{e.courses?.course_code}</span></td><td className="fw-medium">{e.courses?.course_name}</td><td>{e.courses?.credits}</td><td>{e.academic_year}</td><td><span className="pill pill-success">{e.status}</span></td></tr>)}</tbody></table></div>
            </div>
          ))}
        </StateBlock>
      </div>
      <div className="panel">
        <div className="panel-head"><h2>Courses offered by {user.department}</h2></div>
        <StateBlock loading={available.loading} error={available.error} empty={!available.data?.data?.length} emptyText="No courses are published for your department yet.">
          <div className="table-wrap"><table className="table"><thead><tr><th>Code</th><th>Course</th><th>Semester</th><th>Credits</th><th>Status</th><th /></tr></thead>
            <tbody>{available.data?.data?.map((c) => (
              <tr key={c.id}><td><span className="pill pill-prn">{c.course_code}</span></td><td className="fw-medium">{c.course_name}</td><td><span className="pill pill-sem">Sem {c.semester}</span></td><td>{c.credits}</td>
                <td>{c.status}</td>
                <td>{enrolledCourseIds.has(c.id) && <span className="pill pill-success"><span className="pill-dot" aria-hidden="true" />Enrolled</span>}</td></tr>
            ))}</tbody></table></div>
        </StateBlock>
      </div>
    </>
  );
}
