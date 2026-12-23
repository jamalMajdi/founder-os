import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Eye, Palette, Users, Briefcase, Cpu,
  FolderKanban, Target, FolderOpen, Video, Wallet, TrendingUp,
  FileText, X, CheckSquare, Map, Settings,
} from 'lucide-react';

const navGroups = [
  {
    label: 'الرئيسية',
    items: [
      { path: '/', label: 'لوحة التحكم', icon: LayoutDashboard },
    ],
  },
  {
    label: 'التخطيط والهوية',
    items: [
      { path: '/vision', label: 'الرؤية والاستراتيجية', icon: Eye },
      { path: '/brand', label: 'العلامة التجارية', icon: Palette },
      { path: '/services', label: 'الخدمات', icon: Briefcase },
      { path: '/portfolio', label: 'المحفظة والمشاريع', icon: FolderKanban },
    ],
  },
  {
    label: 'التشغيل اليومي',
    items: [
      { path: '/tasks', label: 'جميع المهام', icon: FileText },
      { path: '/roadmap', label: 'خريطة الطريق', icon: Map },
      { path: '/milestones', label: 'الإنجازات', icon: Target },
      { path: '/projects', label: 'إدارة المشاريع', icon: FolderOpen },
      { path: '/team', label: 'الفريق', icon: Users },
      { path: '/technical', label: 'العمليات التقنية', icon: Cpu },
      { path: '/documents', label: 'مركز الوثائق', icon: FileText },
    ],
  },
  {
    label: 'النمو',
    items: [
      { path: '/crm', label: 'اكتساب العملاء', icon: Target },
      { path: '/content', label: 'استوديو المحتوى', icon: Video },
      { path: '/finance', label: 'المالية', icon: Wallet },
      { path: '/growth', label: 'النمو والتوسع', icon: TrendingUp },
    ],
  },
  {
    label: 'النظام',
    items: [
      { path: '/settings', label: 'الإعدادات والنسخ الاحتياطي', icon: Settings },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNav = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-[35] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 right-0 h-full w-64 bg-white border-l border-[var(--color-border)] z-40
          overflow-y-auto sidebar-scroll
          transition-transform duration-200 ease-in-out
          ${open ? 'translate-x-0' : 'translate-x-full'}
          lg:translate-x-0`}
        aria-label="التنقل الرئيسي"
      >
        <div className="p-4 border-b border-[var(--color-border)] flex items-start justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-primary-700">🚀 Founder OS</h1>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
              نظام إدارة تأسيس الاستوديو
            </p>
          </div>
          <button
            className="btn btn-icon btn-ghost lg:hidden"
            onClick={onClose}
            aria-label="إغلاق القائمة"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="pb-4">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="sidebar-group-label">{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                return (
                  <button
                    key={item.path}
                    onClick={() => handleNav(item.path)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors mb-0.5 ${
                      active
                        ? 'bg-primary-50 text-primary-700 font-medium border-l-2 border-primary-600'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span>{item.label}</span>
                    {active && <CheckSquare size={12} className="mr-auto text-primary-500 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-text-muted)]">
            Founder OS v1.1 — البيانات محفوظة محلياً
          </div>
        </div>
      </aside>
    </>
  );
}
