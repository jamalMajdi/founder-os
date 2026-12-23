import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { Plus, Edit2, Trash2, FileText, Search } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const docCategories = [
  { id: 'strategy', label: 'الاستراتيجية' },
  { id: 'brand', label: 'العلامة التجارية' },
  { id: 'team', label: 'الفريق' },
  { id: 'legal', label: 'قانونية واتفاقيات' },
  { id: 'technical', label: 'معايير تقنية' },
  { id: 'services', label: 'الخدمات' },
  { id: 'acquisition', label: 'اكتساب العملاء' },
  { id: 'proposals', label: 'العروض' },
  { id: 'projects', label: 'توثيق مشاريع' },
  { id: 'content', label: 'المحتوى' },
  { id: 'finance', label: 'المالية' },
  { id: 'growth', label: 'النمو' },
];

const templates = [
  { id: 'membership', title: 'اتفاقية عضوية الفريق', category: 'legal', content: 'اتفاقية عضوية فريق [اسم الاستوديو]\n\n1. الأطراف\n2. الحقوق والمسؤوليات\n3. السرية\n4. الملكية الفكرية\n5. ملكية الكود\n6. حماية بيانات العملاء\n7. مبادئ توزيع الإيرادات\n8. الانسحاب والمغادرة\n9. حل النزاعات\n10. اتخاذ القرارات\n\nملاحظة: هذا نموذج أولي ويجب مراجعته من مستشار قانوني.' },
  { id: 'discovery', title: 'استبيان اكتشاف العميل', category: 'acquisition', content: 'استبيان اكتشاف العميل\n\n1. معلومات عن الشركة\n   - اسم الشركة\n   - sector\n   - حجم الفريق\n   - الموقع الإلكتروني\n\n2. التحديات الحالية\n   - ما هي أكبر تحدياتكم التقنية؟\n   - ما هي الأنظمة المستخدمة حالياً؟\n\n3. الأهداف\n   - ما الذي تريدون تحقيقه؟\n   - ما هو الجدول الزمني المتوقع؟\n\n4. الميزانية\n   - ما هي الميزانية المتاحة؟\n\n5. متطلبات إضافية' },
  { id: 'proposal', title: 'نموذج عرض فني ومالي', category: 'proposals', content: 'عرض فني ومالي\n\n1. ملخص تنفيذي\n2. فهم المشكلة\n3. الحل المقترح\n4. نطاق العمل\n5. الميزات\n6. الاستثناءات\n7. المخرجات\n8. الجدول الزمني\n9. السعر\n10. مراحل الدفع\n11. شروط الصيانة\n12. فترة الصلاحية' },
  { id: 'scope', title: 'وثيقة نطاق المشروع', category: 'projects', content: 'وثيقة نطاق المشروع\n\n1. اسم المشروع\n2. العميل\n3. الهدف\n4. المتطلبات الوظيفية\n5. المتطلبات غير الوظيفية\n6. المخرجات\n7. الجدول الزمني\n8. الميزانية\n9. المخاطر\n10. الافتراضات\n11. الموافقات' },
  { id: 'meeting', title: 'محضر اجتماع', category: 'team', content: 'محضر اجتماع\n\nالتاريخ:\nالحاضرون:\n\n1. جدول الأعمال\n2. المناقشات\n3. القرارات\n4. الإجراءات المطلوبة\n5. موعد الاجتماع التالي' },
  { id: 'handover', title: 'وثيقة تسليم المشروع', category: 'projects', content: 'وثيقة تسليم المشروع\n\n1. معلومات المشروع\n2. ما تم تسليمه\n3. بيانات الدخول (تسلم بشكل آمن)\n4. التوثيق\n5. التدريب المقدم\n6. فترة الضمان\n7. معلومات الدعم\n8. توقيع الاستلام' },
  { id: 'casestudy', title: 'دراسة حالة مشروع', category: 'projects', content: 'دراسة حالة\n\n1. عنوان المشروع\n2. نوع العميل\n3. المشكلة\n4. الحل\n5. التقنيات المستخدمة\n6. مساهمات الفريق\n7. الميزات الرئيسية\n8. التحديات\n9. النتائج\n10. لقطات شاشة\n11. رابط مباشر\n12. شهادة العميل (عند التوفر والموافقة)' },
  { id: 'weekly', title: 'تقرير أسبوعي', category: 'team', content: 'التقرير الأسبوعي\n\nالأسبوع: __\nالتاريخ: __\n\n1. ما تم إنجازه هذا الأسبوع\n2. ما هو مخطط للأسبوع القادم\n3. التحديات والعقبات\n4. القرارات المطلوبة\n5. ملاحظات أخرى' },
  { id: 'monthly', title: 'مراجعة شهرية', category: 'team', content: 'المراجعة الشهرية\n\nالشهر: __\n\n1. إنجازات الشهر\n2. تقدم المشروع\n3. العملاء\n4. المالية\n5. المحتوى\n6. الفريق\n7. دروس مستفادة\n8. أهداف الشهر القادم' },
];

export default function Documents() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewDoc, setViewDoc] = useState(null);
  const emptyDoc = { title: '', category: 'strategy', content: '' };
  const [formData, setFormData] = useState(emptyDoc);

  const handleSave = () => {
    if (!formData.title.trim()) { toast.warning('العنوان إجباري'); return; }
    if (editingDoc) {
      dispatch({ type: 'UPDATE_DOCUMENT', payload: { ...editingDoc, ...formData } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_DOCUMENT', payload: formData });
      toast.success('تمت إضافة الوثيقة');
    }
    setShowForm(false);
    setEditingDoc(null);
    setFormData(emptyDoc);
  };

  const handleCreateFromTemplate = (template) => {
    setEditingDoc(null);
    setFormData({ title: template.title, category: template.category, content: template.content });
    setShowForm(true);
  };

  const handleDelete = async (doc) => {
    const ok = await confirm({ message: `حذف الوثيقة «${doc.title}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_DOCUMENT', payload: doc.id });
    toast.success('تم الحذف');
    if (viewDoc?.id === doc.id) setViewDoc(null);
  };

  const filtered = state.documents.filter(d => {
    if (filterCategory !== 'all' && d.category !== filterCategory) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const hay = `${d.title} ${d.content}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });


  // Open a document when navigated from global search
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'document') {
      const doc = state.documents.find(d => d.id === openId);
      // oxlint-disable-next-line react/set-state-in-effect -- open record once on search navigation
      if (doc) setViewDoc(doc);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  return (
    <div className="fade-in">
      <PageHeader
        title="مركز الوثائق"
        subtitle={`${state.documents.length} وثيقة — مكتبة الوثائق والنماذج`}
        actions={
          <button onClick={() => { setEditingDoc(null); setFormData(emptyDoc); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> وثيقة جديدة
          </button>
        }
      />

      <div className="flex gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div className="flex gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1">
                <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="بحث في العناوين والمحتوى…"
                  className="pr-8"
                  aria-label="بحث في الوثائق"
                />
              </div>
              <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="w-auto" aria-label="فلتر التصنيف">
                <option value="all">كل التصنيفات</option>
                {docCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={state.documents.length === 0 ? 'لا توجد وثائق' : 'لا نتائج مطابقة'}
              description={state.documents.length === 0
                ? 'أنشئ وثائقك (اتفاقيات، نطاقات، محاضر) أو ابدأ من أحد القوالب الجاهزة على الجانب — تُحفظ محلياً فوراً.'
                : 'جرّب كلمة بحث أخرى أو أزل الفلتر.'}
              action={state.documents.length === 0 ? { label: 'وثيقة جديدة', onClick: () => setShowForm(true), icon: Plus } : undefined}
            />
          ) : (
            <div className="space-y-2">
              {filtered.map(doc => (
                <div key={doc.id} className="card flex items-center justify-between gap-2">
                  <div className="cursor-pointer min-w-0" onClick={() => setViewDoc(doc)}>
                    <h4 className="font-medium text-sm truncate">{doc.title}</h4>
                    <p className="text-xs text-[var(--color-text-muted)]">{docCategories.find(c => c.id === doc.category)?.label || doc.category}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => { setEditingDoc(doc); setFormData(doc); setShowForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(doc)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Templates Sidebar */}
        <div className="w-72 hidden lg:block">
          <div className="card">
            <h3 className="font-semibold text-sm mb-3">قوالب جاهزة</h3>
            <div className="space-y-2">
              {templates.map(tpl => (
                <button
                  key={tpl.id}
                  onClick={() => handleCreateFromTemplate(tpl)}
                  className="w-full text-right p-2 text-sm rounded hover:bg-[var(--color-surface-hover)] border border-[var(--color-border)]"
                >
                  📄 {tpl.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Document Form Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingDoc ? 'تعديل الوثيقة' : 'وثيقة جديدة'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">العنوان *</label>
              <input type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">التصنيف</label>
              <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                {docCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">المحتوى</label>
            <textarea rows={15} value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} className="font-mono text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={handleSave} className="btn btn-primary">حفظ</button>
            <button onClick={() => setShowForm(false)} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* View Document Modal */}
      <Modal isOpen={!!viewDoc} onClose={() => setViewDoc(null)} title={viewDoc?.title || ''} size="lg">
        {viewDoc && (
          <div className="prose prose-sm max-w-none">
            <p className="text-xs text-[var(--color-text-muted)] mb-3">
              التصنيف: {docCategories.find(c => c.id === viewDoc.category)?.label} — آخر تحديث: {new Date(viewDoc.updatedAt).toLocaleDateString('ar')}
            </p>
            <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg">{viewDoc.content}</pre>
          </div>
        )}
      </Modal>
    </div>
  );
}
