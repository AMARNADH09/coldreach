'use client';

export default function MetricsCards({ metrics }) {
  const cards = [
    { label: 'Total Emails', value: metrics?.totalEmails ?? 0, icon: '📬', color: 'purple' },
    { label: 'Sent', value: metrics?.totalSent ?? 0, icon: '✅', color: 'cyan' },
    { label: 'Opened', value: metrics?.totalOpened ?? 0, icon: '👁️', color: 'amber' },
    { label: 'Replied', value: metrics?.totalReplied ?? 0, icon: '💬', color: 'green' },
    { label: 'Open Rate', value: `${metrics?.openRate ?? 0}%`, icon: '📖', color: 'blue' },
    { label: 'Reply Rate', value: `${metrics?.replyRate ?? 0}%`, icon: '🎯', color: 'green' },
  ];

  return (
    <div className="metrics-grid">
      {cards.map((card) => (
        <div className="metric-card" key={card.label}>
          <div className={`metric-icon ${card.color}`}>{card.icon}</div>
          <div className="metric-value">{card.value}</div>
          <div className="metric-label">{card.label}</div>
        </div>
      ))}
    </div>
  );
}
