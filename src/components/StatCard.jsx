export function StatCard({ label, value, hint, icon: Icon, tone = 'teal' }) {
  const toneStyles = {
    teal: { bg: 'var(--primary-soft)', color: 'var(--primary-text)' },
    amber: { bg: 'var(--amber-soft)', color: 'var(--amber)' },
    success: { bg: 'var(--success-soft)', color: 'var(--success)' },
    info: { bg: 'var(--info-soft)', color: 'var(--info)' }
  }[tone] || { bg: 'var(--primary-soft)', color: 'var(--primary-text)' };

  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        {Icon && (
          <span className="stat-icon" style={{ background: toneStyles.bg, color: toneStyles.color }}>
            <Icon size={17} strokeWidth={2.2} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}
