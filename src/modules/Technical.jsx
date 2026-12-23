import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import PageHeader from '../components/PageHeader';

const opsSections = [
  {
    key: 'git',
    title: '📦 Git والمستودعات',
    bullets: [
      'مستودع منفصل لكل مشروع + GitHub Organization موحد',
      'تفرع: main مستقر + feature branches قصيرة العمر',
      'رسائل commit وصفية بالإنجليزية (Conventional Commits)',
      'حماية الفروع الأساسية (branch protection) ورفض الدمج المباشر',
    ],
    placeholder: 'مسودة إجراءات الفريق الفعلية… (مثال: ندمج بعد مراجعتين + CI أخضر)',
  },
  {
    key: 'review',
    title: '👀 مراجعة الكود',
    bullets: [
      'كل Pull Request يمر بمراجعة مطور آخر قبل الدمج',
      'فحص: الأمن، الأداء، قابلية القراءة، الاختبارات',
      'أصغر PR ممكن — المراجعات الكبيرة تُتجاهل فعلياً',
      'ترك تعليق سبب الرفض بوضوح عند الاعتراض',
    ],
    placeholder: 'من يراجع؟ كم مراجعة لكل PR؟ معايير القبول الخاصة بنا…',
  },
  {
    key: 'testing',
    title: '🧪 معايير الاختبار',
    bullets: [
      'اختبارات وحدة للمنطق الأساسي (حسابات، صلاحيات، تدفقات)',
      'اختبار يدوي لكل ميزة قبل تسليمها للعميل',
      'لا نشر بدون اختبار المسار الأساسي (happy path)',
      'تسجيل الأخطاء كـ issue قبل إصلاحها',
    ],
    placeholder: 'الأدوات المعتمدة ونسبة التغطية المستهدف فعلياً…',
  },
  {
    key: 'deployment',
    title: '🚀 النشر',
    bullets: [
      'بيئة معاينة (preview) لكل PR قبل الدمج',
      'نشر الإنتاج من main فقط وباعتماد المراجعة',
      'تحديث سجل النشر (CHANGELOG) مع كل إصدار',
      'خطة رجوع سريعة (rollback) لكل نشر حساس',
    ],
    placeholder: 'مضيف النشر الفعلي وأوامر النشر المعتمدة…',
  },
  {
    key: 'hosting',
    title: '🖥️ الاستضافة والبنية التحتية',
    bullets: [
      'توثيق كل حساب واستضافة ونطاق في مكان واحد',
      'مفاتيح الوصول تُسلَّم آمناً عند التسليم (لا عبر الشات)',
      'نسخ احتياطي دورية لقواعد البيانات (مع اختبار الاستعادة)',
      'مراقبة أساسية: توقيع الموقع + أخطاء الإنتاج',
    ],
    placeholder: 'الخدمات الفعلية المستخدمة ومالك كل حساب…',
  },
  {
    key: 'security',
    title: '🔒 الأمان',
    bullets: [
      'لا تُحفظ أسرار العملاء في الكود (environment variables)',
      'مراجعة المصادقة والصلاحيات قبل كل تسليم',
      'تحديث التبعيات المتأثرة بثغرات معروفة دورياً',
      'عدم مشاركة بيانات عملاء حساسة مع أدوات AI',
    ],
    placeholder: 'إجراءات الأمان الخاصة بنا…',
  },
];

export default function Technical() {
  const { state, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState('tools');

  const tabs = [
    { id: 'tools', label: 'الأدوات' },
    { id: 'standards', label: 'المعايير التقنية' },
    { id: 'ops', label: 'التشغيل والأمان' },
    { id: 'ai_policy', label: 'سياسة AI' },
    { id: 'knowledge', label: 'قاعدة المعرفة' },
  ];

  const tools = [
    { id: 'github', name: 'GitHub', purpose: 'إدارة الكود والمخازن' },
    { id: 'projects', name: 'GitHub Projects', purpose: 'إدارة المهام' },
    { id: 'figma', name: 'Figma', purpose: 'تصميم UI/UX' },
    { id: 'notion', name: 'Notion', purpose: 'التوثيق' },
    { id: 'discord', name: 'Discord', purpose: 'التواصل اليومي' },
    { id: 'meet', name: 'Google Meet', purpose: 'الاجتماعات' },
  ];

  const techStandards = [
    'إنشاء Repository لكل مشروع',
    'استراتيجية التفرع (Branching)',
    'Pull Requests مع مراجعتين على الأقل',
    'مراجعة الكود قبل الدمج',
    'اصطلاحات كتابة الكود',
    'هيكل المكونات',
    'توثيق الـ API',
    'توثيق قاعدة البيانات',
    'الاختبارات (Unit + Integration)',
    'الأمان (Security)',
    'إعداد البيئة (Environment)',
    'النشر (Deployment)',
    'النسخ الاحتياطي',
    'الصيانة الدورية',
  ];

  const aiPolicy = [
    { rule: 'يمكن للذكاء الاصطناعي المساعدة في البرمجة والتصحيح', note: 'أداة مساعدة وليس بديلاً' },
    { rule: 'يجب مراجعة كل كود مولد بالذكاء الاصطناعي', note: 'المسؤولية على المطور' },
    { rule: 'لا يجب تعريض البيانات الحساسة لأدوات AI بدون إذن', note: 'خصوصية العميل أولاً' },
    { rule: 'الكود الأمني الحساس يحتاج مراجعة إضافية', note: 'المصادقة، التشفير، الصلاحيات' },
    { rule: 'الاختبارات إجبارية', note: 'لا نشر بدون اختبارات' },
    { rule: 'الذكاء الاصطناعي لا يحل محل المسؤولية الهندسية', note: 'المهندس مسؤول عن الناتج النهائي' },
  ];

  const opsDocs = state.opsDocs || {};

  const updateOpsDoc = (key, value) => {
    dispatch({ type: 'SET_DATA', payload: { opsDocs: { ...opsDocs, [key]: value } } });
  };

  const standardsChecked = (state.checklists?.techStandards || []).filter(Boolean).length;

  return (
    <div className="fade-in">
      <PageHeader
        title="العمليات التقنية"
        subtitle="الأدوات والمعايير وتوثيق التشغيل"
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

      {activeTab === 'tools' && (
        <div className="card">
          <h2 className="section-card-title">الأدوات المقترحة</h2>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">أدوات مقترحة — عدّلها حسب احتياجات الفريق الفعلية:</p>
          <div className="grid md:grid-cols-2 gap-3">
            {tools.map(tool => (
              <div key={tool.id} className="flex items-center justify-between p-3 border border-[var(--color-border)] rounded-lg">
                <div>
                  <p className="font-medium text-sm">{tool.name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{tool.purpose}</p>
                </div>
                <span className="badge badge-primary">مقترح</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'standards' && (
        <div className="card">
          <div className="flex items-center justify-between mb-1">
            <h2 className="section-card-title mb-0">المعايير التقنية — قائمة التحقق</h2>
            <span className="badge badge-primary">{standardsChecked}/{techStandards.length}</span>
          </div>
          <div className="progress-bar mb-4">
            <div className="progress-bar-fill bg-primary-500" style={{ width: `${(standardsChecked / techStandards.length) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {techStandards.map((item, i) => {
              const checked = (state.checklists?.techStandards || [])[i] || false;
              return (
                <label key={i} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                  <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                    const current = [...(state.checklists?.techStandards || [])];
                    current[i] = e.target.checked;
                    dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), techStandards: current } } });
                  }} />
                  <span className={`text-sm ${checked ? 'line-through text-green-800' : ''}`}>{item}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'ops' && (
        <div className="space-y-4">
          <p className="muted-block">
            توثيق تشغيلي قابل للتحرير لكل منطقة — اكتب إجراءات الفريق الفعلية. الحقول تُحفظ تلقائياً.
          </p>
          <div className="grid lg:grid-cols-2 gap-4">
            {opsSections.map(section => (
              <div key={section.key} className="card">
                <h3 className="section-card-title">{section.title}</h3>
                <ul className="space-y-1.5 mb-3">
                  {section.bullets.map((b, i) => (
                    <li key={i} className="text-sm text-[var(--color-text-secondary)] flex items-start gap-2">
                      <span className="text-primary-500 mt-0.5 shrink-0">•</span> {b}
                    </li>
                  ))}
                </ul>
                <label className="form-label" htmlFor={`ops-${section.key}`}>إجراءاتنا الفعلية</label>
                <textarea
                  id={`ops-${section.key}`}
                  rows={3}
                  value={opsDocs[section.key] || ''}
                  onChange={e => updateOpsDoc(section.key, e.target.value)}
                  placeholder={section.placeholder}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'ai_policy' && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xl">🤖</span>
            <h2 className="section-card-title mb-0">سياسة التطوير بالذكاء الاصطناعي</h2>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">AI-First Development, Human-Led Engineering</p>
          <div className="space-y-3">
            {aiPolicy.map((item, i) => (
              <div key={i} className="p-3 border border-[var(--color-border)] rounded-lg">
                <p className="text-sm font-medium">{item.rule}</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'knowledge' && (
        <div className="card">
          <h2 className="section-card-title">قاعدة معرفة الفريق</h2>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">مساحة لتوثيق المعارف التقنية والدروس المستفادة — مركز الوثائق هو المخزن الرسمي لهذه الأقسام:</p>
          <div className="grid md:grid-cols-2 gap-2 text-sm">
            <div className="p-3 border border-[var(--color-border)] rounded-lg">📚 دروس تقنية — توثيق ما تعلمه الفريق</div>
            <div className="p-3 border border-[var(--color-border)] rounded-lg">📋 أدلة داخلية — خطوات وإجراءات معيارية</div>
            <div className="p-3 border border-[var(--color-border)] rounded-lg">⚡ معايير الكود — اصطلاحات وقواعد</div>
            <div className="p-3 border border-[var(--color-border)] rounded-lg">🧩 مكونات قابلة لإعادة الاستخدام</div>
            <div className="p-3 border border-[var(--color-border)] rounded-lg">📝 دروس المشاريع — ما نجح وما لم ينجح</div>
            <div className="p-3 border border-[var(--color-border)] rounded-lg">🔧 حل المشكلات — سجلات وحلول</div>
          </div>
          <p className="text-xs text-[var(--color-text-muted)] mt-4">
            نصيحة: أنشئ وثائق فعلية في <strong>مركز الوثائق</strong> (تصنيف: معايير تقنية) واربطها من هنا.
          </p>
        </div>
      )}
    </div>
  );
}
