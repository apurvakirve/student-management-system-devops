import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, StatCard, StateBlock } from '../../components/ui';
import { AttendanceIcon, CoursesIcon, ResultsIcon, StudentsIcon } from '../../components/Icons';
import useFetch from '../../hooks/useFetch';
import { announcementsApi, dashboardApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';

function SgpaTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">Semester {label}</div>
      <div className="chart-tooltip-val">Average: {payload[0].value}%</div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => dashboardApi.get('student'), []);
  const news = useFetch(() => announcementsApi.list({ limit: 3 }), []);
  const student = data?.profileSummary;
  const fullName = student
    ? [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ')
    : user.full_name;
  const performance = Object.entries(data?.semesterWisePerformance || {}).map(([label, stats]) => ({
    semester: label.replace('Semester ', ''),
    averagePercentage: stats.averagePercentage,
  }));
  const records = data?.academicResults || [];
  const averagePercentage = records.length
    ? (records.reduce((sum, record) => sum + Number(record.percentage || 0), 0) / records.length).toFixed(1)
    : '-';
  return (
    <>
      <PageHeader title={`Hello, ${fullName || 'student'}`} subtitle={`PRN ${student?.prn || user.prn || '-'} · ${student?.department || user.department || ''}, Semester ${student?.semester || user.semester || '-'}`} />
      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-6 col-md-3"><StatCard tone="blue" icon={<CoursesIcon size={22} />} label="Enrolled courses" value={data.enrolledCourseCount} /></div>
              <div className="col-6 col-md-3"><StatCard tone="indigo" icon={<StudentsIcon size={22} />} label="Academic records" value={records.length} /></div>
              <div className="col-6 col-md-3"><StatCard tone="amber" icon={<ResultsIcon size={22} />} label="Average marks" value={averagePercentage === '-' ? '-' : `${averagePercentage}%`} /></div>
              <div className="col-6 col-md-3"><StatCard tone="emerald" icon={<AttendanceIcon size={22} />} label="Current semester" value={student?.semester ?? '-'} /></div>
            </div>
            <div className="row g-4">
              <div className="col-lg-7">
                <div className="panel h-100">
                  <div className="panel-head">
                    <h2>SGPA by semester</h2>
                    <Link to="/student/results" className="small fw-semibold text-decoration-none">Full results →</Link>
                  </div>
                  <div className="panel-body" style={{ height: 280 }}>
                    {performance.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={performance} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                          <defs>
                            <linearGradient id="sgpaBarGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#6366f1" />
                              <stop offset="100%" stopColor="#2563eb" />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                          <XAxis
                            dataKey="semester"
                            tickFormatter={(v) => `Sem ${v}`}
                            axisLine={{ stroke: '#e2e8f0' }}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                          />
                          <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <Tooltip content={<SgpaTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.06)' }} />
                          <Bar dataKey="averagePercentage" name="Average percentage" fill="url(#sgpaBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={56} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <p className="text-muted">Your results will appear here once marks are published.</p>}
                  </div>
                </div>
              </div>
              <div className="col-lg-5">
                <div className="panel h-100">
                  <div className="panel-head">
                    <h2>Latest announcements</h2>
                    <Link to="/student/announcements" className="small fw-semibold text-decoration-none">View all →</Link>
                  </div>
                  <ul className="list-group list-group-flush">
                    {news.data?.data?.map((a) => (
                      <li key={a.id} className="list-group-item">
                        <div className="fw-semibold text-dark">{a.title}</div>
                        <div className="d-flex align-items-center gap-2 mt-1">
                          <span className="pill pill-neutral">{formatDate(a.created_at)}</span>
                        </div>
                      </li>
                    ))}
                    {!news.data?.data?.length && <li className="list-group-item text-muted">No announcements.</li>}
                  </ul>
                </div>
              </div>
            </div>
          </>
        )}
      </StateBlock>
    </>
  );
}
