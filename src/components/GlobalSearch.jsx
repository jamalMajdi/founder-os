import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { searchAll } from '../utils/search';

const TYPE_ICONS = {
  task: '✓', project: '📁', lead: '🎯', member: '👤', service: '🧩',
  document: '📄', content: '🎬', decision: '⚖️', milestone: '🏆',
};

/** Global search box for the top bar. */
export default function GlobalSearch() {
  const { state } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  const results = useMemo(() => searchAll(state, query), [state, query]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => { setActiveIndex(0); }, [query]);

  const go = (item) => {
    setOpen(false);
    setQuery('');
    navigate(item.path, { state: { openId: item.id, searchType: item.type } });
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); return; }
    if (!open && (e.key === 'ArrowDown')) { setOpen(true); return; }
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(results[activeIndex]);
    }
  };

  return (
    <div className="global-search" ref={boxRef}>
      <div className="global-search-input">
        <Search size={16} className="global-search-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="بحث في المهام، المشاريع، العملاء، الوثائق…"
          aria-label="بحث عام"
          className="global-search-field"
        />
        {query && (
          <button className="global-search-clear" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="مسح البحث">
            <X size={14} />
          </button>
        )}
      </div>

      {open && query.trim() && (
        <div className="dropdown-panel global-search-results" role="listbox">
          {results.length === 0 ? (
            <p className="dropdown-empty">لا توجد نتائج لـ «{query.trim()}»</p>
          ) : (
            results.map((item, i) => (
              <button
                key={`${item.type}-${item.id}`}
                role="option"
                aria-selected={i === activeIndex}
                className={`dropdown-item ${i === activeIndex ? 'is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => go(item)}
              >
                <span className="dropdown-item-icon" aria-hidden="true">{TYPE_ICONS[item.type] || '•'}</span>
                <span className="min-w-0 flex-1 text-right">
                  <span className="block text-sm font-medium truncate">{item.title}</span>
                  {item.subtitle && <span className="block text-xs text-[var(--color-text-muted)] truncate">{item.subtitle}</span>}
                </span>
                <span className="badge badge-neutral text-[10px] shrink-0">{item.typeLabel}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
