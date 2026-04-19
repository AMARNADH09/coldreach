'use client';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import { Modal, EmptyState, LoadingSpinner } from '@/components/UIComponents';
import api from '@/lib/api';

const ROLES = ['Software Engineer', 'ML Engineer', 'Intern', 'Data Scientist', 'Frontend Developer', 'Backend Developer', 'Product Manager', 'DevOps Engineer'];

function TemplatesContent() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    name: '', subject: '', bodyHtml: '', bodyText: '', role: '',
    followUp1Subject: '', followUp1Body: '',
    followUp2Subject: '', followUp2Body: '',
  });

  const loadTemplates = () => {
    api.getTemplates().then(setTemplates).catch(() => setTemplates([])).finally(() => setLoading(false));
  };

  useEffect(() => { loadTemplates(); }, []);

  const resetForm = () => setForm({ name: '', subject: '', bodyHtml: '', bodyText: '', role: '', followUp1Subject: '', followUp1Body: '', followUp2Subject: '', followUp2Body: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.updateTemplate(editing, form);
      } else {
        await api.createTemplate(form);
      }
      setShowCreate(false);
      setEditing(null);
      resetForm();
      loadTemplates();
      setMsg('Template saved!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleEdit = (t) => {
    setForm({
      name: t.name, subject: t.subject, bodyHtml: t.bodyHtml, bodyText: t.bodyText, role: t.role,
      followUp1Subject: t.followUp1Subject || '', followUp1Body: t.followUp1Body || '',
      followUp2Subject: t.followUp2Subject || '', followUp2Body: t.followUp2Body || '',
    });
    setEditing(t.id);
    setShowCreate(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete template?')) return;
    await api.deleteTemplate(id);
    loadTemplates();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Email Templates</h1>
          <p className="page-subtitle">Create and manage email templates for different roles</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditing(null); setShowCreate(true); }}>+ New Template</button>
      </div>

      {msg && <div style={{ padding: '10px 16px', background: msg.startsWith('Error') ? 'var(--error-bg)' : 'var(--success-bg)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.9rem', color: msg.startsWith('Error') ? 'var(--error)' : 'var(--success)' }}>{msg}</div>}

      <div style={{ marginBottom: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
        💡 Use placeholders: <code style={{ background: 'var(--bg-input)', padding: '2px 6px', borderRadius: '4px', color: 'var(--accent-secondary)' }}>
          {'{name}'} {'{company}'} {'{role}'} {'{my_name}'} {'{my_skills}'} {'{my_email}'}
        </code>
      </div>

      {templates.length === 0 ? (
        <div className="card">
          <EmptyState icon="📝" title="No templates" description="Create your first email template"
            action={<button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create Template</button>} />
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
          {templates.map((t) => (
            <div className="card" key={t.id} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '1rem', marginBottom: '4px' }}>{t.name}</h3>
                  <span className="badge badge-sent" style={{ fontSize: '0.72rem' }}>{t.role}</span>
                </div>
                {t.isDefault && <span style={{ fontSize: '0.72rem', color: 'var(--accent-secondary)', fontWeight: 600 }}>DEFAULT</span>}
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '8px' }}>
                <strong>Subject:</strong> {t.subject}
              </div>
              <div style={{ flex: 1, color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '16px', maxHeight: '80px', overflow: 'hidden' }}>
                {t.bodyText?.substring(0, 150)}...
              </div>
              <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setPreview(t)}>👁 Preview</button>
                <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(t)}>✏️ Edit</button>
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => handleDelete(t.id)}>🗑 Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setEditing(null); }} title={editing ? 'Edit Template' : 'Create Template'}
        footer={<><button className="btn btn-secondary" onClick={() => { setShowCreate(false); setEditing(null); }}>Cancel</button><button className="btn btn-primary" onClick={handleSave}>Save Template</button></>}>
        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Template Name *</label>
              <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Target Role *</label>
              <select className="form-select" required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="">Select...</option>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Subject Line *</label>
            <input className="form-input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g., Experienced SWE — {role} at {company}" />
          </div>
          <div className="form-group">
            <label className="form-label">Email Body (HTML) *</label>
            <textarea className="form-textarea" required value={form.bodyHtml} onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })} style={{ minHeight: '160px', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }} />
          </div>
          <details style={{ marginBottom: '16px' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 500 }}>📧 Follow-Up Templates (optional)</summary>
            <div style={{ paddingTop: '16px' }}>
              <div className="form-group">
                <label className="form-label">Follow-Up 1 Subject</label>
                <input className="form-input" value={form.followUp1Subject} onChange={(e) => setForm({ ...form, followUp1Subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Follow-Up 1 Body</label>
                <textarea className="form-textarea" value={form.followUp1Body} onChange={(e) => setForm({ ...form, followUp1Body: e.target.value })} style={{ minHeight: '100px' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Follow-Up 2 Subject</label>
                <input className="form-input" value={form.followUp2Subject} onChange={(e) => setForm({ ...form, followUp2Subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Follow-Up 2 Body</label>
                <textarea className="form-textarea" value={form.followUp2Body} onChange={(e) => setForm({ ...form, followUp2Body: e.target.value })} style={{ minHeight: '100px' }} />
              </div>
            </div>
          </details>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal open={!!preview} onClose={() => setPreview(null)} title={`Preview: ${preview?.name || ''}`}>
        {preview && (
          <div>
            <div style={{ marginBottom: '12px', padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
              <strong style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Subject:</strong>
              <div style={{ fontSize: '0.95rem' }}>{preview.subject}</div>
            </div>
            <div style={{ padding: '16px', background: 'white', borderRadius: 'var(--radius-sm)', color: '#333' }}
              dangerouslySetInnerHTML={{ __html: preview.bodyHtml }} />
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function TemplatesPage() {
  return <AuthProvider><TemplatesPageInner /></AuthProvider>;
}
function TemplatesPageInner() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) { if (typeof window !== 'undefined') window.location.href = '/'; return null; }
  return <div className="app-layout"><Sidebar /><main className="main-content"><TemplatesContent /></main></div>;
}
