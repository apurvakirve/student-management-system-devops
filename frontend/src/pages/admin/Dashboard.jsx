import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, StatCard, StateBlock } from '../../components/ui';
import { CoursesIcon, EnrolmentsIcon, FacultyIcon, StudentsIcon } from '../../components/Icons';
import useFetch from '../../hooks/useFetch';
import { dashboardApi } from '../../services/resources';

const DEPT_LABELS = {
  'Computer Science': 'Comp. Sci.',
  'Information Technology': 'Info. Tech.',
};
const formatDeptTick = (dept) => DEPT_LABELS[dept] || (dept?.length > 14 ? `${dept.slice(0, 12)}…` : dept);

function DeptTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-label">{label}</div>
      <div className="chart-tooltip-val">{payload[0].value} students</div>
    </div>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => dashboardApi.get('admin'), []);
  const departments = Object.entries(data?.departmentWiseStudents || {}).map(([department, total]) => ({ department, total }));
  return (
    <>
      <PageHeader title="Dashboard" subtitle="College overview and department analytics" />
      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-6 col-lg-3"><StatCard tone="blue" icon={<StudentsIcon size={22} />} label="Students" value={data.totals.students} /></div>
              <div className="col-6 col-lg-3"><StatCard tone="indigo" icon={<FacultyIcon size={22} />} label="Faculty members" value={data.totals.faculty} /></div>
              <div className="col-6 col-lg-3"><StatCard tone="emerald" icon={<CoursesIcon size={22} />} label="Courses" value={data.totals.courses} /></div>
              <div className="col-6 col-lg-3"><StatCard tone="amber" icon={<EnrolmentsIcon size={22} />} label="Enrolments" value={data.totals.enrolments} /></div>
            </div>
            <div className="row g-4">
              <div className="col-lg-7">
                <div className="panel h-100">
                  <div className="panel-head">
                    <h2>Students by department</h2>
                    <span className="pill pill-primary">{departments.length} departments</span>
                  </div>
                  <div className="panel-body" style={{ height: 320 }}>
                    {departments.length ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={departments} margin={{ top: 12, right: 16, left: 16, bottom: 14 }}>
                          <defs>
                            <linearGradient id="deptBarGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#3b82f6" />
                              <stop offset="100%" stopColor="#1d4ed8" />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" vertical={false} />
                          <XAxis
                            dataKey="department"
                            interval={0}
                            tickFormatter={formatDeptTick}
                            angle={-20}
                            textAnchor="end"
                            height={58}
                            axisLine={{ stroke: '#e2e8f0' }}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: '#475569', fontWeight: 500 }}
                          />
                          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                          <Tooltip content={<DeptTooltip />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                          <Bar dataKey="total" name="Students" fill="url(#deptBarGrad)" radius={[8, 8, 0, 0]} maxBarSize={48} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <p className="text-muted">Register students to see the department split.</p>}
                  </div>
                </div>
              </div>
              <div className="col-lg-5">
                <div className="panel h-100">
                  <div className="panel-head"><h2>Academic performance</h2></div>
                  <div className="panel-body">
                    <p className="mb-3">Average percentage: <strong>{data.academicPerformance.averagePercentage}%</strong></p>
                    <p className="text-muted small">Records analyzed: {data.academicPerformance.totalRecords}</p>
                    {Object.entries(data.academicPerformance.gradeDistribution).length ? (
                      <div className="d-flex flex-wrap gap-2">
                        {Object.entries(data.academicPerformance.gradeDistribution).map(([grade, count]) => (
                          <span className="pill pill-primary" key={grade}>{grade}: {count}</span>
                        ))}
                      </div>
                    ) : <p className="text-muted mb-0">No academic records yet.</p>}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </StateBlock>
    </>
  );
}
