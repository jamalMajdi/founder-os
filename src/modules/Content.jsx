import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { CONTENT_STAGE_LABELS, CONTENT_PILLARS } from '../data/store';
import { computeContentAnalytics, isMetricRecorded } from '../utils/analytics';
import { Plus, Edit2, Trash2, Search, Video, TrendingUp } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

export default function Content() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);
  const [filterStage, setFilterStage] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const emptyIdea = {
    title: '', category: '', platform: 'youtube', targetAudience: '',
    mainMessage: '', hook: '', script: '', callToAction: '',
    stage: 'idea', assignedTo: '', publishDate: '', publishUrl: '',
    views: '', engagement: '', notes: '',
  };
  const [formData, setFormData] = useState(emptyIdea);

  const productionWorkflow = Object.entries(CONTENT_STAGE_LABELS);
  const weeklySchedule = [
    { day: 'السبت', content: 'محتوى تقني تعليمي' },
    { day: 'الاثنين', content: 'نصيحة AI أو برمجة قصيرة' },
    { day: 'الأربعاء', content: 'تطوير مشروع أو خلف الكواليس' },
    { day: 'الجمعة', content: 'إنجاز الفريق أو دراسة حالة' },
  ];

  const analytics = computeContentAnalytics(state.contentIdeas);
  const publishedCount = analytics.publishedCount;

  const handleSave = () => {
    if (!formData.title.trim()) { toast.warning('عنوان المحتوى إجباري'); return; }
    // Metrics: empty string = NOT recorded (never stored as fake 0)
    const viewsRaw = formData.views;
    const engagementRaw = formData.engagement;
    const viewsRecorded = viewsRaw !== '' && viewsRaw !== null && viewsRaw !== undefined && !Number.isNaN(Number(viewsRaw));
    const engagementRecorded = engagementRaw !== '' && engagementRaw !== null && engagementRaw !== undefined && !Number.isNaN(Number(engagementRaw));
    const payload = {
      ...formData,
      views: viewsRecorded ? Number(viewsRaw) : undefined,
      viewsRecorded: viewsRecorded || undefined,
      engagement: engagementRecorded ? Number(engagementRaw) : undefined,
      engagementRecorded: engagementRecorded || undefined,
    };
    if (editingIdea) {
      dispatch({ type: 'UPDATE_CONTENT_IDEA', payload: { ...editingIdea, ...payload } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_CONTENT_IDEA', payload });
      toast.success('تمت إضافة الفكرة');
    }
    setShowForm(false);
    setEditingIdea(null);
    setFormData(emptyIdea);
  };

  const handleEdit = (idea) => {
    setEditingIdea(idea);
    setFormData({
      ...emptyIdea,
      ...idea,
      views: isMetricRecorded(idea, 'views') ? idea.views : '',
      engagement: isMetricRecorded(idea, 'engagement') ? idea.engagement : '',
    });
    setShowForm(true);
  };

  const handleDelete = async (idea) => {
    const ok = await confirm({ message: `حذف «${idea.title}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_CONTENT_IDEA', payload: idea.id });
    toast.success('تم الحذف');
  };

  const filteredIdeas = state.contentIdeas.filter(c => {
    if (filterStage !== 'all' && c.stage !== filterStage) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const hay = [c.title, c.mainMessage, c.hook, c.category].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const preparingCount = state.contentIdeas.filter(c => ['idea', 'research', 'script'].includes(c.stage)).length;
  const producingCount = state.contentIdeas.filter(c => ['recording', 'editing', 'review', 'ready'].includes(c.stage)).length;

  const statCard = (value, label, color) => (
    <div className="card text-center">
      <p className={`text-2xl font-bold ${color} tabular-nums`}>{value}</p>
      <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
    </div>
  );


  // Open an idea when navigated from global search
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'content') {
      const idea = state.contentIdeas.find(c => c.id === openId);
      // oxlint-disable-next-line react/set-state-in-effect -- open record once on search navigation
      if (idea) handleEdit(idea);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  return (
    <div className="fade-in">
      <PageHeader
        title="استوديو المحتوى"
        subtitle="إنتاج ونشر المحتوى التعليمي — من الفكرة حتى قياس الأداء"
        actions={
          <button onClick={() => { setEditingIdea(null); setFormData(emptyIdea); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> فكرة جديدة
          </button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statCard(state.contentIdeas.length, 'إجمالي الأفكار', 'text-primary-600')}
        {statCard(preparingCount, 'قيد التحضير', 'text-yellow-600')}
        {statCard(producingCount, 'قيد الإنتاج', 'text-blue-600')}
        {statCard(publishedCount, 'منشور', 'text-green-600')}
      </div>

      {/* Analytics — complete, transparent about missing data */}
      {publishedCount > 0 && (
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-card-title mb-0"><TrendingUp size={16} /> تحليلات المحتوى المنشور</h2>
            <span className="text-xs text-[var(--color-text-muted)]">محسوبة من السجلات — لا تُخزَّن قيم مشتقة</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-700 tabular-nums">{analytics.publishedCount}</p>
              <p className="text-xs text-green-600">محتوى منشور</p>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <p className="text-2xl font-bold text-blue-700 tabular-nums">{analytics.views.recordedCount > 0 ? analytics.views.total.toLocaleString() : '—'}</p>
              <p className="text-xs text-blue-600">إجمالي المشاهدات ({analytics.views.recordedCount}/{analytics.publishedCount} مسجل)</p>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <p className="text-2xl font-bold text-purple-700 tabular-nums">{analytics.engagement.recordedCount > 0 ? analytics.engagement.total.toLocaleString() : '—'}</p>
              <p className="text-xs text-purple-600">إجمالي التفاعل ({analytics.engagement.recordedCount}/{analytics.publishedCount} مسجل)</p>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <p className="text-2xl font-bold text-amber-700 tabular-nums">
                {analytics.views.average !== null ? analytics.views.average.toLocaleString() : '—'}
              </p>
              <p className="text-xs text-amber-600">
                متوسط المشاهدات
                {analytics.views.average !== null ? ` (${analytics.views.recordedCount} سجل)` : ' (لا بيانات)'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
            <div className="p-3 bg-[var(--color-surface-secondary)] rounded-lg text-center">
              <p className="text-lg font-bold tabular-nums">
                {analytics.engagement.average !== null ? analytics.engagement.average.toLocaleString() : '—'}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">
                متوسط التفاعل{analytics.engagement.average !== null ? ` (${analytics.engagement.recordedCount} سجل)` : ''}
              </p>
            </div>
            <div className="p-3 bg-[var(--color-surface-secondary)] rounded-lg text-center">
              <p className="text-lg font-bold tabular-nums">
                {analytics.views.recordedCount} / {analytics.publishedCount}
              </p>
              <p className="text-xs text-[var(--color-text-muted)]">عناصر لديها مشاهدات</p>
            </div>
            <div className="p-3 bg-[var(--color-surface-secondary)] rounded-lg text-center">
              <p className="text-lg font-bold tabular-nums text-amber-600">{analytics.views.missingCount}</p>
              <p className="text-xs text-[var(--color-text-muted)]">عناصر بلا مشاهدات مسجلة</p>
            </div>
          </div>

          {/* Performance comparison — only with recorded data */}
          {analytics.bestPerforming && (
            <div className="p-3 bg-indigo-50 rounded-lg mb-4 text-sm">
              <p className="font-medium text-indigo-800 mb-1">مقارنة الأداء (من {analytics.views.recordedCount} عنصر بمشاهدات مسجلة):</p>
              <p className="text-indigo-700">
                🔝 الأفضل: «{analytics.bestPerforming.item.title}» — {analytics.bestPerforming.views.toLocaleString()} مشاهدة
                {analytics.views.recordedCount > 1 && (
                  <> · 🔻 الأقل: «{analytics.worstPerforming.item.title}» — {analytics.worstPerforming.views.toLocaleString()} مشاهدة</>
                )}
              </p>
            </div>
          )}

          {/* By platform */}
          {analytics.byPlatform.length > 0 && (
            <div className="border-t border-[var(--color-border)] pt-3 mb-3">
              <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-2">حسب المنصة:</p>
              <div className="flex flex-wrap gap-2">
                {analytics.byPlatform.map(p => (
                  <div key={p.key} className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs">
                    <span className="font-medium">{p.label}</span>
                    <span className="text-[var(--color-text-muted)] mr-2">({p.count})</span>
                    {p.views.recordedCount > 0 && <span className="text-blue-600">{p.views.total.toLocaleString()} مشاهدة</span>}
                    {p.views.recordedCount === 0 && <span className="text-[var(--color-text-muted)]">بدون بيانات</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* By pillar */}
          {analytics.byPillar.length > 0 && (
            <div className="border-t border-[var(--color-border)] pt-3">
              <p className="text-xs font-semibold text-[var(--color-text-muted)] mb-2">حسب العمود المحتوائي:</p>
              <div className="flex flex-wrap gap-2">
                {analytics.byPillar.map(p => (
                  <div key={p.key} className="px-3 py-1.5 bg-gray-50 rounded-lg text-xs">
                    <span className="font-medium">{p.label}</span>
                    <span className="text-[var(--color-text-muted)] mr-2">({p.count})</span>
                    {p.views.recordedCount > 0 && <span className="text-blue-600">{p.views.total.toLocaleString()} مشاهدة</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-[var(--color-text-muted)] mt-3 italic">
            * القيم الفارغة لا تعني عدم وجود أداء — بل عدم تسجيل البيانات. لا يُحتسب أي متوسط إلا على العناصر التي
            سُجِّلت قيمها فعلياً. لا يعرض النظام «معدل تفاعل» لعدم وجود مقام موحّد له.
          </p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div className="flex gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1">
                <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="بحث في المحتوى…"
                  className="pr-8"
                  aria-label="بحث في المحتوى"
                />
              </div>
              <select value={filterStage} onChange={e => setFilterStage(e.target.value)} className="w-auto" aria-label="فلتر المرحلة">
                <option value="all">كل المراحل</option>
                {productionWorkflow.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <button onClick={() => { setEditingIdea(null); setFormData(emptyIdea); setShowForm(true); }} className="btn btn-primary">
              <Plus size={16} /> فكرة جديدة
            </button>
          </div>

          {filteredIdeas.length === 0 ? (
            <EmptyState
              icon={Video}
              title={state.contentIdeas.length === 0 ? 'لا توجد أفكار محتوى' : 'لا نتائج مطابقة'}
              description={state.contentIdeas.length === 0
                ? 'ابدأ بتسجيل أفكار المحتوى التعليمي (دروس، نصائح، خلف الكواليس) وتابعها عبر مراحل الإنتاج حتى النشر والقياس.'
                : 'جرّب تعديل البحث أو الفلتر.'}
              action={state.contentIdeas.length === 0 ? { label: 'أول فكرة', onClick: () => setShowForm(true), icon: Plus } : undefined}
            />
          ) : (
            <div className="space-y-3">
              {filteredIdeas.map(idea => (
                <div key={idea.id} className="card">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="badge badge-primary">{CONTENT_STAGE_LABELS[idea.stage] || idea.stage}</span>
                        <span className="text-sm font-medium">{idea.title}</span>
                      </div>
                      {idea.category && <p className="text-xs text-[var(--color-text-muted)]">{idea.category} — {idea.platform}</p>}
                      {idea.hook && <p className="text-sm text-[var(--color-text-secondary)] mt-1">{idea.hook}</p>}
                      {idea.stage === 'published' && (
                        <div className="flex gap-3 mt-1.5 text-xs flex-wrap">
                          <span className={isMetricRecorded(idea, 'views') ? 'text-blue-600' : 'text-[var(--color-text-muted)] italic'}>
                            👁 {isMetricRecorded(idea, 'views') ? `${Number(idea.views).toLocaleString()} مشاهدة` : 'مشاهدات غير مسجلة'}
                          </span>
                          <span className={isMetricRecorded(idea, 'engagement') ? 'text-purple-600' : 'text-[var(--color-text-muted)] italic'}>
                            💬 {isMetricRecorded(idea, 'engagement') ? `${Number(idea.engagement).toLocaleString()} تفاعل` : 'تفاعل غير مسجل'}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => handleEdit(idea)} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                      <button onClick={() => handleDelete(idea)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  {idea.stage === 'published' && idea.publishUrl && (
                    <a href={idea.publishUrl} target="_blank" rel="noreferrer" className="text-xs text-primary-600 hover:underline mt-1 block">🔗 رابط النشر</a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 space-y-4 hidden lg:block shrink-0">
          <div className="card">
            <h3 className="card-title text-sm mb-3">جدول النشر الأسبوعي</h3>
            <div className="space-y-2">
              {weeklySchedule.map((s, i) => (
                <div key={i} className="text-sm p-2 bg-gray-50 rounded">
                  <span className="font-medium">{s.day}:</span> {s.content}
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-2">
              إذا كان الجدول كاملاً صعباً، ابدأ بفيديوهين ومنشور إضافي واحد أسبوعياً.
            </p>
          </div>

          <div className="card">
            <h3 className="card-title text-sm mb-3">أعمدة المحتوى</h3>
            <div className="flex flex-wrap gap-1">
              {CONTENT_PILLARS.map((p, i) => (
                <span key={i} className="badge badge-neutral text-xs">{p}</span>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="card-title text-sm mb-3">سير العمل</h3>
            <div className="space-y-1">
              {productionWorkflow.map(([key, label], i) => (
                <div key={key} className="flex items-center gap-2 text-xs">
                  <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center shrink-0">{i + 1}</span>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Idea Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingIdea(null); }} title={editingIdea ? 'تعديل المحتوى' : 'فكرة محتوى جديدة'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-title">العنوان *</label>
              <input id="c-title" type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="c-category">العمود المحتوائي</label>
              <select id="c-category" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                <option value="">اختر</option>
                {CONTENT_PILLARS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="c-platform">المنصة</label>
              <select id="c-platform" value={formData.platform} onChange={e => setFormData({ ...formData, platform: e.target.value })}>
                <option value="youtube">YouTube</option>
                <option value="linkedin">LinkedIn</option>
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="x">X (Twitter)</option>
                <option value="blog">مدونة/موقع</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="c-stage">مرحلة الإنتاج</label>
              <select id="c-stage" value={formData.stage} onChange={e => setFormData({ ...formData, stage: e.target.value })}>
                {productionWorkflow.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="c-assigned">المسؤول</label>
              <input id="c-assigned" type="text" value={formData.assignedTo} onChange={e => setFormData({ ...formData, assignedTo: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-audience">الجمهور المستهدف</label>
              <input id="c-audience" type="text" value={formData.targetAudience} onChange={e => setFormData({ ...formData, targetAudience: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-message">الرسالة الرئيسية</label>
              <textarea id="c-message" rows={2} value={formData.mainMessage} onChange={e => setFormData({ ...formData, mainMessage: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-hook">الـ Hook (الافتتاحية)</label>
              <input id="c-hook" type="text" value={formData.hook} onChange={e => setFormData({ ...formData, hook: e.target.value })} placeholder="الجملة الأولى التي تجذب المشاهد…" />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-script">النص / السكريبت</label>
              <textarea id="c-script" rows={4} value={formData.script} onChange={e => setFormData({ ...formData, script: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="c-cta">دعوة للفعل (CTA)</label>
              <input id="c-cta" type="text" value={formData.callToAction} onChange={e => setFormData({ ...formData, callToAction: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="c-pubdate">تاريخ النشر</label>
              <input id="c-pubdate" type="date" value={formData.publishDate} onChange={e => setFormData({ ...formData, publishDate: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="c-puburl">رابط النشر</label>
              <input id="c-puburl" type="url" value={formData.publishUrl} onChange={e => setFormData({ ...formData, publishUrl: e.target.value })} placeholder="https://…" />
            </div>
          </div>

          {/* Metrics — only meaningful for published content */}
          <div className="form-section">
            <p className="form-section-title">القياس (اختياري — اتركه فارغاً إن لم تُسجَّل البيانات بعد)</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label" htmlFor="c-views">المشاهدات</label>
                <input
                  id="c-views"
                  type="number"
                  min="0"
                  value={formData.views}
                  onChange={e => setFormData({ ...formData, views: e.target.value === '' ? '' : e.target.value })}
                  placeholder="فارغ = غير مسجل"
                />
                <p className="form-hint">اتركه فارغاً إن لم تعرف الرقم — لا يُعامل كصفر.</p>
              </div>
              <div>
                <label className="form-label" htmlFor="c-engagement">التفاعل (تعليقات + إعجابات + مشاركات)</label>
                <input
                  id="c-engagement"
                  type="number"
                  min="0"
                  value={formData.engagement}
                  onChange={e => setFormData({ ...formData, engagement: e.target.value === '' ? '' : e.target.value })}
                  placeholder="فارغ = غير مسجل"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="c-notes">ملاحظات</label>
            <textarea id="c-notes" rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} className="btn btn-primary">{editingIdea ? 'حفظ التعديلات' : 'إضافة الفكرة'}</button>
            <button onClick={() => { setShowForm(false); setEditingIdea(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
