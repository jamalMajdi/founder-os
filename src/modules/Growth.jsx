import React from 'react';
import { useApp } from '../contexts/AppContext';
import PageHeader from '../components/PageHeader';

export default function Growth() {
  const { state, dispatch } = useApp();

  const stages = [
    {
      id: 'foundation',
      title: 'المرحلة 1: التأسيس',
      color: '#3b82f6',
      icon: '🏗️',
      items: [
        { key: 'team_established', label: 'تأسيس الفريق', milestoneHint: 'راجع إنجاز: تأسيس فريق التأسيس' },
        { key: 'brand_launched', label: 'إطلاق العلامة التجارية', milestoneHint: 'راجع إنجاز: اعتماد اسم العلامة + الهوية البصرية' },
        { key: 'portfolio_created', label: 'إنشاء المحفظة', milestoneHint: 'راجع إنجاز: إكمال أول مشروع للمحفظة' },
        { key: 'first_client', label: 'الحصول على أول عميل', milestoneHint: 'راجع إنجاز: أول عميل حقيقي' },
        { key: 'first_project_delivered', label: 'تسليم أول مشروع حقيقي', milestoneHint: 'راجع إنجاز: تسليم أول مشروع عميل' },
        { key: 'initial_content', label: 'نشر محتوى أولي', milestoneHint: 'راجع إنجاز: نشر أول فيديو تعليمي' },
      ],
    },
    {
      id: 'growth',
      title: 'المرحلة 2: النمو',
      color: '#22c55e',
      icon: '📈',
      items: [
        { key: 'repeat_clients', label: 'عملاء متكررون', milestoneHint: 'راجع إنجاز: أول عميل متكرر' },
        { key: 'positive_testimonials', label: 'شهادات إيجابية', milestoneHint: 'راجع إنجاز: أول شهادة عميل' },
        { key: 'improved_offerings', label: 'تحسين العروض', milestoneHint: 'بناءً على ملاحظات العملاء' },
        { key: 'recurring_revenue', label: 'إيرادات متكررة', milestoneHint: 'راجع إنجاز: أول إيرادات متكررة' },
        { key: 'strong_portfolio', label: 'محفظة قوية', milestoneHint: '3+ مشاريع موثقة' },
        { key: 'improved_processes', label: 'عمليات فريق محسنة', milestoneHint: 'معايير تقنية + سير عمل واضح' },
        { key: 'business_partnerships', label: 'شراكات أعمال', milestoneHint: 'شراكات مع جهات خارجية' },
      ],
    },
    {
      id: 'expansion',
      title: 'المرحلة 3: التوسع',
      color: '#8b5cf6',
      icon: '🚀',
      items: [
        { key: 'company_registration', label: 'تقييم تسجيل شركة رسمي', milestoneHint: 'استشارة قانونية + قرار' },
        { key: 'own_products', label: 'تطوير منتجات برمجية خاصة', milestoneHint: 'منتج واحد على الأقل في التطوير' },
        { key: 'saas_exploration', label: 'استكشاف فرص SaaS', milestoneHint: 'دراسة جدوى أولية' },
        { key: 'team_expansion', label: 'توسيع الفريق عند الحاجة', milestoneHint: 'إضافة أعضاء جدد' },
        { key: 'strategic_partnerships', label: 'شراكات استراتيجية', milestoneHint: 'شراكات على مستوى أعلى' },
        { key: 'new_markets', label: 'دخول أسواق جديدة', milestoneHint: 'أسواق أو قطاعات إضافية' },
        { key: 'product_revenue', label: 'إيرادات منتجات متكررة', milestoneHint: 'دخل من منتجات خاصة' },
      ],
    },
  ];

  const getChecked = (stageId, itemKey) => {
    const stageChecklist = state.checklists?.[`growth_${stageId}`] || {};
    return stageChecklist[itemKey] || false;
  };

  const setChecked = (stageId, itemKey, value) => {
    const current = { ...(state.checklists?.[`growth_${stageId}`] || {}) };
    current[itemKey] = value;
    dispatch({
      type: 'SET_DATA',
      payload: { checklists: { ...(state.checklists || {}), [`growth_${stageId}`]: current } },
    });
  };

  const getStageProgress = (stage) => {
    const total = stage.items.length;
    const completed = stage.items.filter(item => getChecked(stage.id, item.key)).length;
    return { total, completed, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  const overallCompleted = stages.reduce((sum, stage) => sum + stage.items.filter(item => getChecked(stage.id, item.key)).length, 0);
  const overallTotal = stages.reduce((sum, stage) => sum + stage.items.length, 0);
  const overallPercent = overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0;

  // Next unchecked item per stage — guidance from actual recorded state
  const nextSteps = stages
    .map((stage) => {
      const next = stage.items.find((item) => !getChecked(stage.id, item.key));
      return next ? { stage, item: next } : null;
    })
    .filter(Boolean);

  return (
    <div className="fade-in">
      <PageHeader
        title="النمو والتوسع"
        subtitle="المسار طويل المدى للاستوديو — التقدم يدوي ومبني على الإنجاز الفعلي"
      />

      {/* Overall Progress + next guidance */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="card-title">التقدم الإجمالي</h2>
          <span className="text-2xl font-bold text-primary-600 tabular-nums">{overallPercent}%</span>
        </div>
        <div className="progress-bar mb-2" style={{ height: 10 }}>
          <div className="progress-bar-fill bg-primary-500" style={{ width: `${overallPercent}%` }} />
        </div>
        <p className="text-sm text-[var(--color-text-muted)] mb-3">{overallCompleted} من {overallTotal} هدف محقق</p>
        {nextSteps.length > 0 && (
          <div className="border-t border-[var(--color-border)] pt-3">
            <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-2">الخطوات التالية (من حالتك المسجلة):</p>
            <div className="space-y-1.5">
              {nextSteps.slice(0, 3).map(({ stage, item }) => (
                <div key={`${stage.id}-${item.key}`} className="flex items-center gap-2 text-sm p-2 bg-[var(--color-surface-secondary)] rounded-lg">
                  <span>{stage.icon}</span>
                  <span className="font-medium">{item.label}</span>
                  <span className="text-xs text-[var(--color-text-muted)]">— {stage.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Stages */}
      <div className="space-y-6">
        {stages.map((stage, stageIndex) => {
          const progress = getStageProgress(stage);
          return (
            <div key={stage.id} className="card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{stage.icon}</span>
                  <div>
                    <h2 className="font-bold text-lg">{stage.title}</h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {stageIndex === 0 ? 'الأهداف الحالية' : stageIndex === 1 ? 'أهداف متوسطة المدى' : 'أهداف طويلة المدى'}
                      {' — '}{progress.completed}/{progress.total} محقق
                    </p>
                  </div>
                </div>
                <span className="text-xl font-bold" style={{ color: stage.color }}>{progress.percent}%</span>
              </div>

              <div className="progress-bar mb-4" style={{ height: 6 }}>
                <div className="progress-bar-fill" style={{ width: `${progress.percent}%`, background: stage.color }} />
              </div>

              <div className="grid md:grid-cols-2 gap-2">
                {stage.items.map((item) => {
                  const checked = getChecked(stage.id, item.key);
                  return (
                    <label key={item.key} className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-green-50 border border-green-200' : 'hover:bg-[var(--color-surface-hover)] border border-transparent'}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => setChecked(stage.id, item.key, e.target.checked)}
                        className="w-4 h-4 mt-0.5"
                      />
                      <div className="flex-1">
                        <span className={`text-sm ${checked ? 'text-green-800 line-through' : ''}`}>{item.label}</span>
                        <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{item.milestoneHint}</p>
                      </div>
                      {checked && <span className="text-green-600 text-xs font-medium">✓ محقق</span>}
                    </label>
                  );
                })}
              </div>

              {stageIndex > 0 && progress.percent === 0 && (
                <p className="text-xs text-[var(--color-text-muted)] mt-3 bg-gray-50 p-2 rounded">
                  أهداف مستقبلية — لا يتم التركيز عليها إلا بعد إنجاز المرحلة السابقة.
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="card mt-6 bg-amber-50 border-amber-200">
        <p className="text-sm text-amber-800">
          <strong>ملاحظة:</strong> هذه المراحل توجيهية. يتم الانتقال بينها بناءً على الإنجاز الفعلي وليس مرور الوقت.
          كل هدف يتطلب توثيقاً حقيقياً — لا يتم اعتباره محققاً إلا بتأكيد المؤسس.
        </p>
      </div>
    </div>
  );
}
