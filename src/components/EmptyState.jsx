import React from 'react';

/**
 * Consistent empty state: explains what the section is for,
 * why it is empty, and what to do next.
 */
export default function EmptyState({ icon: Icon, title, description, action, children }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-state-icon" aria-hidden="true">
          <Icon size={32} />
        </div>
      )}
      <p className="empty-state-title">{title}</p>
      {description && <p className="empty-state-desc">{description}</p>}
      {action && (
        <button className="btn btn-primary mt-4" onClick={action.onClick}>
          {action.icon && <action.icon size={16} />}
          {action.label}
        </button>
      )}
      {children}
    </div>
  );
}
