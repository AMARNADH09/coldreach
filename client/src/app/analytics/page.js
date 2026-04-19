'use client';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import MetricsCards from '@/components/MetricsCards';
import { LoadingSpinner } from '@/components/UIComponents';
import api from '@/lib/api';

function AnalyticsContent() {
  const [analytics, setAnalytics] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [campaignAnalytics, setCampaignAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getAnalytics().catch(() => null),
      api.getCampaigns().catch(() => []),
    ]).then(([a, c]) => {
      setAnalytics(a);
      setCampaigns(c || []);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      api.getCampaignAnalytics(selectedCampaign).then(setCampaignAnalytics).catch(() => setCampaignAnalytics(null));
    } else {
      setCampaignAnalytics(null);
    }
  }, [selectedCampaign]);

  if (loading) return <LoadingSpinner />;

  const statusColors = {
    PENDING: '#3b82f6', QUEUED: '#06b6d4', SENT: '#a78bfa',
    OPENED: '#f59e0b', REPLIED: '#10b981', FAILED: '#ef4444', BOUNCED: '#ef4444',
  };

  const breakdown = campaignAnalytics?.statusBreakdown || {};
  const totalForBar = Object.values(breakdown).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">Track your email outreach performance</p>
        </div>
        <select className="form-select" value={selectedCampaign} onChange={(e) => setSelectedCampaign(e.target.value)}
          style={{ width: 'auto', minWidth: '220px' }}>
          <option value="">All Campaigns</option>
          {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {/* Overall Metrics */}
      <MetricsCards metrics={analytics} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Campaign Summary */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', fontSize: '1.05rem' }}>Campaign Overview</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary-light)' }}>{analytics?.totalCampaigns || 0}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Total Campaigns</div>
            </div>
            <div style={{ padding: '16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>{analytics?.activeCampaigns || 0}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Active Now</div>
            </div>
          </div>
        </div>

        {/* Rates Visual */}
        <div className="card">
          <h3 style={{ marginBottom: '20px', fontSize: '1.05rem' }}>Performance Rates</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[
              { label: 'Open Rate', value: analytics?.openRate || 0, color: 'var(--warning)' },
              { label: 'Reply Rate', value: analytics?.replyRate || 0, color: 'var(--success)' },
            ].map((rate) => (
              <div key={rate.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{rate.label}</span>
                  <span style={{ fontWeight: 700 }}>{rate.value}%</span>
                </div>
                <div style={{ height: '8px', borderRadius: '4px', background: 'var(--bg-input)', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: '4px', background: rate.color,
                    width: `${Math.min(parseFloat(rate.value), 100)}%`,
                    transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Campaign Status Breakdown */}
      {campaignAnalytics && (
        <div className="card" style={{ marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.05rem' }}>
            Status Breakdown — {campaigns.find((c) => c.id === selectedCampaign)?.name}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '12px', marginBottom: '20px' }}>
            {Object.entries(breakdown).filter(([, v]) => v > 0).map(([status, count]) => (
              <div key={status} style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: statusColors[status] || 'var(--text-primary)' }}>{count}</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{status}</div>
              </div>
            ))}
          </div>
          {/* Status Bar */}
          <div style={{ display: 'flex', height: '12px', borderRadius: '6px', overflow: 'hidden', background: 'var(--bg-input)' }}>
            {Object.entries(breakdown).filter(([, v]) => v > 0).map(([status, count]) => (
              <div key={status} style={{
                width: `${(count / totalForBar) * 100}%`,
                background: statusColors[status] || '#64748b',
                transition: 'width 0.5s ease',
              }} title={`${status}: ${count}`} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: '16px', marginTop: '12px', flexWrap: 'wrap' }}>
            {Object.entries(breakdown).filter(([, v]) => v > 0).map(([status]) => (
              <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: statusColors[status] }} />
                {status}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginTop: '20px' }}>
            <div style={{ padding: '14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{campaignAnalytics.openRate}%</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Open Rate</div>
            </div>
            <div style={{ padding: '14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{campaignAnalytics.replyRate}%</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Reply Rate</div>
            </div>
            <div style={{ padding: '14px', background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: 700 }}>{campaignAnalytics.followUpSuccessRate}%</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Follow-up Success</div>
            </div>
          </div>
        </div>
      )}

      {/* Daily Activity */}
      {analytics?.dailySends && Object.keys(analytics.dailySends).length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '16px', fontSize: '1.05rem' }}>Daily Send Activity (Last 30 Days)</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '120px', paddingBottom: '24px', position: 'relative' }}>
            {(() => {
              const days = [];
              for (let i = 29; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const key = d.toISOString().split('T')[0];
                days.push({ date: key, count: analytics.dailySends[key] || 0 });
              }
              const maxVal = Math.max(...days.map((d) => d.count), 1);
              return days.map((day) => (
                <div key={day.date} style={{
                  flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                }}>
                  <div style={{
                    width: '100%', maxWidth: '16px', borderRadius: '3px 3px 0 0',
                    background: day.count > 0 ? 'var(--accent-gradient)' : 'var(--bg-input)',
                    height: `${Math.max((day.count / maxVal) * 80, 4)}px`,
                    transition: 'height 0.5s ease',
                  }} title={`${day.date}: ${day.count} emails`} />
                </div>
              ));
            })()}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return <AuthProvider><AnalyticsPageInner /></AuthProvider>;
}
function AnalyticsPageInner() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user) { if (typeof window !== 'undefined') window.location.href = '/'; return null; }
  return <div className="app-layout"><Sidebar /><main className="main-content"><AnalyticsContent /></main></div>;
}
