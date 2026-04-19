'use client';
import { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import { Modal, EmptyState, LoadingSpinner, formatDate } from '@/components/UIComponents';
import api from '@/lib/api';

function ContactsContent() {
  const [data, setData] = useState({ contacts: [], total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [msg, setMsg] = useState('');
  const [uploadResult, setUploadResult] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileRef = useRef(null);
  const [form, setForm] = useState({ email: '', name: '', company: '', role: '', linkedin: '', notes: '' });

  const loadContacts = (p = page, s = search) => {
    const params = { page: p, limit: 50 };
    if (s) params.search = s;
    api.getContacts(params).then(setData).catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { loadContacts(); }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadContacts(1, search);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createContact(form);
      setShowCreate(false);
      setForm({ email: '', name: '', company: '', role: '', linkedin: '', notes: '' });
      loadContacts();
      setMsg('Contact added!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this contact?')) return;
    await api.deleteContact(id);
    loadContacts();
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    try {
      const result = await api.uploadCSV(file);
      setUploadResult(result);
      loadContacts();
      setMsg(`${result.created} contacts imported!`);
      setTimeout(() => setMsg(''), 5000);
    } catch (err) { setMsg('Error: ' + err.message); }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) handleFileUpload(file);
    else setMsg('Error: Please upload a CSV file');
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">{data.total} total contacts</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={() => setShowUpload(true)}>📄 Upload CSV</button>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Contact</button>
        </div>
      </div>

      {msg && <div style={{ padding: '10px 16px', background: msg.startsWith('Error') ? 'var(--error-bg)' : 'var(--success-bg)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.9rem', color: msg.startsWith('Error') ? 'var(--error)' : 'var(--success)' }}>{msg}</div>}

      {/* Search */}
      <form onSubmit={handleSearch} className="filter-bar">
        <div className="search-input-wrapper" style={{ flex: 1, maxWidth: '400px' }}>
          <span className="search-icon">🔍</span>
          <input className="form-input" placeholder="Search by name, email, or company..." value={search}
            onChange={(e) => setSearch(e.target.value)} style={{ paddingLeft: '36px' }} />
        </div>
        <button className="btn btn-secondary btn-sm" type="submit">Search</button>
        {search && <button className="btn btn-ghost btn-sm" type="button" onClick={() => { setSearch(''); setPage(1); loadContacts(1, ''); }}>Clear</button>}
      </form>

      {/* Table */}
      <div className="table-container">
        {data.contacts.length === 0 ? (
          <EmptyState icon="👥" title="No contacts found" description="Add contacts manually or upload a CSV file" />
        ) : (
          <>
            <table>
              <thead>
                <tr><th>Name</th><th>Email</th><th>Company</th><th>Role</th><th>Added</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {data.contacts.map((c) => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.name || '—'}</td>
                    <td><span style={{ color: 'var(--accent-secondary)' }}>{c.email}</span></td>
                    <td>{c.company || '—'}</td>
                    <td>{c.role || '—'}</td>
                    <td style={{ fontSize: '0.82rem' }}>{formatDate(c.createdAt)}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)', padding: '4px 8px' }} onClick={() => handleDelete(c.id)}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* Pagination */}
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

      {/* Add Contact Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add Contact"
        footer={<><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Add Contact</button></>}>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input className="form-input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="hr@company.com" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
            </div>
            <div className="form-group">
              <label className="form-label">Company</label>
              <input className="form-input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="TechCorp" />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Role/Title</label>
              <input className="form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="HR Manager" />
            </div>
            <div className="form-group">
              <label className="form-label">LinkedIn</label>
              <input className="form-input" value={form.linkedin} onChange={(e) => setForm({ ...form, linkedin: e.target.value })} placeholder="https://linkedin.com/in/..." />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} style={{ minHeight: '60px' }} />
          </div>
        </form>
      </Modal>

      {/* Upload CSV Modal */}
      <Modal open={showUpload} onClose={() => { setShowUpload(false); setUploadResult(null); }} title="Upload CSV">
        <div
          className={`upload-zone ${dragActive ? 'active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <div className="upload-icon">📄</div>
          <div className="upload-text">Drag & drop your CSV file here, or click to browse</div>
          <div className="upload-hint">Required column: email. Optional: name, company, role, linkedin, notes</div>
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={(e) => handleFileUpload(e.target.files[0])} />
        </div>

        {uploadResult && (
          <div style={{ marginTop: '16px', padding: '14px', background: 'var(--success-bg)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>
            <div style={{ fontWeight: 600, color: 'var(--success)', marginBottom: '4px' }}>✅ Import Complete</div>
            <div style={{ color: 'var(--text-secondary)' }}>
              {uploadResult.created} imported · {uploadResult.skipped} duplicates skipped · {uploadResult.total} total parsed
            </div>
          </div>
        )}

        <div style={{ marginTop: '16px', padding: '14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <strong>Example CSV format:</strong>
          <pre style={{ marginTop: '8px', fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent-secondary)' }}>
{`email,name,company,role
hr@techcorp.com,Sarah Johnson,TechCorp,HR Manager
founder@startup.io,Mike Chen,StartupX,CEO`}
          </pre>
        </div>
      </Modal>
    </div>
  );
}

export default function ContactsPage() {
  return <AuthProvider><ContactsPageInner /></AuthProvider>;
}
function ContactsPageInner() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) { if (typeof window !== 'undefined') window.location.href = '/'; return null; }
  return <div className="app-layout"><Sidebar /><main className="main-content"><ContactsContent /></main></div>;
}
