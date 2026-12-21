import { Link } from 'react-router-dom';
import { PageHeader, StatCard, StateBlock } from '../../components/ui';
import { CoursesIcon, MarksIcon, StudentsIcon } from '../../components/Icons';
import useFetch from '../../hooks/useFetch';
import { dashboardApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

export default function FacultyDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => dashboardApi.get('faculty'), []);
  const courses = (data?.courseWiseStudents || []).map(({ course, students }) => ({
    ...course,
    studentCount: students.length,
  }));
  return (
    <>
      <PageHeader title={`Welcome, ${user.full_name || 'Faculty'}`} subtitle={`${user.faculty_code || ''} ${user.department ? `· ${user.department}` : ''}`} />
      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-6 col-md-4"><StatCard tone="blue" icon={<CoursesIcon size={22} />} label="Assigned courses" value={data.assignedCourseCount} /></div>
              <div className="col-6 col-md-4"><StatCard tone="emerald" icon={<StudentsIcon size={22} />} label="Students taught" value={data.assignedStudentCount} /></div>
              <div className="col-12 col-md-4"><StatCard tone="indigo" icon={<MarksIcon size={22} />} label="Department" value={user.department || '—'} /></div>
            </div>
            <div className="panel">
              <div className="panel-head">
                <h2>Your courses</h2>
                <Link to="/faculty/marks" className="btn btn-sm btn-primary">Enter marks</Link>
              </div>
              <StateBlock empty={!courses.length} emptyText="No courses are assigned to you yet. Ask the administrator.">
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>Code</th><th>Course</th><th>Semester</th><th>Students</th></tr></thead>
                    <tbody>
                      {courses.map((c) => (
                        <tr key={c.id}>
                          <td><span className="pill pill-prn">{c.course_code}</span></td>
                          <td className="fw-medium">{c.course_name}</td>
                          <td><span className="pill pill-sem">Sem {c.semester}</span></td>
                          <td><span className="pill pill-dept">{c.studentCount} enrolled</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </StateBlock>
            </div>
          </>
        )}
      </StateBlock>
    </>
  );
}
