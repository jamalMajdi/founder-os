import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { buildNotifications } from '../utils/notifications';

const SEVERITY_ORDER = { danger: 0, warning: 1, info: 2 };

/** In-app notifications bell — derived purely from stored dates and statuses. */
export default function Notifications() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const items = useMemo(
    () => buildNotifications(state, new Date()).sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]),
    [state],
  );

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const go = (path) => { setOpen(false); navigate(path); };

  return (
    <div className="relative" ref={boxRef}>
      <button
        className="btn btn-icon btn-secondary relative"
        onClick={() => setOpen(!open)}
        aria-label={`التنبيهات${items.length > 0 ? ` (${items.length})` : ''}`}
        aria-expanded={open}
        title="التنبيهات"
      >
        <Bell size={18} />
        {items.length > 0 && (
          <span className="notif-badge" aria-hidden="true">{items.length > 9 ? '9+' : items.length}</span>
        )}
      </button>

      {open && (
        <div className="dropdown-panel notif-panel" role="menu">
          <div className="notif-header">
            <span className="text-sm font-semibold">التنبيهات</span>
            <span className="text-xs text-[var(--color-text-muted)]">{items.length} تنبيه</span>
          </div>
          {items.length === 0 ? (
            <p className="dropdown-empty">لا توجد تنبيهات — كل المواعيد والمتابعات ضمن النطاق الحالي.</p>
          ) : (
            items.map((n) => (
              <button key={n.id} className={`dropdown-item notif-item notif-${n.severity}`} role="menuitem" onClick={() => go(n.path)}>
                <span className="notif-dot" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-right">
                  <span className="block text-sm font-medium">{n.title}</span>
                  {n.message && <span className="block text-xs text-[var(--color-text-muted)] truncate">{n.message}</span>}
                </span>
              </button>
            ))
          )}
          <p className="notif-footer">تنبيهات مبنية على التواريخ والحالات المحفوظة فقط.</p>
        </div>
      )}
    </div>
  );
}
