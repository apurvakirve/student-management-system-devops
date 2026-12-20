import { PageHeader, StateBlock } from '../../components/ui';
import PersonalDetailsPanel, { DocumentsPanel } from '../../components/PersonalDetailsPanel';
import useFetch from '../../hooks/useFetch';
import { studentsApi } from '../../services/resources';
import { useAuth } from '../../context/AuthContext';

const Row = ({ label, value }) => (
  <div className="col-sm-6 col-lg-3 mb-3"><div className="text-muted small">{label}</div><div className="fw-semibold">{value || '-'}</div></div>
);

export default function StudentProfile() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => studentsApi.get(user.studentId), [user.studentId]);
  return (
    <>
      <PageHeader title="My profile" subtitle="Registration details are managed by the college office" />
      <StateBlock loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="panel mb-4"><div className="panel-head"><h2>Registration</h2></div><div className="panel-body"><div className="row">
              <Row label="PRN" value={data.prn} /><Row label="Full name" value={data.full_name} /><Row label="Email" value={data.email} /><Row label="Contact number" value={data.phone} />
              <Row label="Department" value={data.department} /><Row label="Academic year" value={data.academic_year} /><Row label="Semester" value={data.semester} /><Row label="Division" value={data.division} />
            </div></div></div>
            <PersonalDetailsPanel studentId={user.studentId} studentName={data.full_name} isAdmin={false} />
            <DocumentsPanel studentId={user.studentId} />
          </>
        )}
      </StateBlock>
    </>
  );
}
