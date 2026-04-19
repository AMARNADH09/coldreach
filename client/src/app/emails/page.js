'use client';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import { StatusBadge, formatDate, EmptyState, LoadingSpinner } from '@/components/UIComponents';
import api from '@/lib/api';

function EmailsContent() {
  const [data, setData] = useState({ emails: [], total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: '', company: '', campaignId: '' });
  const [campaigns, setCampaigns] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);

  const loadEmails = () => {
    const params = { page, limit: 30 };
    if (filters.status) params.status = filters.status;
    if (filters.company) params.company = filters.company;
    if (filters.campaignId) params.campaignId = filters.campaignId;
    api.getEmails(params).then(setData).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => {
    api.getCampaigns().then(setCampaigns).catch(() => {});
  }, []);

  useEffect(() => { setLoading(true); loadEmails(); }, [page, filters]);

  const viewDetail = async (id) => {
    try {
      const email = await api.getEmail(id);
      setSelectedEmail(email);
    } catch (err) { console.error(err); }
  };

  if (loading && !data.emails.length) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Email Log</h1>
          <p className="page-subtitle">{data.total} total emails tracked</p>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select className="form-select" value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}>
          <option value="">All Statuses</option>
          {['PENDING', 'QUEUED', 'SENT', 'OPENED', 'REPLIED', 'FAILED', 'BOUNCED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="form-select" value={filters.campaignId} onChange={(e) => { setFilters({ ...filters, campaignId: e.target.value }); setPage(1); }}>
          <option value="">All Campaigns</option>
          {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="form-input" placeholder="Filter by company..." value={filters.company}
          onChange={(e) => setFilters({ ...filters, company: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && (setPage(1), loadEmails())}
          style={{ width: 'auto', minWidth: '200px' }} />
        {(filters.status || filters.company || filters.campaignId) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setFilters({ status: '', company: '', campaignId: '' }); setPage(1); }}>Clear Filters</button>
        )}
      </div>

      {/* Email Table */}
      <div className="table-container">
        {data.emails.length === 0 ? (
          <EmptyState icon="📧" title="No emails found" description="Adjust your filters or start a campaign" />
        ) : (
          <>
            <table>
              <thead>
                <tr><th>Recipient</th><th>Subject</th><th>Campaign</th><th>Type</th><th>Status</th><th>Sent</th><th></th></tr>
              </thead>
              <tbody>
                {data.emails.map((e) => (
                  <tr key={e.id} style={{ cursor: 'pointer' }} onClick={() => viewDetail(e.id)}>
                    <td>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.88rem' }}>{e.contact?.name || '—'}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{e.contact?.email}</div>
                    </td>
                    <td style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.subject}</td>
                    <td style={{ fontSize: '0.82rem' }}>{e.campaign?.name || '—'}</td>
                    <td>
                      <span className={`badge ${e.followUpNumber > 0 ? 'badge-follow-up' : 'badge-sent'}`} style={{ fontSize: '0.72rem' }}>
                        {e.followUpNumber > 0 ? `Follow-up ${e.followUpNumber}` : 'Initial'}
                      </span>
                    </td>
                    <td><StatusBadge status={e.status} /></td>
                    <td style={{ fontSize: '0.82rem' }}>{formatDate(e.sentAt)}</td>
                    <td><button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }}>→</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '16px' }}>
                <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
                <span style={{ padding: '6px 12px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Page {page} of {data.totalPages}</span>
                <button className="btn btn-ghost btn-sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next →</button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Email Detail Panel */}
      {selectedEmail && (
        <div className="modal-overlay" onClick={() => setSelectedEmail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h3>Email Details</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedEmail(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>To</div>
                  <div style={{ fontWeight: 500 }}>{selectedEmail.contact?.name || '—'}</div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--accent-secondary)' }}>{selectedEmail.contact?.email}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Status</div>
                  <StatusBadge status={selectedEmail.status} />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px' }}>Subject</div>
                <div style={{ fontWeight: 600 }}>{selectedEmail.subject}</div>
              </div>

              {/* Timeline */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '12px' }}>Timeline</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    { label: 'Sent', time: selectedEmail.sentAt, icon: '📤' },
                    { label: 'Delivered', time: selectedEmail.deliveredAt, icon: '✅' },
                    { label: 'Opened', time: selectedEmail.openedAt, icon: '👁️' },
                    { label: 'Replied', time: selectedEmail.repliedAt, icon: '💬' },
                  ].map((item) => (
                    <div key={item.label} style={{
                      padding: '10px', borderRadius: 'var(--radius-sm)', textAlign: 'center',
                      background: item.time ? 'var(--success-bg)' : 'var(--bg-input)',
                      border: `1px solid ${item.time ? 'rgba(16,185,129,0.2)' : 'var(--border)'}`
                    }}>
                      <div style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{item.icon}</div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600 }}>{item.label}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{item.time ? formatDate(item.time) : '—'}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Events */}
              {selectedEmail.events?.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '8px' }}>Event Log</div>
                  <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                    {selectedEmail.events.map((ev) => (
                      <div key={ev.id} style={{ display: 'flex', gap: '12px', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: '0.82rem' }}>
                        <span style={{ color: 'var(--text-muted)', minWidth: '130px' }}>{formatDate(ev.timestamp)}</span>
                        <StatusBadge status={ev.type} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EmailsPage() {
  return <AuthProvider><EmailsPageInner /></AuthProvider>;
}
function EmailsPageInner() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) { if (typeof window !== 'undefined') window.location.href = '/'; return null; }
  return <div className="app-layout"><Sidebar /><main className="main-content"><EmailsContent /></main></div>;
}
