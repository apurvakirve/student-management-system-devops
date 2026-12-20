import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, PageHeader, StateBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { coursesApi, enrolmentsApi, studentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';

export default function FacultyCourses() {
  const { data, loading, error, reload } = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [openId, setOpenId] = useState(null);
  const [students, setStudents] = useState({ loading: false, rows: [], error: '' });
  const [profile, setProfile] = useState(null);

  const toggle = async (c) => {
    if (openId === c.id) return setOpenId(null);
    setOpenId(c.id);
    setStudents({ loading: true, rows: [], error: '' });
    try { setStudents({ loading: false, rows: (await enrolmentsApi.byCourse(c.id)).data, error: '' }); } catch (e) { setStudents({ loading: false, rows: [], error: errorMessage(e) }); }
    return null;
  };

  const view = async (id) => {
    try { setProfile(await studentsApi.get(id)); } catch (e) { setProfile({ error: errorMessage(e) }); }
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
                <div className="table-wrap"><table className="table"><thead><tr><th>PRN</th><th>Name</th><th>Division</th><th>Year</th><th /></tr></thead>
                  <tbody>{students.rows.map((e) => <tr key={e.id}><td>{e.students?.prn}</td><td>{e.students?.full_name}</td><td>{e.students?.division || '-'}</td><td>{e.academic_year}</td><td className="text-end"><button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => view(e.student_id)}>Details</button></td></tr>)}</tbody></table></div>
              </StateBlock>
            )}
          </div>
        ))}
      </StateBlock>

      {profile && (
        <div className="modal-backdrop-lite">
          <button
            type="button"
            aria-label="Close modal"
            className="border-0 bg-transparent p-0"
            style={{ position: 'fixed', inset: 0 }}
            onClick={() => setProfile(null)}
          />
          <div className="modal-card" role="dialog" aria-modal="true" style={{ position: 'relative', zIndex: 1 }}>
            <header><h2>Student details</h2><button type="button" className="btn-close" aria-label="Close" onClick={() => setProfile(null)} /></header>
            <div className="body">
              {profile.error ? <div className="alert alert-danger mb-0">{profile.error}</div> : (
                <div className="d-flex gap-3 align-items-center">
                  <Avatar large name={profile.full_name} src={profile.personal_details?.profile_photo_url} />
                  <div><h3 className="fs-5 mb-1">{profile.full_name}</h3><div>PRN {profile.prn}</div><div>{profile.department}, Sem {profile.semester}, Div {profile.division || '-'}</div><div>{profile.email}</div><div className="text-muted small mt-1">Faculty can see only the contact details needed for teaching.</div></div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
