import { useState } from 'react';
import { Modal, PageHeader, StateBlock, Field } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { announcementsApi } from '../../services/resources';
import { errorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/format';

export default function Announcements({ canPost }) {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => announcementsApi.list({ limit: 50 }), []);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', audience: 'all' });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await announcementsApi.create(form);
      toast.success('Announcement posted');
      setOpen(false);
      setForm({ title: '', message: '', audience: 'all' });
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async (a) => {
    if (!window.confirm(`Delete "${a.title}"?`)) return;
    try { await announcementsApi.remove(a.id); reload(); } catch (err) { toast.error(errorMessage(err)); }
  };

  return (
    <>
      <PageHeader title="Announcements" subtitle="Notices from the college office and faculty">
        {canPost && <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>New announcement</button>}
      </PageHeader>
      <StateBlock loading={loading} error={error} empty={!data?.data?.length} emptyText="No announcements yet." onRetry={reload}>
        {data?.data?.map((a) => (
          <article key={a.id} className="panel mb-3">
            <div className="panel-head">
              <h2>{a.title}</h2>
              <small className="text-muted">{a.author_name || 'Office'} on {formatDate(a.created_at)} for {a.audience === 'all' ? 'everyone' : `${a.audience}s`}</small>
            </div>
            <div className="panel-body d-flex justify-content-between gap-3">
              <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{a.message}</p>
              {canPost && <button type="button" className="btn btn-sm btn-outline-danger align-self-start" onClick={() => remove(a)}>Delete</button>}
            </div>
          </article>
        ))}
      </StateBlock>

      {open && (
        <Modal title="New announcement" onClose={() => setOpen(false)} footer={<><button type="button" className="btn btn-light" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" form="ann-form">Post announcement</button></>}>
          <form id="ann-form" onSubmit={submit}>
            <Field label="Title"><input className="form-control" required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Message"><textarea className="form-control" rows="5" required minLength={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
            <Field label="Who should see it"><select className="form-select" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}><option value="all">Everyone</option><option value="student">Students only</option><option value="faculty">Faculty only</option></select></Field>
          </form>
        </Modal>
      )}
    </>
  );
}
