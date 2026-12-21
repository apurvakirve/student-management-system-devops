import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, enrolmentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { studentName } from '../../utils/format';

export default function FacultyCourses() {
  const { data, loading, error, reload } = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [openId, setOpenId] = useState(null);
  const [students, setStudents] = useState({ loading: false, rows: [], error: '' });

  const toggle = async (c) => {
    if (openId === c.id) return setOpenId(null);
    setOpenId(c.id);
    setStudents({ loading: true, rows: [], error: '' });
    try { setStudents({ loading: false, rows: (await enrolmentsApi.byCourse(c.id)).data.filter((enrolment) => enrolment.status === 'enrolled'), error: '' }); } catch (e) { setStudents({ loading: false, rows: [], error: errorMessage(e) }); }
    return null;
  };

  return (
    <>
      <PageHeader title="My courses" subtitle="Courses assigned to you and the students enrolled in them" />
      <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No courses are assigned to you yet." onRetry={reload}>
        {data?.data?.map((c) => (
          <div key={c.id} className="panel mb-3">
            <div className="panel-head">
              <div><h2>{c.course_code} - {c.course_name}</h2><small className="text-muted">Semester {c.semester}, {c.credits} credits, {c.department}</small></div>
              <div className="d-flex gap-2"><Link to="/faculty/attendance" className="btn btn-sm btn-outline-primary">Attendance</Link><button type="button" className="btn btn-sm btn-primary" onClick={() => toggle(c)}>{openId === c.id ? 'Hide students' : 'View students'}</button></div>
            </div>
            {openId === c.id && (
              <StateBlock loading={students.loading} error={students.error} empty={!students.rows.length} emptyText="No students enrolled yet.">
                <div className="table-wrap"><table className="table"><thead><tr><th>PRN</th><th>Name</th><th>Semester</th><th>Year</th></tr></thead>
                  <tbody>{students.rows.map((e) => <tr key={e.id}><td>{e.students?.prn}</td><td>{studentName(e.students)}</td><td>{e.semester}</td><td>{e.academic_year}</td></tr>)}</tbody></table></div>
              </StateBlock>
            )}
          </div>
        ))}
      </StateBlock>

    </>
  );
}
