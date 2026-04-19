'use client';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import MetricsCards from '@/components/MetricsCards';
import { StatusBadge, formatDate, LoadingSpinner, EmptyState } from '@/components/UIComponents';
import api from '@/lib/api';

function LoginPage() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await register(form.email, form.password, form.name);
      } else {
        await login(form.email, form.password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'radial-gradient(ellipse at top, #1a1040 0%, #0a0e1a 50%)'
    }}>
      <div className="card animate-slide-up" style={{ width: '100%', maxWidth: '420px', padding: '40px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '16px',
            background: 'var(--accent-gradient)', display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem',
            marginBottom: '16px', boxShadow: 'var(--shadow-glow-lg)'
          }}>⚡</div>
          <h1 style={{ fontSize: '1.6rem', marginBottom: '4px' }}>ColdReach</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {isRegister ? 'Create your account' : 'Welcome back'}
          </p>
        </div>

        {error && (
          <div style={{
            padding: '10px 14px', background: 'var(--error-bg)', border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 'var(--radius-sm)', color: 'var(--error)', fontSize: '0.85rem', marginBottom: '16px'
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" placeholder="John Doe" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" placeholder="you@example.com" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" placeholder="••••••••" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>
          <button className="btn btn-primary btn-lg" type="submit" disabled={loading}
            style={{ width: '100%', marginTop: '8px' }}>
            {loading ? <span className="spinner" /> : (isRegister ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button onClick={() => { setIsRegister(!isRegister); setError(''); }}
            style={{ color: 'var(--accent-primary-light)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </div>
  );
}

function DashboardContent() {
  const [analytics, setAnalytics] = useState(null);
  const [recentEmails, setRecentEmails] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [checking, setChecking] = useState(false);

  const loadData = () => {
    Promise.all([
      api.getAnalytics().catch(() => null),
      api.getEmails({ limit: 10 }).catch(() => ({ emails: [] })),
      api.getCampaigns().catch(() => []),
    ]).then(([a, e, c]) => {
      setAnalytics(a);
      setRecentEmails(e?.emails || []);
      setCampaigns(c || []);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleCheckReplies = async () => {
    setChecking(true);
    setActionMsg('');
    try {
      const result = await api.checkReplies();
      setActionMsg(`✅ ${result.message}`);
      loadData(); // Refresh data
    } catch (err) {
      setActionMsg(`❌ ${err.message}`);
    } finally {
      setChecking(false);
      setTimeout(() => setActionMsg(''), 5000);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your cold email campaigns</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={loadData}>🔄 Refresh</button>
          <button className="btn btn-primary btn-sm" onClick={handleCheckReplies} disabled={checking}>
            {checking ? <><span className="spinner" style={{ width: '14px', height: '14px' }} /> Checking...</> : '💬 Check Replies'}
          </button>
        </div>
      </div>

      {actionMsg && (
        <div style={{ padding: '10px 16px', background: actionMsg.startsWith('✅') ? 'var(--success-bg)' : 'var(--error-bg)', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '0.9rem', color: actionMsg.startsWith('✅') ? 'var(--success)' : 'var(--error)' }}>{actionMsg}</div>
      )}

      <MetricsCards metrics={analytics} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Active Campaigns */}
        <div className="table-container">
          <div className="table-header">
            <span className="table-title">Active Campaigns</span>
            <a href="/campaigns" className="btn btn-ghost btn-sm">View All →</a>
          </div>
          {campaigns.length === 0 ? (
            <EmptyState icon="🚀" title="No campaigns yet" description="Create your first campaign to get started" />
          ) : (
            <table>
              <thead>
                <tr><th>Name</th><th>Status</th><th>Emails</th></tr>
              </thead>
              <tbody>
                {campaigns.slice(0, 5).map((c) => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.name}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>{c._count?.emails || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent Emails */}
        <div className="table-container">
          <div className="table-header">
            <span className="table-title">Recent Emails</span>
            <a href="/emails" className="btn btn-ghost btn-sm">View All →</a>
          </div>
          {recentEmails.length === 0 ? (
            <EmptyState icon="📧" title="No emails yet" description="Start a campaign to send emails" />
          ) : (
            <table>
              <thead>
                <tr><th>Recipient</th><th>Status</th><th>Sent</th></tr>
              </thead>
              <tbody>
                {recentEmails.slice(0, 5).map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '0.88rem' }}>
                        {e.contact?.name || e.contact?.email}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{e.contact?.company}</div>
                    </td>
                    <td><StatusBadge status={e.status} /></td>
                    <td style={{ fontSize: '0.82rem' }}>{formatDate(e.sentAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function AppShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '3px' }} />
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <DashboardContent />
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
