import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { DEFAULT_STRATEGY } from '../data/store';
import { Plus, Edit2, Trash2, Eye, Target, Award, Save } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const defaultObjectives = [
  { id: 'obj1', title: 'تشكيل فريق التأسيس', description: 'بناء فريق أساسي من 6 أعضاء مؤسسين', successCriteria: 'فريق مكتمل مع تحديد المسؤوليات', status: 'in_progress', progress: 0, stage: 'formation' },
  { id: 'obj2', title: 'بناء السمعة والمحفظة', description: 'إنشاء محفظة مشاريع قوية وبناء سمعة تقنية', successCriteria: '3 مشاريع في المحفظة مع محتوى تعليمي', status: 'pending', progress: 0, stage: 'reputation' },
  { id: 'obj3', title: 'توليد الإيرادات', description: 'الحصول على عملاء حقيقيين وتحقيق دخل مستدام', successCriteria: 'عميل حقيقي واحد على الأقل مع مشروع مسلّم', status: 'pending', progress: 0, stage: 'revenue' },
  { id: 'obj4', title: 'التوسع وتطوير المنتجات', description: 'التحول لشركة تقنية مع منتجات خاصة', successCriteria: 'منتج خاص واحد على الأقل في مرحلة التطوير', status: 'pending', progress: 0, stage: 'expansion' },
];

const stageLabels = {
  formation: 'المرحلة 1: تشكيل الفريق',
  reputation: 'المرحلة 2: بناء السمعة والمحفظة',
  revenue: 'المرحلة 3: توليد الإيرادات',
  expansion: 'المرحلة 4: التوسع وتطوير المنتجات',
};

const businessPrinciples = [
  { id: 1, title: 'الجودة قبل الكمية', description: 'نقدم حلول عالية الجودة بدلاً من الكثير من الحلول المتوسطة' },
  { id: 2, title: 'رضا العميل', description: 'رضا العميل هو معيار نجاحنا الأساسي' },
  { id: 3, title: 'التواصل المهني', description: 'نحافظ على تواصل واضح ومستمر مع جميع الأطراف' },
  { id: 4, title: 'التعلم المستمر', description: 'نطور مهاراتنا باستمرار ونتعلم من كل تجربة' },
  { id: 5, title: 'الاستخدام المسؤول للذكاء الاصطناعي', description: 'نستخدم AI كأداة مساعدة مع الحفاظ على المسؤولية الهندسية' },
  { id: 6, title: 'الملكية والمساءلة الواضحة', description: 'كل مهمة لها مسؤول محدد ومعايير واضحة' },
  { id: 7, title: 'الترتيبات المالية الشفافة', description: 'نظام مالي واضح وعادل لجميع الأطراف' },
  { id: 8, title: 'النمو المستدام', description: 'ننمو بشكل مستدام وقابل للاستمرار' },
];

const STRATEGY_FIELDS = [
  { key: 'targetMarket', label: 'السوق المستهدف', placeholder: 'القطاعات والأسواق التي نخدمها…' },
  { key: 'idealCustomer', label: 'العميل المثالي (ICP)', placeholder: 'وصف تفصيلي لمن نخدم…' },
  { key: 'positioning', label: 'التموضع التنافسي', placeholder: 'كيف نختلف في ذهن العميل؟' },
  { key: 'differentiation', label: 'عناصر التميز', placeholder: 'ما الذي يجعلنا خياراً مختلفاً؟' },
  { key: 'shortTerm', label: 'الأهداف قصيرة المدى (90 يوم)', placeholder: 'نتائج قابلة للقياس…' },
  { key: 'longTerm', label: 'الأهداف طويلة المدى', placeholder: 'أين نريد أن نكون؟' },
];

export default function Vision() {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();

  const [activeTab, setActiveTab] = useState(location.state?.tab || 'vision');
  const [editingStrategy, setEditingStrategy] = useState(false);
  const [strategyDraft, setStrategyDraft] = useState({});
  const [showDecisionForm, setShowDecisionForm] = useState(false);
  const [editingDecision, setEditingDecision] = useState(null);
  const [objectiveDraft, setObjectiveDraft] = useState(null);

  const emptyDecision = {
    title: '', description: '', date: new Date().toISOString().split('T')[0],
    owner: '', reasoning: '', status: 'approved', relatedModules: '',
    context: '', options: '', followUp: 'none',
  };
  const [decisionForm, setDecisionForm] = useState(emptyDecision);

  const strategy = { ...DEFAULT_STRATEGY, ...(state.strategy || {}) };
  const objectives = state.objectives.length > 0 ? state.objectives : defaultObjectives;

  // Persist default objectives once so they become editable
  useEffect(() => {
    if (state.objectives.length === 0) {
      dispatch({ type: 'SET_DATA', payload: { objectives: defaultObjectives } });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Honor navigation state (dashboard "decisions" link)
  useEffect(() => {
    if (location.state?.tab) {
      setActiveTab(location.state.tab);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, navigate, location.pathname]);

  // Open a specific decision (global search)
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'decision') {
      const d = state.decisions.find(x => x.id === openId);
      if (d) {
        setActiveTab('decisions');
        setEditingDecision(d);
        setDecisionForm({ ...emptyDecision, ...d });
        setShowDecisionForm(true);
      }
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const tabs = [
    { id: 'vision', label: 'الرؤية والرسالة' },
    { id: 'strategy', label: 'الاستراتيجية' },
    { id: 'objectives', label: 'الأهداف الاستراتيجية' },
    { id: 'decisions', label: 'سجل القرارات' },
    { id: 'principles', label: 'مبادئ العمل' },
  ];

  const startEditStrategy = () => {
    setStrategyDraft({ ...strategy });
    setEditingStrategy(true);
  };

  const saveStrategy = () => {
    dispatch({ type: 'SET_DATA', payload: { strategy: strategyDraft } });
    setEditingStrategy(false);
    toast.success('تم حفظ الاستراتيجية');
  };

  const handleSaveDecision = () => {
    if (!decisionForm.title.trim()) { toast.warning('عنوان القرار إجباري'); return; }
    if (editingDecision) {
      dispatch({ type: 'UPDATE_DECISION', payload: { ...editingDecision, ...decisionForm } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_DECISION', payload: decisionForm });
      toast.success('تم تسجيل القرار');
    }
    setShowDecisionForm(false);
    setEditingDecision(null);
    setDecisionForm(emptyDecision);
  };

  const handleDeleteDecision = async (id) => {
    const ok = await confirm({ message: 'حذف هذا القرار؟', confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_DECISION', payload: id });
    toast.success('تم الحذف');
  };

  const saveObjective = () => {
    if (!objectiveDraft) return;
    if (!objectiveDraft.title.trim()) { toast.warning('عنوان الهدف إجباري'); return; }
    const next = state.objectives.map(o => (o.id === objectiveDraft.id ? objectiveDraft : o));
    dispatch({ type: 'SET_DATA', payload: { objectives: next } });
    setObjectiveDraft(null);
    toast.success('تم حفظ الهدف');
  };

  const statusBadge = (status) => (
    <span className={`badge ${status === 'completed' ? 'badge-success' : status === 'in_progress' ? 'badge-primary' : 'badge-neutral'}`}>
      {status === 'completed' ? 'مكتمل' : status === 'in_progress' ? 'قيد التنفيذ' : 'لم يبدأ'}
    </span>
  );

  const followUpLabel = (f) => ({
    none: 'بدون متابعة', pending: 'بانتظار متابعة', reviewing: 'قيد المراجعة', done: 'تمت المتابعة',
  }[f] || 'بدون متابعة');

  return (
    <div className="fade-in">
      <PageHeader
        title="الرؤية والاستراتيجية"
        subtitle="التوجيه الاستراتيجي للاستوديو — قابل للتحديث مع تطور الفكرة"
      />

      {/* Tabs */}
      <div className="tabs" role="tablist">
        {tabs.map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-btn ${activeTab === tab.id ? 'is-active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Vision & Mission */}
      {activeTab === 'vision' && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Eye size={20} className="text-primary-600" />
                <h2 className="text-lg font-semibold">الرؤية</h2>
              </div>
              <button className="btn btn-sm btn-secondary" onClick={() => { startEditStrategy(); }}>
                <Edit2 size={13} /> تعديل
              </button>
            </div>
            <p className="text-[var(--color-text-secondary)] leading-relaxed">{strategy.vision}</p>
          </div>

          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Target size={20} className="text-primary-600" />
              <h2 className="text-lg font-semibold">الرسالة</h2>
            </div>
            <p className="text-[var(--color-text-secondary)] leading-relaxed">{strategy.mission}</p>
          </div>

          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Award size={20} className="text-primary-600" />
              <h2 className="text-lg font-semibold">فلسفة التطوير</h2>
            </div>
            <p className="text-[var(--color-text-secondary)] leading-relaxed">
              AI-First Development, Human-Led Engineering — التطوير المدعوم بالذكاء الاصطناعي مع قيادة بشرية مسؤولة.
            </p>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold mb-3">القرارات الاستراتيجية المعتمدة</h2>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr><th>القرار</th><th>الاتجاه المعتمد</th></tr>
                </thead>
                <tbody>
                  <tr><td className="font-medium">نموذج العمل</td><td>استوديو تطوير برمجيات</td></tr>
                  <tr><td className="font-medium">حجم الفريق</td><td>6 أعضاء كحد أقصى</td></tr>
                  <tr><td className="font-medium">هيكل الفريق</td><td>أعضاء مؤسسون أساسيون</td></tr>
                  <tr><td className="font-medium">السوق</td><td>بدون قيود جغرافية</td></tr>
                  <tr><td className="font-medium">الأولوية الأولى</td><td>الخبرة الحقيقية ومحفظة قوية</td></tr>
                  <tr><td className="font-medium">الأولوية الثانية</td><td>توليد الإيرادات</td></tr>
                  <tr><td className="font-medium">الاتجاه طويل المدى</td><td>شركة تقنية ومنتجات خاصة</td></tr>
                  <tr><td className="font-medium">فلسفة التطوير</td><td>AI-First, Human-Led</td></tr>
                  <tr><td className="font-medium">استراتيجية المحتوى</td><td>علامة الفريق أولاً، ثم الشخصي</td></tr>
                  <tr><td className="font-medium">الجدول الزمني</td><td>أول 90 يوم</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Strategy details (editable) */}
      {activeTab === 'strategy' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {editingStrategy ? (
              <div className="flex gap-2">
                <button className="btn btn-primary" onClick={saveStrategy}><Save size={14} /> حفظ</button>
                <button className="btn btn-secondary" onClick={() => setEditingStrategy(false)}>إلغاء</button>
              </div>
            ) : (
              <button className="btn btn-secondary" onClick={startEditStrategy}><Edit2 size={14} /> تعديل الحقول</button>
            )}
          </div>
          {STRATEGY_FIELDS.map((f) => (
            <div key={f.key} className="card">
              <label className="form-label" htmlFor={`strategy-${f.key}`}>{f.label}</label>
              {editingStrategy ? (
                <textarea
                  id={`strategy-${f.key}`}
                  rows={3}
                  value={strategyDraft[f.key] || ''}
                  onChange={(e) => setStrategyDraft({ ...strategyDraft, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                />
              ) : (
                <p className={`text-sm ${strategy[f.key] ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-muted)] italic'}`}>
                  {strategy[f.key] || 'لم يُحدد بعد — اضغط «تعديل الحقول» لإدخال هذه المعلومات.'}
                </p>
              )}
            </div>
          ))}
          <p className="form-hint">
            هذه الحقول تُحفظ محلياً وتساعدك لاحقاً في صياغة العروض ومحتوى المحتوى وقرارات التوسع.
          </p>
        </div>
      )}

      {/* Objectives */}
      {activeTab === 'objectives' && (
        <div className="space-y-4">
          {objectives.map((obj) => (
            <div key={obj.id} className="card">
              <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                <h3 className="font-semibold">{stageLabels[obj.stage] || obj.title}</h3>
                <div className="flex items-center gap-2">
                  {statusBadge(obj.status)}
                  <button className="btn btn-sm btn-secondary" onClick={() => setObjectiveDraft({ ...obj })}>
                    <Edit2 size={13} /> تعديل
                  </button>
                </div>
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] mb-2">{obj.description}</p>
              <div className="text-sm mb-2">
                <span className="text-[var(--color-text-muted)]">معايير النجاح:</span> {obj.successCriteria}
              </div>
              <div className="flex items-center gap-3">
                <div className="progress-bar flex-1">
                  <div className="progress-bar-fill bg-primary-500" style={{ width: `${obj.progress || 0}%` }} />
                </div>
                <span className="text-xs font-bold tabular-nums">{obj.progress || 0}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Decisions */}
      {activeTab === 'decisions' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={() => { setEditingDecision(null); setDecisionForm(emptyDecision); setShowDecisionForm(true); }} className="btn btn-primary">
              <Plus size={16} /> تسجيل قرار
            </button>
          </div>

          {state.decisions.length === 0 ? (
            <div className="card empty-state">
              <p className="empty-state-title">لا توجد قرارات مسجلة بعد</p>
              <p className="empty-state-desc">سجّل القرارات المهمة (الاستراتيجية، الهيكلية، المالية) مع سياقها وبدائلها — ستكون مرجعاً عند النقاش لاحقاً.</p>
              <button className="btn btn-primary mt-4" onClick={() => setShowDecisionForm(true)}><Plus size={16} /> تسجيل أول قرار</button>
            </div>
          ) : (
            <div className="space-y-3">
              {state.decisions.map(d => (
                <div key={d.id} className="card">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{d.title}</h3>
                        <span className={`badge ${d.status === 'approved' ? 'badge-success' : d.status === 'pending' ? 'badge-warning' : 'badge-neutral'}`}>
                          {d.status === 'approved' ? 'معتمد' : d.status === 'pending' ? 'معلق' : 'مؤرشف'}
                        </span>
                        {d.followUp && d.followUp !== 'none' && (
                          <span className="badge badge-primary">متابعة: {followUpLabel(d.followUp)}</span>
                        )}
                      </div>
                      {d.description && <p className="text-sm text-[var(--color-text-secondary)] mt-1">{d.description}</p>}
                      {d.context && <p className="text-sm text-[var(--color-text-muted)] mt-1"><strong>السياق:</strong> {d.context}</p>}
                      {d.options && <p className="text-sm text-[var(--color-text-muted)] mt-1"><strong>البدائل:</strong> {d.options}</p>}
                      {d.reasoning && <p className="text-sm text-[var(--color-text-muted)] mt-1"><strong>التبرير:</strong> {d.reasoning}</p>}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setEditingDecision(d); setDecisionForm({ ...emptyDecision, ...d }); setShowDecisionForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => handleDeleteDecision(d.id)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-2 text-xs text-[var(--color-text-muted)] flex-wrap">
                    <span>التاريخ: {d.date}</span>
                    <span>المالك: {d.owner || '-'}</span>
                    {d.relatedModules && <span>المرتبط بـ: {d.relatedModules}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Principles */}
      {activeTab === 'principles' && (
        <div className="grid md:grid-cols-2 gap-4">
          {businessPrinciples.map(p => (
            <div key={p.id} className="card">
              <h3 className="font-semibold text-sm">{p.title}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] mt-1">{p.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Strategy Edit Modal */}
      <Modal isOpen={editingStrategy} onClose={() => setEditingStrategy(false)} title="تعديل الرؤية والرسالة" size="lg">
        <div className="space-y-4">
          <div>
            <label className="form-label" htmlFor="edit-vision">الرؤية</label>
            <textarea id="edit-vision" rows={3} value={strategyDraft.vision || ''} onChange={e => setStrategyDraft({ ...strategyDraft, vision: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="edit-mission">الرسالة</label>
            <textarea id="edit-mission" rows={3} value={strategyDraft.mission || ''} onChange={e => setStrategyDraft({ ...strategyDraft, mission: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={saveStrategy}><Save size={14} /> حفظ</button>
            <button className="btn btn-secondary" onClick={() => setEditingStrategy(false)}>إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Objective Edit Modal */}
      <Modal isOpen={!!objectiveDraft} onClose={() => setObjectiveDraft(null)} title="تعديل الهدف الاستراتيجي">
        {objectiveDraft && (
          <div className="space-y-4">
            <div>
              <label className="form-label" htmlFor="obj-title">العنوان *</label>
              <input id="obj-title" type="text" value={objectiveDraft.title} onChange={e => setObjectiveDraft({ ...objectiveDraft, title: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="obj-desc">الوصف</label>
              <textarea id="obj-desc" rows={2} value={objectiveDraft.description} onChange={e => setObjectiveDraft({ ...objectiveDraft, description: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="obj-criteria">معايير النجاح</label>
              <input id="obj-criteria" type="text" value={objectiveDraft.successCriteria} onChange={e => setObjectiveDraft({ ...objectiveDraft, successCriteria: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label" htmlFor="obj-status">الحالة</label>
                <select id="obj-status" value={objectiveDraft.status} onChange={e => setObjectiveDraft({ ...objectiveDraft, status: e.target.value })}>
                  <option value="pending">لم يبدأ</option>
                  <option value="in_progress">قيد التنفيذ</option>
                  <option value="completed">مكتمل</option>
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="obj-progress">التقدم ({objectiveDraft.progress || 0}%)</label>
                <input
                  id="obj-progress"
                  type="range" min="0" max="100" step="5"
                  value={objectiveDraft.progress || 0}
                  onChange={e => setObjectiveDraft({ ...objectiveDraft, progress: parseInt(e.target.value, 10) })}
                  className="mt-3"
                />
              </div>
            </div>
            <p className="form-hint">حدّد التقدم يدوياً بناءً على النتائج الفعلية — لا يُحتسب تلقائياً.</p>
            <div className="flex gap-2">
              <button className="btn btn-primary" onClick={saveObjective}>حفظ</button>
              <button className="btn btn-secondary" onClick={() => setObjectiveDraft(null)}>إلغاء</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Decision Form Modal */}
      <Modal isOpen={showDecisionForm} onClose={() => setShowDecisionForm(false)} title={editingDecision ? 'تعديل القرار' : 'تسجيل قرار جديد'} size="lg">
        <div className="space-y-4">
          <div>
            <label className="form-label" htmlFor="dec-title">عنوان القرار *</label>
            <input id="dec-title" type="text" value={decisionForm.title} onChange={e => setDecisionForm({ ...decisionForm, title: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="dec-context">السياق</label>
            <textarea id="dec-context" rows={2} value={decisionForm.context || ''} onChange={e => setDecisionForm({ ...decisionForm, context: e.target.value })} placeholder="ما الوضع الذي استدعي هذا القرار؟" />
          </div>
          <div>
            <label className="form-label" htmlFor="dec-desc">القرار / الوصف</label>
            <textarea id="dec-desc" rows={2} value={decisionForm.description} onChange={e => setDecisionForm({ ...decisionForm, description: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="dec-options">البدائل التي تم النظر فيها</label>
            <textarea id="dec-options" rows={2} value={decisionForm.options || ''} onChange={e => setDecisionForm({ ...decisionForm, options: e.target.value })} placeholder="خيار 1… خيار 2… ولماذا لم تُختار" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="dec-date">التاريخ</label>
              <input id="dec-date" type="date" value={decisionForm.date} onChange={e => setDecisionForm({ ...decisionForm, date: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="dec-owner">مالك القرار</label>
              <input id="dec-owner" type="text" value={decisionForm.owner} onChange={e => setDecisionForm({ ...decisionForm, owner: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="dec-reasoning">التبرير / السبب</label>
            <textarea id="dec-reasoning" rows={2} value={decisionForm.reasoning} onChange={e => setDecisionForm({ ...decisionForm, reasoning: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="dec-status">الحالة</label>
              <select id="dec-status" value={decisionForm.status} onChange={e => setDecisionForm({ ...decisionForm, status: e.target.value })}>
                <option value="approved">معتمد</option>
                <option value="pending">معلق</option>
                <option value="archived">مؤرشف</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="dec-followup">حالة المتابعة</label>
              <select id="dec-followup" value={decisionForm.followUp || 'none'} onChange={e => setDecisionForm({ ...decisionForm, followUp: e.target.value })}>
                <option value="none">بدون متابعة</option>
                <option value="pending">بانتظار متابعة</option>
                <option value="reviewing">قيد المراجعة</option>
                <option value="done">تمت المتابعة</option>
              </select>
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="dec-modules">مشروع / وحدة مرتبط</label>
            <input id="dec-modules" type="text" value={decisionForm.relatedModules} onChange={e => setDecisionForm({ ...decisionForm, relatedModules: e.target.value })} placeholder="مثال: العلامة التجارية، المالية…" />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSaveDecision} className="btn btn-primary">حفظ</button>
            <button onClick={() => setShowDecisionForm(false)} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
