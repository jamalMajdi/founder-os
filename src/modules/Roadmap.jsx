import React, { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { PRIORITY_LABELS, PRIORITY_COLORS, getUnmetDependencies } from '../data/store';
import { Lock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { CompletionModal, OverrideModal } from '../components/CompletionModals';
import { useToast } from '../components/ToastProvider';

const roadmapPhases = [
  {
    key: 'foundation',
    title: 'المرحلة 1 — التأسيس',
    days: 'اليوم 1-15',
    color: '#3b82f6',
    tasks: [
      'تحديد 5 أعضاء مؤسسين محتملين',
      'إجراء لقاءات تعريفية',
      'تقييم المهارات التقنية',
      'تقييم الالتزام',
      'اختيار الفريق الأساسي',
      'تحديد المسؤوليات التنظيمية',
      'تحديد قواعد التواصل الأولى',
      'الاتفاق على توقعات العمل',
      'إعداد اتفاقية العضوية',
      'بدء تسمية العلامة التجارية',
      'تحديد شخصية العلامة',
      'إنشاء مساحة العمل المشتركة',
      'تأسيس GitHub Organization',
      'تحديد المعايير التقنية',
    ],
    deliverables: ['فريق مؤسس أولي', 'هيكل تنظيمي', 'اتفاق عمل داخلي', 'قائمة تسمية أولية', 'مساحة عمل تقنية مشتركة'],
  },
  {
    key: 'brand_portfolio',
    title: 'المرحلة 2 — العلامة والمحفظة',
    days: 'اليوم 16-30',
    color: '#8b5cf6',
    tasks: [
      'إتمام اسم العلامة',
      'فحص توفر الاسم',
      'إنشاء الشعار',
      'تحديد ألوان العلامة',
      'تحديد الخطوط',
      'إعداد دليل الهوية',
      'إنشاء حسابات السوشيال ميديا',
      'بناء موقع الاستوديو',
      'اختيار مشروع المحفظة',
      'تحديد نطاق MVP',
      'إنشاء تصميم UI/UX أولي',
      'تطوير التطبيق التجريبي',
      'اختبار ونشر المشروع',
      'نشر أول إدخال في المحفظة',
    ],
    deliverables: ['علامة تجارية محددة', 'موقع إلكتروني', 'حسابات سوشيال', 'أول مشروع محفظة'],
  },
  {
    key: 'market_entry',
    title: 'المرحلة 3 — الدخول للسوق',
    days: 'اليوم 31-60',
    color: '#22c55e',
    tasks: [
      'تحديد ملفات العملاء المثاليين',
      'اختيار القطاعات الأولية',
      'بناء قائمة 30 prospect',
      'بحث مشاكل الأعمال',
      'إعداد قوالب التواصل',
      'التواصل مع 5 prospects أسبوعياً',
      'ترتيب اجتماعات اكتشاف',
      'إعداد باقات الخدمات',
      'إعداد نماذج العروض',
      'متابعة prospects',
      'التفاوض على أول فرصة',
      'الحصول على أول عميل حقيقي',
      'نشر محتوى تعليمي مستمر',
    ],
    deliverables: ['قاعدة بيانات prospects', 'عملية تواصل', 'اجتماعات عملاء', 'عروض', 'الهدف: أول عميل حقيقي'],
  },
  {
    key: 'delivery_growth',
    title: 'المرحلة 4 — التسليم والنمو',
    days: 'اليوم 61-90',
    color: '#f59e0b',
    tasks: [
      'إتمام اتفاق العميل الأول',
      'توثيق متطلبات المشروع',
      'تخطيط المشروع',
      'تصميم الحل',
      'تطوير التطبيق',
      'اختبار التطبيق',
      'مراجعة العميل',
      'تسليم المشروع',
      'جمع ملاحظات العميل',
      'طلب شهادة',
      'إنشاء دراسة حالة',
      'نشر توثيق المشروع',
      'مراجعة أداء الفريق',
      'مراجعة الأداء المالي',
      'تحسين استراتيجية الاكتساب',
      'إعداد خطة النمو التالية',
    ],
    deliverables: ['أول مشروع مسلّم', 'ملاحظات العميل', 'دراسة حالة منشورة', 'محفظة محدثة', 'مراجعة 90 يوم'],
  },
];

export default function Roadmap() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const [completionTask, setCompletionTask] = useState(null);
  const [overrideInfo, setOverrideInfo] = useState(null);

  // Initialize roadmap tasks if no tasks exist (first visit only)
  useEffect(() => {
    if (state.tasks.length === 0) {
      const tasksToCreate = [];
      roadmapPhases.forEach((phase) => {
        phase.tasks.forEach((taskTitle, taskIdx) => {
          tasksToCreate.push({
            title: taskTitle,
            phase: phase.key,
            priority: taskIdx < 3 ? 'high' : 'medium',
            status: 'not_started',
            assignee: '',
            dueDate: '',
          });
        });
      });
      tasksToCreate.forEach(task => {
        dispatch({ type: 'ADD_TASK', payload: task });
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getPhaseStats = (phaseKey) => {
    const tasks = state.tasks.filter(t => t.phase === phaseKey);
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, progress };
  };

  const handleToggle = (task, checked) => {
    if (checked) {
      const unmet = getUnmetDependencies(task, state.tasks);
      if (unmet.length > 0) {
        setOverrideInfo({ task, unmet });
        return;
      }
      setCompletionTask(task); // require notes + evidence
    } else {
      dispatch({
        type: 'UPDATE_TASK',
        payload: { ...task, status: 'not_started', completionDate: '', completionNotes: '', completionEvidence: '' },
      });
      toast.info('تمت إعادة فتح المهمة');
    }
  };

  const handleComplete = ({ notes, evidence }) => {
    if (!completionTask) return;
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        ...completionTask,
        status: 'completed',
        completionDate: new Date().toISOString().split('T')[0],
        completionNotes: notes,
        completionEvidence: evidence,
      },
    });
    setCompletionTask(null);
    toast.success('تم إكمال المهمة بالدليل');
  };

  const handleOverride = ({ explanation, evidence }) => {
    if (!overrideInfo) return;
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        ...overrideInfo.task,
        status: 'completed',
        overrideDependencies: true,
        overrideExplanation: explanation,
        overrideEvidence: evidence,
        completionDate: new Date().toISOString().split('T')[0],
        completionNotes: explanation,
        completionEvidence: evidence,
      },
    });
    setOverrideInfo(null);
    toast.warning('تم الإكمال بتجاوز التبعيات — سُجّل في سجل النشاط');
  };

  const totalAll = state.tasks.length;
  const completedAll = state.tasks.filter(t => t.status === 'completed').length;
  const overallPercent = totalAll > 0 ? Math.round((completedAll / totalAll) * 100) : 0;

  return (
    <div className="fade-in">
      <PageHeader
        title="خريطة الطريق — 90 يوم"
        subtitle="خطة التنفيذ الكاملة — جميع المهام قابلة للتعديل"
      />

      {/* Overall Progress */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="card-title">التقدم الإجمالي</h2>
          <span className="text-sm text-[var(--color-text-muted)]">{completedAll}/{totalAll} مهمة — <strong className="text-primary-600">{overallPercent}%</strong></span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-3">
          {roadmapPhases.map(phase => {
            const stats = getPhaseStats(phase.key);
            const circumference = 176;
            return (
              <div key={phase.key} className="text-center">
                <div className="relative w-16 h-16 mx-auto mb-2">
                  <svg className="w-16 h-16 transform -rotate-90" aria-hidden="true">
                    <circle cx="32" cy="32" r="28" stroke="#e2e8f0" strokeWidth="4" fill="none" />
                    <circle cx="32" cy="32" r="28" stroke={phase.color} strokeWidth="4" fill="none"
                      strokeDasharray={`${(stats.progress / 100) * circumference} ${circumference}`} strokeLinecap="round" />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">{stats.progress}%</span>
                </div>
                <p className="text-xs font-medium">{phase.days}</p>
                <p className="text-[11px] text-[var(--color-text-muted)]">{stats.completed}/{stats.total}</p>
              </div>
            );
          })}
        </div>
        {totalAll === 0 && (
          <p className="muted-block">جارٍ إنشاء مهام الخريطة…</p>
        )}
      </div>

      {/* Phases */}
      <div className="space-y-6">
        {roadmapPhases.map((phase, phaseIdx) => {
          const stats = getPhaseStats(phase.key);
          const phaseTasks = state.tasks.filter(t => t.phase === phase.key);
          return (
            <div key={phase.key} className="card">
              <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold shrink-0" style={{ background: phase.color }}>
                    {phaseIdx + 1}
                  </div>
                  <div>
                    <h2 className="font-bold text-lg">{phase.title}</h2>
                    <p className="text-sm text-[var(--color-text-muted)]">{phase.days} — {stats.completed}/{stats.total} مهمة</p>
                  </div>
                </div>
                <span className="text-2xl font-bold tabular-nums" style={{ color: phase.color }}>{stats.progress}%</span>
              </div>

              <div className="progress-bar mb-4" style={{ height: 8 }}>
                <div className="progress-bar-fill" style={{ width: `${stats.progress}%`, background: phase.color }} />
              </div>

              {/* Tasks */}
              <div className="space-y-1 mb-4">
                {phaseTasks.map(task => {
                  const unmet = task.status !== 'completed' ? getUnmetDependencies(task, state.tasks) : [];
                  const isBlocked = unmet.length > 0;
                  const isOverridden = task.overrideDependencies && task.status === 'completed';
                  return (
                    <div key={task.id} className={`flex items-center gap-3 p-2 rounded ${isBlocked ? 'bg-orange-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                      <input
                        type="checkbox"
                        checked={task.status === 'completed'}
                        onChange={(e) => handleToggle(task, e.target.checked)}
                        className="w-4 h-4 shrink-0"
                        aria-label={`إكمال ${task.title}`}
                      />
                      <span className={`flex-1 text-sm ${task.status === 'completed' ? 'line-through text-[var(--color-text-muted)]' : ''}`}>
                        {task.title}
                        {isOverridden && <span className="badge badge-purple text-[10px] mr-2">مكتمل بتجاوز</span>}
                      </span>
                      {isBlocked && <Lock size={12} className="text-orange-500 shrink-0" title="محجوز بسبب تبعيات" />}
                      <span className={`badge ${PRIORITY_COLORS[task.priority]} text-xs shrink-0`}>
                        {PRIORITY_LABELS[task.priority]}
                      </span>
                    </div>
                  );
                })}
                {phaseTasks.length === 0 && (
                  <p className="text-sm text-[var(--color-text-muted)]">سيتم إنشاء المهام تلقائياً عند فتح الخريطة لأول مرة</p>
                )}
              </div>

              {/* Deliverables */}
              <div className="border-t border-[var(--color-border)] pt-3">
                <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-2">المخرجات المتوقعة:</p>
                <div className="flex flex-wrap gap-2">
                  {phase.deliverables.map((d, i) => (
                    <span key={i} className="badge badge-neutral text-xs">{d}</span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card mt-6 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>ملاحظة:</strong> المهام لا تُكتمل تلقائياً بمرور الوقت. إكمال أي مهمة يتطلب
          ملاحظات + دليلاً حقيقياً، والمهام المحجوزة بتبعيات تتطلب إكمال تبعياتها أولاً
          أو تجاوزاً موثّقاً بتفسير. التواريخ والأولويات قابلة للتعديل من صفحة المهام.
        </p>
      </div>

      {/* Completion modal */}
      <CompletionModal
        task={completionTask}
        isOpen={!!completionTask}
        onClose={() => setCompletionTask(null)}
        onConfirm={handleComplete}
      />

      {/* Override modal */}
      <OverrideModal
        task={overrideInfo?.task}
        unmet={overrideInfo?.unmet || []}
        isOpen={!!overrideInfo}
        onClose={() => setOverrideInfo(null)}
        onConfirm={handleOverride}
      />
    </div>
  );
}
