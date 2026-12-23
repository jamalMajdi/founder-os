import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { Plus, Edit2, Trash2, AlertCircle, CheckCircle2, Circle, Minus } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const namingTasks = [
  'تحديد شخصية العلامة التجارية',
  'تحديد متطلبات التسمية',
  'إنشاء قائمة مرشحين',
  'مقارنة المرشحين',
  'تقييم النطق',
  'تقييم سهولة التذكر',
  'فحص توفر الدومين',
  'فحص توفر أسماء السوشيال ميديا',
  'فحص التعارض مع العلامات التجارية',
  'اختيار الاسم النهائي',
];

const visualTasks = [
  'تصميم الشعار',
  'إنشاء نسخ الشعار (أفقي، عمودي، أيقونة)',
  'تحديد الألوان الأساسية',
  'تحديد الألوان الثانوية',
  'اختيار الخطوط',
  'تحديد الأيقونات',
  'إنشاء أنماط العلامة',
  'إعداد دليل الهوية البصرية',
  'إنشاء قوالب السوشيال ميديا',
];

const messagingFields = [
  { key: 'positioning', label: 'تموضع العلامة', placeholder: 'كيف تريد أن يُنظر للاستوديو؟' },
  { key: 'story', label: 'قصة العلامة', placeholder: 'قصة تأسيس الاستوديو...' },
  { key: 'about', label: 'من نحن', placeholder: 'وصف مختصر عن الاستوديو...' },
  { key: 'tagline', label: 'الشعار النصي', placeholder: 'جملة قصيرة ومعبرة...' },
  { key: 'shortDesc', label: 'وصف مختصر', placeholder: 'جملة أو جملتين...' },
  { key: 'longDesc', label: 'وصف تفصيلي', placeholder: 'فقرة أو اثنتين...' },
];

const platforms = [
  { id: 'website', name: 'الموقع الإلكتروني', icon: '🌐' },
  { id: 'domain', name: 'الدومين', icon: '🔗' },
  { id: 'email', name: 'البريد المهني', icon: '📧' },
  { id: 'github', name: 'GitHub Organization', icon: '🐙' },
  { id: 'linkedin', name: 'LinkedIn', icon: '💼' },
  { id: 'instagram', name: 'Instagram', icon: '📸' },
  { id: 'facebook', name: 'Facebook', icon: '📘' },
  { id: 'youtube', name: 'YouTube', icon: '▶️' },
  { id: 'tiktok', name: 'TikTok', icon: '🎵' },
];

const websiteChecklist = [
  'الصفحة الرئيسية', 'من نحن', 'الخدمات', 'المحفظة', 'الفريق', 'اتصل بنا',
  'تصميم متجاوب', 'SEO أساسي', 'أداء سريع', 'اختبار نموذج التواصل', 'النشر على السيرفر',
];

/** Compute dynamic brand readiness — never marks milestones complete. */
function useBrandReadiness(state) {
  const candidates = state.namingCandidates || [];
  const selected = candidates.find(c => c.selected);
  const dp = state.digitalPresence || {};
  const activePlatforms = Object.values(dp).filter(d => d.status === 'active').length;
  const createdPlatforms = Object.values(dp).filter(d => d.status === 'created' || d.status === 'active').length;
  const brandData = state.brandData || {};
  const namingChecked = (state.checklists?.brandNaming || []).filter(Boolean).length;
  const visualChecked = (state.checklists?.brandVisual || []).filter(Boolean).length;
  const websiteChecked = (state.checklists?.website || []).filter(Boolean).length;

  // Naming readiness
  const namingMissing = [];
  if (candidates.length === 0) namingMissing.push('أضف مرشحين للتسمية');
  if (!selected) namingMissing.push('اختر اسماً واحداً من المرشحين');
  else {
    if (selected.domainStatus !== 'available') namingMissing.push('فحص توفر الدومين للاسم المختار');
    if (selected.socialStatus !== 'available') namingMissing.push('فحص توفر الحسابات الاجتماعية للاسم المختار');
  }
  if (namingChecked < namingTasks.length) namingMissing.push(`أكمل ${namingTasks.length - namingChecked} من مهام التسمية`);
  const namingStatus = namingMissing.length === 0 ? 'complete' : (candidates.length > 0 || namingChecked > 0 ? 'partial' : 'none');

  // Visual identity readiness
  const visualMissing = [];
  if (visualChecked < visualTasks.length) visualMissing.push(`أكمل ${visualTasks.length - visualChecked} من مهام الهوية البصرية`);
  if (!brandData.tagline) visualMissing.push('حدد الشعار النصي (Tagline)');
  if (!brandData.positioning) visualMissing.push('اكتب تموضع العلامة');
  const visualStatus = visualMissing.length === 0 ? 'complete' : (visualChecked > 0 || brandData.tagline ? 'partial' : 'none');

  // Digital presence readiness
  const digitalMissing = [];
  if (activePlatforms < 4) digitalMissing.push(`فعّل ${4 - activePlatforms} منصات إضافية (الحد الأدنى المقترح 4)`);
  if (!dp.website || dp.website.status !== 'active') digitalMissing.push('أطلق الموقع الإلكتروني وفعّله');
  if (websiteChecked < websiteChecklist.length) digitalMissing.push(`أكمل ${websiteChecklist.length - websiteChecked} من بنود قائمة الموقع`);
  const digitalStatus = digitalMissing.length === 0 ? 'complete' : (activePlatforms > 0 || websiteChecked > 0 ? 'partial' : 'none');

  return {
    candidates, selected, activePlatforms, createdPlatforms,
    namingChecked, visualChecked, websiteChecked,
    indicators: [
      {
        key: 'naming', icon: '🏷️', title: 'اعتماد الاسم', status: namingStatus,
        facts: [`مرشحون: ${candidates.length}`, `اسم مختار: ${selected ? '✓ ' + selected.name : '○ لم يُختر'}`, `مهام مكتملة: ${namingChecked}/${namingTasks.length}`],
        missing: namingMissing, milestone: 'اعتماد اسم العلامة التجارية', milestonePath: '/milestones',
      },
      {
        key: 'visual', icon: '🎨', title: 'الهوية البصرية', status: visualStatus,
        facts: [`مهام مكتملة: ${visualChecked}/${visualTasks.length}`, `شعار نصي: ${brandData.tagline ? '✓' : '○'}`, `تموضع: ${brandData.positioning ? '✓' : '○'}`],
        missing: visualMissing, milestone: 'اكتمال الهوية البصرية', milestonePath: '/milestones',
      },
      {
        key: 'digital', icon: '🌐', title: 'الحضور الرقمي', status: digitalStatus,
        facts: [`منصات نشطة: ${activePlatforms}/${platforms.length}`, `منشأة: ${createdPlatforms}/${platforms.length}`, `قائمة موقع: ${websiteChecked}/${websiteChecklist.length}`],
        missing: digitalMissing, milestone: 'إقامة الحضور الرقمي + إطلاق الموقع', milestonePath: '/milestones',
      },
    ],
  };
}

const StatusChip = ({ status }) => {
  if (status === 'complete') return <span className="badge badge-success"><CheckCircle2 size={11} /> مكتمل</span>;
  if (status === 'partial') return <span className="badge badge-warning"><Circle size={11} /> جزئي</span>;
  return <span className="badge badge-neutral"><Minus size={11} /> غير مبدأي</span>;
};

export default function Brand() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState('naming');
  const [showNameForm, setShowNameForm] = useState(false);
  const [editingName, setEditingName] = useState(null);
  const emptyName = {
    name: '', meaning: '', impression: '', pronunciation: '',
    domainStatus: 'unchecked', socialStatus: 'unchecked', trademarkStatus: 'unchecked',
    rating: 0, selected: false,
  };
  const [nameForm, setNameForm] = useState(emptyName);

  const readiness = useBrandReadiness(state);

  const tabs = [
    { id: 'naming', label: 'التسمية' },
    { id: 'visual', label: 'الهوية البصرية' },
    { id: 'messaging', label: 'رسائل العلامة' },
    { id: 'digital', label: 'الحضور الرقمي' },
    { id: 'website', label: 'الموقع الإلكتروني' },
  ];

  const brandData = state.brandData || {};
  const digitalPresence = state.digitalPresence || {};

  const toggleChecklist = (key, index, value) => {
    const current = [...(state.checklists?.[key] || [])];
    current[index] = value;
    dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), [key]: current } } });
  };

  const updateDigitalPresence = (platformId, field, value) => {
    const dp = { ...digitalPresence };
    if (!dp[platformId]) dp[platformId] = { status: 'pending', url: '', responsible: '', notes: '' };
    dp[platformId] = { ...dp[platformId], [field]: value };
    dispatch({ type: 'SET_DATA', payload: { digitalPresence: dp } });
  };

  const updateBrandField = (key, value) => {
    dispatch({ type: 'SET_DATA', payload: { brandData: { ...brandData, [key]: value } } });
  };

  const handleSaveName = () => {
    if (!nameForm.name.trim()) { toast.warning('اسم المرشح إجباري'); return; }
    const candidates = [...(state.namingCandidates || [])];
    if (editingName) {
      const idx = candidates.findIndex(c => c.id === editingName.id);
      if (idx >= 0) candidates[idx] = { ...editingName, ...nameForm };
    } else {
      candidates.push({ id: Date.now().toString(), ...nameForm });
    }
    dispatch({ type: 'UPDATE_NAMING_CANDIDATES', payload: candidates });
    setShowNameForm(false);
    setEditingName(null);
    setNameForm(emptyName);
    toast.success(editingName ? 'تم حفظ التعديلات' : 'تمت إضافة المرشح');
  };

  const handleDeleteName = async (c) => {
    const ok = await confirm({ message: `حذف المرشح «${c.name}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    const updated = (state.namingCandidates || []).filter(n => n.id !== c.id);
    dispatch({ type: 'UPDATE_NAMING_CANDIDATES', payload: updated });
    toast.success('تم الحذف');
  };

  const selectCandidate = (id) => {
    const candidates = (state.namingCandidates || []).map(c => ({
      ...c,
      selected: c.id === id ? !c.selected : false,
    }));
    dispatch({ type: 'UPDATE_NAMING_CANDIDATES', payload: candidates });
    toast.info('تم تحديث الاسم المختار — الاعتماد النهائي يتطلب فحص الدومين والسوشيال يدوياً');
  };

  return (
    <div className="fade-in">
      <PageHeader
        title="العلامة التجارية والحضور الرقمي"
        subtitle="بناء هوية الاستوديو ووجوده الرقمي"
      />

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

      {/* Dynamic Milestone Readiness Indicators */}
      <div className="card mb-6 bg-blue-50 border-blue-200">
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <h2 className="card-title text-blue-900">مؤشرات الجاهزية نحو إنجازات العلامة</h2>
          <span className="text-xs text-blue-600">تتحدث تلقائياً مع كل تغيير</span>
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          {readiness.indicators.map((ind) => (
            <div key={ind.key} className="bg-white border border-blue-200 rounded-lg p-3 text-sm">
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <span className="font-medium text-blue-800">{ind.icon} {ind.title}</span>
                <StatusChip status={ind.status} />
              </div>
              <div className="space-y-0.5 text-xs text-blue-700 mb-2">
                {ind.facts.map((f, i) => <p key={i}>{f}</p>)}
              </div>
              {ind.missing.length > 0 && (
                <div className="border-t border-dashed border-blue-200 pt-1.5">
                  <p className="text-[11px] font-semibold text-amber-700 mb-0.5">المتبقي:</p>
                  <ul className="space-y-0.5">
                    {ind.missing.slice(0, 4).map((m, i) => (
                      <li key={i} className="text-[11px] text-blue-600 flex items-start gap-1">
                        <span className="shrink-0">○</span> {m}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-[11px] text-blue-500 mt-1.5">→ إنجاز: {ind.milestone}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-blue-500 mt-2 italic">
          هذه المؤشرات استرشادية فقط — لا تُكمل أي إنجاز تلقائياً. إتمام الإنجاز يتطلب تأكيداً يدوياً مع دليل من صفحة الإنجازات.
        </p>
      </div>

      {/* Naming */}
      {activeTab === 'naming' && (
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h2 className="section-card-title mb-0">مهام التسمية ({readiness.namingChecked}/{namingTasks.length})</h2>
            </div>
            <div className="progress-bar mb-3">
              <div className="progress-bar-fill bg-primary-500" style={{ width: `${(readiness.namingChecked / namingTasks.length) * 100}%` }} />
            </div>
            <div className="space-y-1">
              {namingTasks.map((task, i) => {
                const checked = (state.checklists?.brandNaming || [])[i] || false;
                return (
                  <label key={i} className={`flex items-center gap-2 text-sm p-2 rounded cursor-pointer ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                    <input type="checkbox" className="w-4 h-4" checked={checked} onChange={(e) => toggleChecklist('brandNaming', i, e.target.checked)} />
                    <span className="text-[var(--color-text-muted)] w-5">{i + 1}.</span>
                    <span className={checked ? 'line-through text-green-800' : ''}>{task}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="section-card-title mb-0">مرشحون للتسمية</h2>
              <button onClick={() => { setEditingName(null); setNameForm(emptyName); setShowNameForm(true); }} className="btn btn-primary btn-sm">
                <Plus size={14} /> إضافة مرشح
              </button>
            </div>
            {readiness.candidates.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state-title">لم تُضف مرشحين بعد</p>
                <p className="empty-state-desc">ابدأ بجمع 5-10 أسماء محتملة، قيّمها، ثم افحص الدومين والحسابات الاجتماعية قبل الاختيار النهائي.</p>
                <button className="btn btn-primary mt-4" onClick={() => setShowNameForm(true)}><Plus size={16} /> أول مرشح</button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      <th>الاسم</th><th>المعنى</th><th>الانطباع</th><th>الدومين</th><th>التقييم</th><th>الحالة</th><th>إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {readiness.candidates.map(c => (
                      <tr key={c.id} className={c.selected ? 'bg-green-50' : ''}>
                        <td className="font-medium">{c.name}</td>
                        <td className="text-sm">{c.meaning || '-'}</td>
                        <td className="text-sm">{c.impression || '-'}</td>
                        <td>
                          <span className={`badge ${c.domainStatus === 'available' ? 'badge-success' : c.domainStatus === 'taken' ? 'badge-danger' : 'badge-neutral'}`}>
                            {c.domainStatus === 'available' ? 'متاح' : c.domainStatus === 'taken' ? 'محجوز' : 'لم يُفحص'}
                          </span>
                        </td>
                        <td>{c.rating}/5</td>
                        <td>
                          <button
                            onClick={() => selectCandidate(c.id)}
                            className={`badge ${c.selected ? 'badge-success' : 'badge-neutral'} cursor-pointer`}
                            title="تحديد كاسم مختار"
                          >
                            {c.selected ? 'مختار ✓' : 'تحديد'}
                          </button>
                        </td>
                        <td>
                          <div className="flex gap-1">
                            <button onClick={() => { setEditingName(c); setNameForm(c); setShowNameForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                            <button onClick={() => handleDeleteName(c)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card bg-amber-50 border-amber-200">
            <div className="flex items-start gap-2">
              <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0" />
              <div className="text-sm text-amber-800">
                <p className="font-medium">تنبيه مهم</p>
                <p>لا يتم اعتبار الدومين أو العلامة التجارية متاحة إلا بعد التحقق اليدوي. يجب فحص كل مرشح فعلياً قبل اتخاذ قرار نهائي.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visual Identity */}
      {activeTab === 'visual' && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-card-title mb-0">مهام الهوية البصرية ({readiness.visualChecked}/{visualTasks.length})</h2>
          </div>
          <div className="progress-bar mb-3">
            <div className="progress-bar-fill bg-primary-500" style={{ width: `${(readiness.visualChecked / visualTasks.length) * 100}%` }} />
          </div>
          <div className="space-y-1">
            {visualTasks.map((task, i) => {
              const checked = (state.checklists?.brandVisual || [])[i] || false;
              return (
                <label key={i} className={`flex items-center gap-2 text-sm p-2 rounded cursor-pointer ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                  <input type="checkbox" className="w-4 h-4" checked={checked} onChange={(e) => toggleChecklist('brandVisual', i, e.target.checked)} />
                  <span className="text-[var(--color-text-muted)] w-5">{i + 1}.</span>
                  <span className={checked ? 'line-through text-green-800' : ''}>{task}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              ارفع أو أرشف أصول العلامة (الشعار، الألوان، الخطوط) في <strong>مركز الوثائق</strong> عند إعدادها —
              يمكنك إنشاء وثيقة «دليل الهوية» من هناك.
            </p>
          </div>
        </div>
      )}

      {/* Messaging */}
      {activeTab === 'messaging' && (
        <div className="space-y-4">
          <p className="muted-block">جميع الحقول تُحفظ تلقائياً عند الكتابة.</p>
          {messagingFields.map(field => (
            <div key={field.key} className="card">
              <label className="form-label" htmlFor={`brand-${field.key}`}>{field.label}</label>
              <textarea
                id={`brand-${field.key}`}
                rows={3}
                value={brandData[field.key] || ''}
                onChange={e => updateBrandField(field.key, e.target.value)}
                placeholder={field.placeholder}
              />
            </div>
          ))}
        </div>
      )}

      {/* Digital Presence */}
      {activeTab === 'digital' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-card-title mb-0">الحضور الرقمي</h2>
            <span className="badge badge-primary">{readiness.activePlatforms}/{platforms.length} نشطة</span>
          </div>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr><th>المنصة</th><th>الحالة</th><th>الرابط</th><th>المسؤول</th><th>ملاحظات</th></tr>
              </thead>
              <tbody>
                {platforms.map(p => {
                  const data = digitalPresence[p.id] || {};
                  return (
                    <tr key={p.id}>
                      <td className="font-medium whitespace-nowrap">{p.icon} {p.name}</td>
                      <td>
                        <select value={data.status || 'pending'} onChange={e => updateDigitalPresence(p.id, 'status', e.target.value)} className="text-xs py-1 w-auto" aria-label={`حالة ${p.name}`}>
                          <option value="pending">لم يُنشأ</option>
                          <option value="created">تم الإنشاء</option>
                          <option value="active">نشط</option>
                        </select>
                      </td>
                      <td><input type="url" value={data.url || ''} onChange={e => updateDigitalPresence(p.id, 'url', e.target.value)} placeholder="الرابط..." className="text-xs" aria-label={`رابط ${p.name}`} /></td>
                      <td><input type="text" value={data.responsible || ''} onChange={e => updateDigitalPresence(p.id, 'responsible', e.target.value)} className="text-xs" aria-label={`مسؤول ${p.name}`} /></td>
                      <td><input type="text" value={data.notes || ''} onChange={e => updateDigitalPresence(p.id, 'notes', e.target.value)} className="text-xs" aria-label={`ملاحظات ${p.name}`} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Website Checklist */}
      {activeTab === 'website' && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-card-title mb-0">قائمة تحقق إطلاق الموقع ({readiness.websiteChecked}/{websiteChecklist.length})</h2>
          </div>
          <div className="progress-bar mb-3">
            <div className="progress-bar-fill bg-primary-500" style={{ width: `${(readiness.websiteChecked / websiteChecklist.length) * 100}%` }} />
          </div>
          <div className="space-y-1">
            {websiteChecklist.map((item, i) => {
              const checked = (state.checklists?.website || [])[i] || false;
              return (
                <label key={i} className={`flex items-center gap-2 p-2 rounded cursor-pointer text-sm ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                  <input type="checkbox" className="w-4 h-4" checked={checked} onChange={(e) => toggleChecklist('website', i, e.target.checked)} />
                  <span className={checked ? 'line-through text-green-800' : ''}>{item}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Name Form Modal */}
      <Modal isOpen={showNameForm} onClose={() => setShowNameForm(false)} title={editingName ? 'تعديل المرشح' : 'إضافة مرشح'}>
        <div className="space-y-4">
          <div>
            <label className="form-label" htmlFor="cand-name">الاسم *</label>
            <input id="cand-name" type="text" value={nameForm.name} onChange={e => setNameForm({ ...nameForm, name: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="cand-meaning">المعنى</label>
            <input id="cand-meaning" type="text" value={nameForm.meaning} onChange={e => setNameForm({ ...nameForm, meaning: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="cand-impression">الانطباع</label>
            <input id="cand-impression" type="text" value={nameForm.impression} onChange={e => setNameForm({ ...nameForm, impression: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="form-label" htmlFor="cand-domain">الدومين</label>
              <select id="cand-domain" value={nameForm.domainStatus} onChange={e => setNameForm({ ...nameForm, domainStatus: e.target.value })}>
                <option value="unchecked">لم يُفحص</option>
                <option value="available">متاح</option>
                <option value="taken">محجوز</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="cand-social">السوشيال</label>
              <select id="cand-social" value={nameForm.socialStatus} onChange={e => setNameForm({ ...nameForm, socialStatus: e.target.value })}>
                <option value="unchecked">لم يُفحص</option>
                <option value="available">متاح</option>
                <option value="taken">محجوز</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="cand-rating">التقييم (0-5)</label>
              <input id="cand-rating" type="number" min="0" max="5" value={nameForm.rating} onChange={e => setNameForm({ ...nameForm, rating: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={nameForm.selected} onChange={e => setNameForm({ ...nameForm, selected: e.target.checked })} className="w-4 h-4" />
            تحديد كاسم مختار
          </label>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSaveName} className="btn btn-primary">حفظ</button>
            <button onClick={() => setShowNameForm(false)} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
