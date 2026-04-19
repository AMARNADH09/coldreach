'use client';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import { StatusBadge, formatDate, Modal, EmptyState, LoadingSpinner } from '@/components/UIComponents';
import api from '@/lib/api';

function CampaignsContent() {
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showAddContacts, setShowAddContacts] = useState(null);
  const [selected, setSelected] = useState([]);
  const [form, setForm] = useState({
    name: '', description: '', targetRole: '', templateId: '',
    followUpEnabled: true, followUpDays: 3, maxFollowUps: 3,
    emailsPerHour: 50, delayMinSeconds: 30, delayMaxSeconds: 90,
  });
  const [msg, setMsg] = useState('');

  const loadData = () => {
    Promise.all([
      api.getCampaigns().catch(() => []),
      api.getTemplates().catch(() => []),
      api.getContacts({ limit: 200 }).catch(() => ({ contacts: [] })),
    ]).then(([c, t, co]) => {
      setCampaigns(c || []);
      setTemplates(t || []);
      setContacts(co?.contacts || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createCampaign(form);
      setShowCreate(false);
      setForm({ name: '', description: '', targetRole: '', templateId: '', followUpEnabled: true, followUpDays: 3, maxFollowUps: 3, emailsPerHour: 50, delayMinSeconds: 30, delayMaxSeconds: 90 });
      loadData();
      setMsg('Campaign created!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleAddContacts = async () => {
    try {
      await api.addContactsToCampaign(showAddContacts, selected);
      setShowAddContacts(null);
      setSelected([]);
      loadData();
      setMsg('Contacts added!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleStart = async (id) => {
    try {
      await api.startCampaign(id);
      loadData();
      setMsg('Campaign started!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this campaign?')) return;
    try {
      await api.deleteCampaign(id);
      loadData();
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="page-subtitle">Manage your email outreach campaigns</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Campaign</button>
      </div>

      {msg && (
        <div style={{ padding: '10px 16px', background: msg.startsWith('Error') ? 'var(--error-bg)' : 'var(--success-bg)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.9rem', color: msg.startsWith('Error') ? 'var(--error)' : 'var(--success)' }}>{msg}</div>
      )}

      {campaigns.length === 0 ? (
        <div className="card">
          <EmptyState icon="🚀" title="No campaigns yet" description="Create your first campaign to start sending emails"
            action={<button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create Campaign</button>} />
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {campaigns.map((c) => (
            <div className="card" key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '6px' }}>
                  <h3 style={{ fontSize: '1.05rem' }}>{c.name}</h3>
                  <StatusBadge status={c.status} />
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px' }}>{c.description || 'No description'}</p>
                <div style={{ display: 'flex', gap: '20px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <span>📝 {c.template?.name || 'No template'}</span>
                  <span>📧 {c._count?.emails || 0} emails</span>
                  <span>🎯 {c.targetRole || 'Any role'}</span>
                  <span>📅 {formatDate(c.createdAt)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary btn-sm" onClick={() => setShowAddContacts(c.id)}>+ Contacts</button>
                {c.status === 'DRAFT' && <button className="btn btn-primary btn-sm" onClick={() => handleStart(c.id)}>▶ Start</button>}
                {c.status === 'RUNNING' && <button className="btn btn-secondary btn-sm" onClick={() => api.pauseCampaign(c.id).then(loadData)}>⏸ Pause</button>}
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Campaign Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Campaign"
        footer={<><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></>}>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Campaign Name *</label>
            <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., SWE Roles Q1 2025" />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description..." />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Target Role</label>
              <select className="form-select" value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })}>
                <option value="">Any</option>
                <option>Software Engineer</option>
                <option>ML Engineer</option>
                <option>Intern</option>
                <option>Data Scientist</option>
                <option>Frontend Developer</option>
                <option>Backend Developer</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Email Template</label>
              <select className="form-select" value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })}>
                <option value="">Select template...</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Follow-up after (days)</label>
              <input className="form-input" type="number" min="1" max="14" value={form.followUpDays} onChange={(e) => setForm({ ...form, followUpDays: parseInt(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max follow-ups</label>
              <input className="form-input" type="number" min="0" max="5" value={form.maxFollowUps} onChange={(e) => setForm({ ...form, maxFollowUps: parseInt(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Emails/hour</label>
              <input className="form-input" type="number" min="1" max="100" value={form.emailsPerHour} onChange={(e) => setForm({ ...form, emailsPerHour: parseInt(e.target.value) })} />
            </div>
          </div>
        </form>
      </Modal>

      {/* Add Contacts Modal */}
      <Modal open={!!showAddContacts} onClose={() => { setShowAddContacts(null); setSelected([]); }} title="Add Contacts to Campaign"
        footer={<><button className="btn btn-secondary" onClick={() => { setShowAddContacts(null); setSelected([]); }}>Cancel</button><button className="btn btn-primary" disabled={!selected.length} onClick={handleAddContacts}>Add {selected.length} Contact{selected.length !== 1 ? 's' : ''}</button></>}>
        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {contacts.map((c) => (
            <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer' }}>
              <input type="checkbox" checked={selected.includes(c.id)} onChange={(e) => {
                setSelected(e.target.checked ? [...selected, c.id] : selected.filter((id) => id !== c.id));
              }} style={{ accentColor: 'var(--accent-primary)' }} />
              <div>
                <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{c.name || c.email}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.email} • {c.company || 'N/A'}</div>
              </div>
            </label>
          ))}
          {contacts.length === 0 && <p style={{ color: 'var(--text-muted)', padding: '20px', textAlign: 'center' }}>No contacts. Upload CSV or add contacts first.</p>}
        </div>
      </Modal>
    </div>
  );
}

export default function CampaignsPage() {
  return (
    <AuthProvider>
      <CampaignsPageInner />
    </AuthProvider>
  );
}

function CampaignsPageInner() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) { if (typeof window !== 'undefined') window.location.href = '/'; return null; }
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content"><CampaignsContent /></main>
    </div>
  );
}
