import { useEffect } from 'react';
import { initials } from '../utils/format';

export const Spinner = () => (
  <div className="d-flex justify-content-center py-5">
    <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading</span></div>
  </div>
);

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      <div className="d-flex gap-2 flex-wrap">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, accent, tone, icon }) {
  const resolvedTone = tone || (accent ? 'amber' : 'blue');
  return (
    <div className={`stat stat-${resolvedTone}`}>
      {icon && <div className="stat-icon">{icon}</div>}
      <div className="stat-meta">
        <div className="value">{value ?? '-'}</div>
        <div className="label">{label}</div>
      </div>
    </div>
  );
}

// Handles loading / error / empty states so pages stay small
export function StateBlock({ loading, error, empty, emptyText = 'Nothing to show yet.', onRetry, children }) {
  if (loading) return <Spinner />;
  if (error) {
    return (
      <div className="alert alert-danger d-flex justify-content-between align-items-center m-3">
        <span>{error}</span>
        {onRetry && <button type="button" className="btn btn-sm btn-outline-danger" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  if (empty) return <p className="text-muted text-center py-5 mb-0">{emptyText}</p>;
  return children;
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;
  return (
    <div className="d-flex justify-content-between align-items-center p-3 border-top flex-wrap gap-2">
      <small className="text-muted">{total} records, page {page} of {totalPages}</small>
      <div className="btn-group">
        <button type="button" className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button type="button" className="btn btn-sm btn-outline-secondary" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop-lite">
      <button
        type="button"
        aria-label="Close modal"
        className="border-0 bg-transparent p-0"
        style={{ position: 'fixed', inset: 0 }}
        onClick={onClose}
      />
      <div className={`modal-card ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} style={{ position: 'relative', zIndex: 1 }}>
        <header><h2>{title}</h2><button type="button" className="btn-close" aria-label="Close" onClick={onClose} /></header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

export const ActiveBadge = ({ active }) => (
  <span className={`pill ${active ? 'pill-success' : 'pill-neutral'}`}>
    <span className="pill-dot" aria-hidden="true" />
    {active ? 'Active' : 'Inactive'}
  </span>
);

const gradePillClass = (g) => {
  if (!g) return 'pill-neutral';
  if (g === 'F') return 'pill-danger';
  if (g === 'O' || g === 'A+') return 'pill-success';
  if (g === 'A' || g === 'B+') return 'pill-primary';
  return 'pill-warning';
};

export const GradeBadge = ({ grade }) => (
  <span className={`pill ${gradePillClass(grade)}`}>{grade || 'Pending'}</span>
);

export const Avatar = ({ name, src, large, small }) =>
  src ? (
    <img className={`avatar ${large ? 'lg' : small ? 'sm' : ''}`} src={src} alt={name} />
  ) : (
    <span className={`avatar ${large ? 'lg' : small ? 'sm' : ''}`} aria-hidden="true">{initials(name)}</span>
  );

export const Field = ({ label, children, hint, error }) => (
  <div className="mb-3">
    <label className="form-label">{label}</label>
    {children}
    {error ? <div className="invalid-feedback d-block">{error}</div> : hint && <div className="form-text">{hint}</div>}
  </div>
);
