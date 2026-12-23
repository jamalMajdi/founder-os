import React, { useState, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import { useNavigate } from 'react-router-dom';
import { PRIORITY_COLORS, exportData } from '../data/store';
import { formatMoney, formatDateTime } from '../utils/format';
import {
  Plus, Clock, AlertTriangle, CheckCircle, Target, Users,
  FolderOpen, Video, DollarSign, Download, ChevronLeft, Activity, ListChecks,
} from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const PHASES = [
  { key: 'foundation', label: 'المرحلة التأسيسية', days: '1-15' },
  { key: 'brand_portfolio', label: 'العلامة والمحفظة', days: '16-30' },
  { key: 'market_entry', label: 'الدخول للسوق', days: '31-60' },
  { key: 'delivery_growth', label: 'التسليم والنمو', days: '61-90' },
];

const ACTIVITY_TYPE_LABELS = {
  task_added: 'مهمة', task_completed: 'إنجاز', task_overridden: 'تجاوز', task_deleted: 'حذف',
  member_added: 'فريق', member_deleted: 'حذف فريق',
  lead_added: 'عميل', lead_stage_changed: 'مسار عميل', lead_deleted: 'حذف عميل',
  project_added: 'مشروع', project_deleted: 'حذف مشروع',
  content_published: 'نشر محتوى', content_deleted: 'حذف محتوى',
  decision_made: 'قرار', decision_deleted: 'حذف قرار',
  milestone_completed: 'إنجاز رئيسي', meeting_added: 'اجتماع', meeting_deleted: 'حذف اجتماع',
  document_added: 'وثيقة', document_deleted: 'حذف وثيقة',
  financial_deleted: 'مالي', data_restored: 'استعادة',
};

export default function Dashboard() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [showQuickTask, setShowQuickTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [activityFilter, setActivityFilter] = useState('all');
  const fileInputRef = useRef(null);

  const settings = state.settings || { currency: 'USD', dateFormat: 'iso' };

  // ---- Derived metrics (all from real records) ----
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter(t => t.status === 'completed').length;
  const inProgressTasks = state.tasks.filter(t => t.status === 'in_progress').length;
  const pendingTasks = state.tasks.filter(t => t.status === 'not_started').length;
  const blockedTasks = state.tasks.filter(t => {
    if (t.status === 'completed' || t.status === 'cancelled' || !t.dependencies?.length) return false;
    const byId = new Map(state.tasks.map(x => [x.id, x]));
    return t.dependencies.some(id => byId.get(id) && byId.get(id).status !== 'completed');
  }).length;
  const overdueTasks = state.tasks.filter(t => {
    if (t.status === 'completed' || t.status === 'cancelled' || !t.dueDate) return false;
    return t.dueDate < new Date().toISOString().split('T')[0];
  }).length;

  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;

  // Current stage — first phase that still has incomplete tasks
  const currentPhase = (() => {
    if (totalTasks === 0) return null;
    for (const phase of PHASES) {
      const phaseTasks = state.tasks.filter(t => t.phase === phase.key);
      if (phaseTasks.some(t => t.status !== 'completed' && t.status !== 'cancelled')) return phase;
    }
    return { label: 'اكتملت مراحل الخريطة', days: '' };
  })();

  const getPhaseProgress = (phaseKey) => {
    const phaseTasks = state.tasks.filter(t => t.phase === phaseKey);
    if (phaseTasks.length === 0) return 0;
    const done = phaseTasks.filter(t => t.status === 'completed').length;
    return Math.round((done / phaseTasks.length) * 100);
  };

  const priorityTasks = state.tasks
    .filter(t => t.status !== 'completed' && t.status !== 'cancelled')
    .sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      return 0;
    })
    .slice(0, 5);

  const today = new Date().toISOString().split('T')[0];
  const upcomingTasks = state.tasks
    .filter(t => t.status !== 'completed' && t.status !== 'cancelled' && t.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const recentActivities = state.activities.slice(0, 8);
  const filteredActivities = activityFilter === 'all'
    ? state.activities
    : state.activities.filter(a => a.type === activityFilter);

  // Upcoming milestones (first pending ones — no dates, so list order = priority)
  const pendingMilestones = state.milestones.filter(m => m.status !== 'completed').slice(0, 3);

  // Client pipeline overview
  const activeLeads = state.leads.filter(l => l.stage !== 'won' && l.stage !== 'lost');
  const wonLeads = state.leads.filter(l => l.stage === 'won');

  // Content activity
  const publishedContent = state.contentIdeas.filter(c => c.stage === 'published');
  const inProduction = state.contentIdeas.filter(c => c.stage !== 'published').length;

  // Financial overview
  const totalRevenue = state.financialRecords.filter(r => r.type === 'revenue').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const totalExpenses = state.financialRecords.filter(r => r.type === 'expense').reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
  const netProfit = totalRevenue - totalExpenses;

  // Important decisions (latest 3)
  const recentDecisions = [...state.decisions]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 3);

  const completedMilestones = state.milestones.filter(m => m.status === 'completed').length;

  const handleAddQuickTask = () => {
    if (!newTaskTitle.trim()) {
      toast.warning('أدخل عنوان المهمة أولاً');
      return;
    }
    dispatch({ type: 'ADD_TASK', payload: { title: newTaskTitle.trim(), priority: 'medium' } });
    toast.success('تمت إضافة المهمة');
    setNewTaskTitle('');
    setShowQuickTask(false);
  };

  const handleClearData = async () => {
    const ok = await confirm({
      title: 'مسح جميع البيانات',
      message: 'سيتم حذف جميع البيانات المحلية من هذا المتصفح. تأكد من وجود نسخة احتياطية. هل أنت متأكد؟',
      confirmLabel: 'مسح الكل',
      danger: true,
    });
    if (!ok) return;
    localStorage.removeItem('founder_os_data');
    toast.success('تم مسح البيانات — إعادة تحميل…');
    window.location.reload();
  };

  const quickStats = [
    { label: 'إجمالي المهام', value: totalTasks, icon: Target, color: 'text-blue-600', path: '/tasks' },
    { label: 'المكتملة', value: completedTasks, icon: CheckCircle, color: 'text-green-600', path: '/tasks' },
    { label: 'قيد التنفيذ', value: inProgressTasks, icon: Clock, color: 'text-blue-600', path: '/tasks' },
    { label: 'متأخرة', value: overdueTasks, icon: AlertTriangle, color: 'text-red-600', path: '/tasks' },
    { label: 'أعضاء الفريق', value: state.teamMembers.length, icon: Users, color: 'text-purple-600', path: '/team' },
    { label: 'المشاريع', value: state.projects.length, icon: FolderOpen, color: 'text-orange-600', path: '/projects' },
    { label: 'عملاء نشطون', value: activeLeads.length, icon: Target, color: 'text-cyan-600', path: '/crm' },
    { label: 'محتوى منشور', value: publishedContent.length, icon: Video, color: 'text-pink-600', path: '/content' },
  ];

  const activityTypeOptions = [...new Set(state.activities.map(a => a.type))];

  return (
    <div className="fade-in">
      <PageHeader
        title="لوحة التحكم"
        subtitle="نظرة شاملة على رحلة التأسيس"
        actions={
          <button onClick={() => setShowQuickTask(true)} className="btn btn-primary">
            <Plus size={16} /> مهمة جديدة
          </button>
        }
      />

      {/* Overall Progress + Current Stage */}
      <div className="card mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="card-title">التقدم العام للتأسيس</h2>
          <div className="flex items-center gap-3">
            {currentPhase && (
              <span className="badge badge-primary">
                المرحلة الحالية: {currentPhase.label}{currentPhase.days ? ` (${currentPhase.days} يوم)` : ''}
              </span>
            )}
            <span className="text-2xl font-bold text-primary-600 tabular-nums">
              {overallProgress === null ? '—' : `${overallProgress}%`}
            </span>
          </div>
        </div>
        <div className="progress-bar" style={{ height: 12 }}>
          <div className="progress-bar-fill bg-primary-500" style={{ width: `${overallProgress || 0}%` }} />
        </div>
        <div className="flex gap-4 mt-3 flex-wrap text-sm">
          <span className="text-green-600">✓ مكتملة: {completedTasks}</span>
          <span className="text-blue-600">● قيد التنفيذ: {inProgressTasks}</span>
          <span className="text-gray-600">○ لم تبدأ: {pendingTasks}</span>
          <span className="text-red-600">⚠ متأخرة: {overdueTasks}</span>
          {blockedTasks > 0 && <span className="text-orange-600">⊘ محجوزة: {blockedTasks}</span>}
        </div>
        {totalTasks === 0 && (
          <p className="muted-block mt-3">
            لا توجد مهام بعد — افتح <button className="text-primary-600 hover:underline" onClick={() => navigate('/roadmap')}>خريطة الطريق</button> لإنشاء مهام الـ 90 يوماً، أو أضف مهمة يدوياً.
          </p>
        )}
        {totalTasks > 0 && completedMilestones > 0 && (
          <p className="text-xs text-[var(--color-text-muted)] mt-2">
            الإنجازات المؤكدة: {completedMilestones} من {state.milestones.length} (من صفحة الإنجازات، بالدليل)
          </p>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {quickStats.map((stat) => (
          <StatCard key={stat.label} {...stat} onClick={() => navigate(stat.path)} />
        ))}
      </div>

      {/* Phases + Priority Tasks */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="card-title">مراحل التأسيس</h2>
            <button onClick={() => navigate('/roadmap')} className="text-sm text-primary-600 hover:underline flex items-center">
              خريطة الطريق <ChevronLeft size={14} />
            </button>
          </div>
          {totalTasks === 0 ? (
            <p className="muted-block">ستظهر تقدم المراحل بعد إنشاء المهام من خريطة الطريق.</p>
          ) : PHASES.map((phase) => {
            const progress = getPhaseProgress(phase.key);
            return (
              <div key={phase.key} className="mb-3 last:mb-0">
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium">{phase.label}</span>
                  <span className="text-[var(--color-text-muted)]">أيام {phase.days} — {progress}%</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${progress}%`,
                      background: progress === 100 ? '#22c55e' : progress > 0 ? '#3b82f6' : '#e2e8f0',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="card-title">المهام ذات الأولوية</h2>
            <button onClick={() => navigate('/tasks')} className="text-sm text-primary-600 hover:underline">عرض الكل</button>
          </div>
          {priorityTasks.length === 0 ? (
            <p className="muted-block">لا توجد مهام نشطة حالياً.</p>
          ) : (
            <div className="space-y-2">
              {priorityTasks.map(task => {
                const isOverdue = task.dueDate && task.dueDate < today;
                return (
                  <button
                    key={task.id}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-hover)] cursor-pointer text-right"
                    onClick={() => navigate('/tasks', { state: { openId: task.id, searchType: 'task' } })}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`badge ${PRIORITY_COLORS[task.priority]}`}>{task.priority === 'critical' ? 'حرج' : task.priority === 'high' ? 'عالي' : task.priority === 'medium' ? 'متوسط' : 'منخفض'}</span>
                      <span className="text-sm truncate">{task.title}</span>
                      {blockedTasks > 0 && task.dependencies?.length > 0 && <span title="محجوزة">🔒</span>}
                    </span>
                    {task.dueDate && (
                      <span className={`text-xs shrink-0 ${isOverdue ? 'text-red-600 font-medium' : 'text-[var(--color-text-muted)]'}`}>
                        {task.dueDate}{isOverdue ? ' ⚠' : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Deadlines + Upcoming Milestones */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="card">
          <h2 className="card-title mb-4">المواعيد القادمة</h2>
          {upcomingTasks.length === 0 ? (
            <p className="muted-block">لا توجد مواعيد قريبة — أضف تواريخ استحقاق لمهامك لتفعيل هذا القسم.</p>
          ) : (
            <div className="space-y-2">
              {upcomingTasks.map(task => {
                const isOverdue = task.dueDate < today;
                return (
                  <button
                    key={task.id}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-[var(--color-surface-hover)] text-right"
                    onClick={() => navigate('/tasks', { state: { openId: task.id, searchType: 'task' } })}
                  >
                    <span className="text-sm truncate">{task.title}</span>
                    <span className={`text-xs shrink-0 ${isOverdue ? 'text-red-600 font-medium' : 'text-[var(--color-text-muted)]'}`}>
                      {task.dueDate} {isOverdue && '(متأخر)'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="card-title">إنجازات قادمة</h2>
            <button onClick={() => navigate('/milestones')} className="text-sm text-primary-600 hover:underline">كل الإنجازات</button>
          </div>
          {pendingMilestones.length === 0 ? (
            <p className="muted-block">
              {state.milestones.length > 0 ? '🎉 تم تأكيد جميع الإنجازات!' : 'ستظهر الإنجازات بعد فتح صفحة الإنجازات لأول مرة.'}
            </p>
          ) : (
            <div className="space-y-2">
              {pendingMilestones.map((m, i) => (
                <button
                  key={m.id}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-[var(--color-surface-hover)] text-right"
                  onClick={() => navigate('/milestones')}
                >
                  <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center shrink-0">
                    {state.milestones.indexOf(m) + 1}
                  </span>
                  <span className="text-sm truncate">{m.title}</span>
                  {i === 0 && <span className="badge badge-warning mr-auto shrink-0">التالي</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pipeline + Content + Finance + Decisions */}
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {/* Pipeline */}
        <button className="card text-right hover:border-primary-300 transition-colors" onClick={() => navigate('/crm')}>
          <h3 className="card-title mb-3"><Target size={16} className="text-cyan-600" /> خط العملاء</h3>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">نشطون</span><span className="font-bold">{activeLeads.length}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">فائزون</span><span className="font-bold text-green-600">{wonLeads.length}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">الهدف</span><span className="font-bold">30 prospect</span></div>
          </div>
          <div className="progress-bar mt-2" style={{ height: 6 }}>
            <div className="progress-bar-fill bg-cyan-500" style={{ width: `${Math.min((state.leads.length / 30) * 100, 100)}%` }} />
          </div>
        </button>

        {/* Content */}
        <button className="card text-right hover:border-primary-300 transition-colors" onClick={() => navigate('/content')}>
          <h3 className="card-title mb-3"><Video size={16} className="text-pink-600" /> نشاط المحتوى</h3>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">منشور</span><span className="font-bold text-green-600">{publishedContent.length}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">قيد الإنتاج</span><span className="font-bold">{inProduction}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">إجمالي الأفكار</span><span className="font-bold">{state.contentIdeas.length}</span></div>
          </div>
        </button>

        {/* Finance */}
        <button className="card text-right hover:border-primary-300 transition-colors" onClick={() => navigate('/finance')}>
          <h3 className="card-title mb-3"><DollarSign size={16} className="text-green-600" /> المالية</h3>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">إيرادات مسجلة</span><span className="font-bold text-green-600">{formatMoney(totalRevenue, settings.currency)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">مصروفات</span><span className="font-bold text-red-600">{formatMoney(totalExpenses, settings.currency)}</span></div>
            <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">الصافي</span><span className={`font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatMoney(netProfit, settings.currency)}</span></div>
          </div>
        </button>

        {/* Decisions */}
        <button className="card text-right hover:border-primary-300 transition-colors" onClick={() => navigate('/vision', { state: { tab: 'decisions' } })}>
          <h3 className="card-title mb-3"><ListChecks size={16} className="text-purple-600" /> قرارات مهمة</h3>
          {recentDecisions.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">لا توجد قرارات مسجلة بعد — سجّل القرارات الاستراتيجية لمشاركتها لاحقاً.</p>
          ) : (
            <div className="space-y-1.5 text-sm">
              {recentDecisions.map(d => (
                <div key={d.id} className="flex items-start gap-1.5">
                  <span className="text-[var(--color-text-muted)] text-xs shrink-0">{d.date}</span>
                  <span className="truncate text-xs">{d.title}</span>
                </div>
              ))}
            </div>
          )}
        </button>
      </div>

      {/* Priority + Activities */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="card">
          <h2 className="card-title mb-4">الأولوية الآن</h2>
          <div className="space-y-2 text-sm">
            {overdueTasks > 0 && (
              <button className="w-full flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-right hover:bg-red-100" onClick={() => navigate('/tasks')}>
                <AlertTriangle size={16} className="text-red-600 shrink-0" />
                <span><strong>{overdueTasks} مهمة متأخرة</strong> — راجع المواعيد فوراً</span>
              </button>
            )}
            {blockedTasks > 0 && (
              <button className="w-full flex items-center gap-2 p-2.5 bg-orange-50 border border-orange-200 rounded-lg text-right hover:bg-orange-100" onClick={() => navigate('/tasks')}>
                <AlertTriangle size={16} className="text-orange-600 shrink-0" />
                <span><strong>{blockedTasks} مهمة محجوزة</strong> — تبعياتها لم تكتمل</span>
              </button>
            )}
            {state.leads.filter(l => l.nextFollowUp && l.nextFollowUp <= today && l.stage !== 'won' && l.stage !== 'lost').length > 0 && (
              <button className="w-full flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-right hover:bg-amber-100" onClick={() => navigate('/crm')}>
                <Clock size={16} className="text-amber-600 shrink-0" />
                <span><strong>متابعات عملاء مستحقة</strong> — تواصل معهم اليوم</span>
              </button>
            )}
            {overdueTasks === 0 && blockedTasks === 0 && state.leads.filter(l => l.nextFollowUp && l.nextFollowUp <= today && l.stage !== 'won' && l.stage !== 'lost').length === 0 && (
              <p className="muted-block">لا توجد إجراءات عاجلة — كل المواعيد ضمن النطاق. 👍</p>
            )}
            {priorityTasks[0] && (
              <button className="w-full flex items-center gap-2 p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-right hover:bg-blue-100" onClick={() => navigate('/tasks', { state: { openId: priorityTasks[0].id, searchType: 'task' } })}>
                <Target size={16} className="text-blue-600 shrink-0" />
                <span>التالي: <strong>{priorityTasks[0].title}</strong></span>
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="card-title"><Activity size={16} /> النشاط الأخير</h2>
            <button onClick={() => setShowAllActivities(true)} className="text-sm text-primary-600 hover:underline">سجل كامل</button>
          </div>
          {recentActivities.length === 0 ? (
            <p className="muted-block">لا يوجد نشاط بعد — سيُسجَّل تلقائياً عند إضافة المهام والإنجازات.</p>
          ) : (
            <div className="space-y-2">
              {recentActivities.map(activity => (
                <div key={activity.id} className="flex items-start gap-2 text-sm">
                  <span className="text-[var(--color-text-muted)] whitespace-nowrap text-xs">
                    {formatDateTime(activity.date, settings)}
                  </span>
                  <span className="min-w-0">{activity.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card mb-6">
        <h2 className="card-title mb-4">إجراءات سريعة</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button onClick={() => setShowQuickTask(true)} className="btn btn-secondary justify-center">
            <Plus size={16} /> مهمة جديدة
          </button>
          <button onClick={() => navigate('/team')} className="btn btn-secondary justify-center">
            <Users size={16} /> إضافة عضو
          </button>
          <button onClick={() => navigate('/crm')} className="btn btn-secondary justify-center">
            <Target size={16} /> عميل محتمل
          </button>
          <button onClick={() => navigate('/content')} className="btn btn-secondary justify-center">
            <Video size={16} /> فكرة محتوى
          </button>
          <button onClick={() => navigate('/projects')} className="btn btn-secondary justify-center">
            <FolderOpen size={16} /> مشروع جديد
          </button>
          <button onClick={() => navigate('/vision', { state: { tab: 'decisions' } })} className="btn btn-secondary justify-center">
            <ListChecks size={16} /> تسجيل قرار
          </button>
          <button onClick={() => navigate('/milestones')} className="btn btn-secondary justify-center">
            <CheckCircle size={16} /> الإنجازات
          </button>
          <button onClick={() => navigate('/finance')} className="btn btn-secondary justify-center">
            <DollarSign size={16} /> سجل مالي
          </button>
        </div>
      </div>

      {/* Data Management */}
      <div className="card">
        <h2 className="card-title mb-3"><Download size={16} /> إدارة البيانات</h2>
        <p className="text-sm text-[var(--color-text-muted)] mb-3">
          جميع البيانات محفوظة محلياً في المتصفح. للنسخ الاحتياطي الكامل (مع الصور) استخدم الإعدادات.
        </p>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => { exportData(state); toast.success('تم تصدير نسخة JSON'); }} className="btn btn-secondary">
            <Download size={16} /> تصدير JSON سريع
          </button>
          <label className="btn btn-secondary cursor-pointer">
            استعادة نسخة JSON
            <input ref={fileInputRef} type="file" accept=".json" onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              const reader = new FileReader();
              reader.onload = async (ev) => {
                try {
                  const imported = JSON.parse(ev.target.result);
                  if (typeof imported !== 'object' || Array.isArray(imported) || imported === null) {
                    toast.error('ملف النسخة الاحتياطية غير صالح');
                    return;
                  }
                  const ok = await confirm({
                    title: 'استعادة نسخة',
                    message: 'سيتم استبدال البيانات الحالية بمحتوى الملف. هل أنت متأكد؟',
                    confirmLabel: 'استعادة',
                    danger: true,
                  });
                  if (!ok) return;
                  dispatch({ type: 'SET_DATA', payload: imported });
                  toast.success('تمت الاستعادة');
                } catch {
                  toast.error('فشل قراءة الملف — تأكد أنه JSON صالح');
                }
              };
              reader.readAsText(file);
            }} className="hidden" />
          </label>
          <button onClick={handleClearData} className="btn btn-secondary text-red-600">
            مسح جميع البيانات
          </button>
          <button onClick={() => navigate('/settings')} className="btn btn-secondary">
            الإعدادات الكاملة
          </button>
        </div>
      </div>

      {/* Quick Task Modal */}
      <Modal isOpen={showQuickTask} onClose={() => setShowQuickTask(false)} title="إضافة مهمة سريعة">
        <div className="space-y-4">
          <div>
            <label className="form-label" htmlFor="quick-task-title">عنوان المهمة</label>
            <input
              id="quick-task-title"
              type="text"
              value={newTaskTitle}
              onChange={e => setNewTaskTitle(e.target.value)}
              placeholder="أدخل عنوان المهمة..."
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleAddQuickTask()}
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleAddQuickTask} className="btn btn-primary">إضافة</button>
            <button onClick={() => setShowQuickTask(false)} className="btn btn-secondary">إلغاء</button>
            <button onClick={() => { setShowQuickTask(false); navigate('/tasks'); }} className="btn btn-secondary">
              فتح صفحة المهام
            </button>
          </div>
        </div>
      </Modal>

      {/* Full Activity Log Modal */}
      <Modal isOpen={showAllActivities} onClose={() => setShowAllActivities(false)} title="سجل النشاط الكامل" size="lg">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <label className="form-label mb-0 shrink-0" htmlFor="activity-filter">النوع:</label>
            <select id="activity-filter" value={activityFilter} onChange={e => setActivityFilter(e.target.value)} className="w-auto">
              <option value="all">الكل</option>
              {activityTypeOptions.map(t => (
                <option key={t} value={t}>{ACTIVITY_TYPE_LABELS[t] || t}</option>
              ))}
            </select>
            <span className="text-xs text-[var(--color-text-muted)] mr-auto">{filteredActivities.length} حدث</span>
          </div>
          {filteredActivities.length === 0 ? (
            <p className="muted-block">لا توجد أحداث مسجلة لهذا النوع.</p>
          ) : (
            <div className="space-y-1.5 max-h-[55vh] overflow-y-auto pl-1">
              {filteredActivities.map(a => (
                <div key={a.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-[var(--color-surface-hover)] text-sm">
                  <span className="badge badge-neutral shrink-0">{ACTIVITY_TYPE_LABELS[a.type] || a.type}</span>
                  <span className="flex-1 min-w-0">{a.message}</span>
                  <span className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">{formatDateTime(a.date, settings)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="form-hint">
            يُسجَّل النظام الإنجازات والتغييرات المهمة (بما فيها تجاوزات التبعيات) — هذا سجل جزئي وليس سجلاً تدقيقياً كاملاً.
          </p>
        </div>
      </Modal>
    </div>
  );
}
