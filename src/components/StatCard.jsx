import React from 'react';

/**
 * Dashboard statistic card. When `onClick` is provided the card
 * becomes a button that navigates to the relevant module.
 */
export default function StatCard({ label, value, icon: Icon, color = 'text-primary-600', hint, onClick }) {
  const content = (
    <>
      <div className="min-w-0">
        <p className="text-xs text-[var(--color-text-muted)] truncate">{label}</p>
        <p className="text-xl sm:text-2xl font-bold mt-1 tabular-nums">{value}</p>
        {hint && <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 truncate">{hint}</p>}
      </div>
      {Icon && (
        <span className={`stat-card-icon ${color}`} aria-hidden="true">
          <Icon size={22} />
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="card stat-card stat-card-clickable" onClick={onClick}>
        {content}
      </button>
    );
  }
  return <div className="card stat-card">{content}</div>;
}
