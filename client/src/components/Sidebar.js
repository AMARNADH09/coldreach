'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

const navItems = [
  { section: 'Overview', items: [
    { label: 'Dashboard', href: '/', icon: '📊' },
    { label: 'Analytics', href: '/analytics', icon: '📈' },
  ]},
  { section: 'Manage', items: [
    { label: 'Campaigns', href: '/campaigns', icon: '🚀' },
    { label: 'Templates', href: '/templates', icon: '📝' },
    { label: 'Contacts', href: '/contacts', icon: '👥' },
  ]},
  { section: 'Activity', items: [
    { label: 'Email Log', href: '/emails', icon: '📧' },
  ]},
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">⚡</div>
        <h1>ColdReach</h1>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((section) => (
          <div className="sidebar-section" key={section.section}>
            <div className="sidebar-section-title">{section.section}</div>
            {section.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${pathname === item.href ? 'active' : ''}`}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>

      <div style={{ padding: '16px 12px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', marginBottom: '8px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'var(--accent-gradient)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700
          }}>
            {user?.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {user?.name || 'User'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {user?.email || ''}
            </div>
          </div>
        </div>
        <button onClick={logout} className="nav-item" style={{ color: 'var(--error)' }}>
          <span className="nav-item-icon">🚪</span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
