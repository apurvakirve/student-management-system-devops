import { useEffect, useState } from 'react';
import { PageHeader, StateBlock, Field } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { attendanceApi, coursesApi, enrolmentsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const today = () => new Date().toISOString().slice(0, 10);

export default function FacultyAttendance() {
  const toast = useToast();
  const courses = useFetch(() => coursesApi.list({ limit: 100 }), []);
  const [courseId, setCourseId] = useState('');
  const [date, setDate] = useState(today());
  const sheet = useFetch(async () => {
    if (!courseId) return null;
    const [enrolments, attendance] = await Promise.all([
      enrolmentsApi.byCourse(courseId),
      attendanceApi.course(courseId, date),
    ]);
    const savedByStudent = Object.fromEntries(attendance.data.map((record) => [record.student_id, record]));
    return enrolments.data.filter((enrolment) => enrolment.status === 'enrolled').map((enrolment) => {
      const saved = savedByStudent[enrolment.student_id];
      return {
        student_id: enrolment.student_id,
        prn: enrolment.students?.prn,
        full_name: [enrolment.students?.first_name, enrolment.students?.last_name].filter(Boolean).join(' '),
        status: saved?.status || 'present',
      };
    });
  }, [courseId, date]);
  const [rows, setRows] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (sheet.data) setRows(sheet.data); }, [sheet.data]);

  const setStatus = (id, status) => setRows((rs) => rs.map((r) => (r.student_id === id ? { ...r, status } : r)));
  const markAll = (status) => setRows((rs) => rs.map((r) => ({ ...r, status })));

  const save = async () => {
    setSaving(true);
    try {
      const res = await attendanceApi.mark({ course_id: courseId, date, records: rows.map((r) => ({ student_id: r.student_id, course_id: courseId, date, status: r.status })) });
      toast.success(`Attendance saved for ${res.data.length} students`);
      sheet.reload();
    } catch (err) { toast.error(errorMessage(err)); } finally { setSaving(false); }
  };

  const present = rows.filter((r) => r.status === 'present').length;

  return (
    <>
      <PageHeader title="Attendance" subtitle="Mark the class register for one lecture" />
      <div className="panel mb-4"><div className="panel-body row g-3">
        <div className="col-md-7"><Field label="Course"><select className="form-select" value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose a course</option>{courses.data?.data?.map((c) => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}</select></Field></div>
        <div className="col-md-3"><Field label="Date"><input type="date" className="form-control" max={today()} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
      </div></div>

      {courseId && (
        <div className="panel">
          <div className="panel-head"><h2>{present} of {rows.length} present</h2>
            <div className="d-flex gap-2"><button type="button" className="btn btn-sm btn-outline-success" onClick={() => markAll('present')}>All present</button><button type="button" className="btn btn-sm btn-outline-danger" onClick={() => markAll('absent')}>All absent</button><button type="button" className="btn btn-sm btn-primary" disabled={saving || !rows.length} onClick={save}>{saving ? 'Saving...' : 'Save attendance'}</button></div>
          </div>
          <StateBlock loading={sheet.loading} error={sheet.error} empty={!rows.length} emptyText="No students are enrolled in this course." onRetry={sheet.reload}>
            <div className="table-wrap"><table className="table"><thead><tr><th>PRN</th><th>Name</th><th>Status</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.student_id}><td>{r.prn}</td><td>{r.full_name}</td>
                  <td><div className="btn-group attend-toggle" role="group" aria-label={`Attendance for ${r.full_name}`}>
                    <button type="button" className={`btn btn-sm ${r.status === 'present' ? 'btn-success' : 'btn-outline-success'}`} onClick={() => setStatus(r.student_id, 'present')}>Present</button>
                    <button type="button" className={`btn btn-sm ${r.status === 'absent' ? 'btn-danger' : 'btn-outline-danger'}`} onClick={() => setStatus(r.student_id, 'absent')}>Absent</button>
                  </div></td></tr>
              ))}</tbody></table></div>
          </StateBlock>
        </div>
      )}
    </>
  );
}
