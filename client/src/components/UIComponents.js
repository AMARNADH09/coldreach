'use client';

export function StatusBadge({ status }) {
  const statusMap = {
    PENDING: 'pending', QUEUED: 'queued', SENDING: 'queued',
    SENT: 'sent', DELIVERED: 'sent', OPENED: 'opened',
    REPLIED: 'replied', BOUNCED: 'failed', FAILED: 'failed',
    DRAFT: 'pending', SCHEDULED: 'queued', RUNNING: 'sent',
    PAUSED: 'opened', COMPLETED: 'replied',
  };
  const cls = statusMap[status] || 'pending';

  return (
    <span className={`badge badge-${cls}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <h3>{title}</h3>
      <p style={{ marginBottom: action ? '20px' : 0 }}>{description}</p>
      {action}
    </div>
  );
}

export function LoadingSpinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
      <div className="spinner" style={{ width: '36px', height: '36px', borderWidth: '3px' }} />
    </div>
  );
}

export function Toast({ message, type = 'info', onClose }) {
  return (
    <div className={`toast toast-${type}`}>
      <span>{type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️'}</span>
      <span style={{ flex: 1, fontSize: '0.9rem' }}>{message}</span>
      <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '2px 6px' }}>✕</button>
    </div>
  );
}
