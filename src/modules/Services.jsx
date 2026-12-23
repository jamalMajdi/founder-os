import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { SERVICE_CATEGORIES, DEFAULT_SERVICES, PRICING_MODELS, pricingLabel } from '../data/store';
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight, Briefcase } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const EMPTY_SERVICES = [];

export default function Services() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('all');
  const [subcategoryFilter, setSubcategoryFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const emptyService = {
    name: '', description: '', targetCustomer: '', problem: '',
    deliverables: '', complexity: 'متوسط', status: 'available', category: 'web',
    subcategory: '', technologies: '', pricingModel: '', pricingText: '', internalNotes: '',
  };
  const [formData, setFormData] = useState(emptyService);

  // Initialize services from defaults if not yet in state (keeps existing data)
  useEffect(() => {
    if (!state.services || state.services.length === 0) {
      const allDefaults = Object.values(DEFAULT_SERVICES).flat();
      dispatch({ type: 'UPDATE_SERVICES', payload: allDefaults });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const services = state.services || EMPTY_SERVICES;

  // Derive subcategories from actual data — never breaks existing records
  const subcategories = useMemo(() => {
    const set = new Set();
    services.forEach(s => { if (s.subcategory && s.subcategory.trim()) set.add(s.subcategory.trim()); });
    return [...set].sort((a, b) => a.localeCompare(b, 'ar'));
  }, [services]);

  const filteredServices = services.filter(s => {
    if (activeCategory !== 'all' && s.category !== activeCategory) return false;
    if (subcategoryFilter !== 'all' && (s.subcategory || '').trim() !== subcategoryFilter) return false;
    return true;
  });

  const handleSave = () => {
    if (!formData.name.trim()) { toast.warning('اسم الخدمة إجباري'); return; }
    let updated;
    if (editingService) {
      updated = services.map(s => (s.id === editingService.id ? { ...editingService, ...formData } : s));
    } else {
      updated = [...services, { ...formData, id: `svc_${Date.now()}` }];
    }
    dispatch({ type: 'UPDATE_SERVICES', payload: updated });
    setShowForm(false);
    setEditingService(null);
    setFormData(emptyService);
    toast.success(editingService ? 'تم حفظ التعديلات' : 'تمت إضافة الخدمة');
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ message: 'حذف هذه الخدمة من الكتالوج؟', confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'UPDATE_SERVICES', payload: services.filter(s => s.id !== id) });
    toast.success('تم الحذف');
  };

  const handleToggleStatus = (service) => {
    const updated = services.map(s =>
      s.id === service.id ? { ...s, status: s.status === 'available' ? 'unavailable' : 'available' } : s,
    );
    dispatch({ type: 'UPDATE_SERVICES', payload: updated });
    toast.info(service.status === 'available' ? 'أُوقفت الخدمة مؤقتاً' : 'أُعيدت الخدمة للتوفر');
  };

  const availableCount = services.filter(s => s.status === 'available').length;


  // Open a service when navigated from global search
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'service') {
      const service = (state.services || []).find(s => s.id === openId);
      if (service) {
        // oxlint-disable-next-line react/set-state-in-effect -- open record once on search navigation
        setEditingService(service);
        setFormData({ ...emptyService, ...service });
        setShowForm(true);
      }
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  return (
    <div className="fade-in">
      <PageHeader
        title="كتالوج الخدمات"
        subtitle={`${services.length} خدمة — ${availableCount} متاحة حالياً. التسعير يُحدَّد يدوياً لكل خدمة.`}
        actions={
          <button onClick={() => { setEditingService(null); setFormData(emptyService); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> خدمة جديدة
          </button>
        }
      />

      {/* Category tabs + subcategory filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex gap-1 border-b border-[var(--color-border)] flex-1 overflow-x-auto" role="tablist">
          <button
            role="tab"
            aria-selected={activeCategory === 'all'}
            className={`tab-btn ${activeCategory === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            الكل ({services.length})
          </button>
          {SERVICE_CATEGORIES.map(cat => {
            const count = services.filter(s => s.category === cat.id).length;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={activeCategory === cat.id}
                className={`tab-btn ${activeCategory === cat.id ? 'is-active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.icon} {cat.name} ({count})
              </button>
            );
          })}
        </div>
        {subcategories.length > 0 && (
          <select
            value={subcategoryFilter}
            onChange={e => setSubcategoryFilter(e.target.value)}
            className="w-auto min-w-[150px]"
            aria-label="فلتر التصنيف الفرعي"
          >
            <option value="all">كل التصنيفات الفرعية</option>
            {subcategories.map(sc => <option key={sc} value={sc}>{sc}</option>)}
          </select>
        )}
      </div>

      {filteredServices.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={services.length === 0 ? 'الكتالوج فارغ' : 'لا خدمات مطابقة'}
          description={services.length === 0
            ? 'ستُضاف الخدمات الافتراضية تلقائياً عند أول فتح، ويمكنك تعديلها وإضافة خدماتك الخاصة مع التسعير والتصنيفات.'
            : 'جرّب إزالة الفلاتر أو أضف خدمة جديدة بهذا التصنيف.'}
          action={{ label: 'خدمة جديدة', onClick: () => setShowForm(true), icon: Plus }}
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map(service => (
            <div key={service.id} className={`card flex flex-col ${service.status !== 'available' ? 'opacity-75' : ''}`}>
              <div className="flex justify-between items-start gap-2 mb-2">
                <div className="min-w-0">
                  <h3 className="font-semibold">{service.name}</h3>
                  <div className="flex gap-1.5 mt-1 flex-wrap">
                    <span className={`badge ${service.status === 'available' ? 'badge-success' : 'badge-neutral'}`}>
                      {service.status === 'available' ? 'متاحة' : 'موقوفة'}
                    </span>
                    <span className="badge badge-primary">{SERVICE_CATEGORIES.find(c => c.id === service.category)?.name || service.category}</span>
                    {service.subcategory && <span className="badge badge-neutral">{service.subcategory}</span>}
                    <span className="badge badge-neutral">تعقيد: {service.complexity}</span>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => handleToggleStatus(service)} className="btn btn-icon btn-secondary" title={service.status === 'available' ? 'إيقاف' : 'تفعيل'} aria-label="تبديل التوفر">
                    {service.status === 'available' ? <ToggleRight size={16} className="text-green-600" /> : <ToggleLeft size={16} className="text-gray-400" />}
                  </button>
                  <button onClick={() => { setEditingService(service); setFormData({ ...emptyService, ...service }); setShowForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(service.id)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                </div>
              </div>

              {service.description && <p className="text-sm text-[var(--color-text-secondary)] mb-2">{service.description}</p>}

              <div className="space-y-1 text-xs text-[var(--color-text-muted)] flex-1">
                {service.targetCustomer && <p><strong>العميل:</strong> {service.targetCustomer}</p>}
                {service.problem && <p><strong>المشكلة:</strong> {service.problem}</p>}
                {service.deliverables && <p><strong>المخرجات:</strong> {service.deliverables}</p>}
                {service.technologies && <p><strong>التقنيات:</strong> {service.technologies}</p>}
              </div>

              <div className="border-t border-[var(--color-border)] mt-3 pt-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--color-text-secondary)]">{pricingLabel(service)}</p>
                  {service.pricingText && <p className="text-sm font-bold text-green-700 truncate">{service.pricingText}</p>}
                </div>
              </div>
              {service.internalNotes && (
                <p className="text-[11px] text-amber-700 bg-amber-50 rounded p-1.5 mt-2">🔒 {service.internalNotes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="card mt-6 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>مبدأ:</strong> لا يفترض النظام أي أسعار. الأسعار تُدخل يدوياً لكل خدمة بعد فهم متطلبات كل مشروع —
          والتسعير في العروض يبقى منفصلاً في قائمة تحقق العرض (CRM).
        </p>
      </div>

      {/* Service Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingService(null); }} title={editingService ? 'تعديل الخدمة' : 'خدمة جديدة'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="s-name">اسم الخدمة *</label>
              <input id="s-name" type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="s-category">التصنيف الرئيسي</label>
              <select id="s-category" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                {SERVICE_CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="s-sub">التصنيف الفرعي (اختياري)</label>
              <input
                id="s-sub"
                type="text"
                list="subcategories-list"
                value={formData.subcategory || ''}
                onChange={e => setFormData({ ...formData, subcategory: e.target.value })}
                placeholder="مثال: متاجر، أنظمة حجز…"
              />
              <datalist id="subcategories-list">
                {subcategories.map(sc => <option key={sc} value={sc} />)}
              </datalist>
            </div>
            <div>
              <label className="form-label" htmlFor="s-complexity">التعقيد</label>
              <select id="s-complexity" value={formData.complexity} onChange={e => setFormData({ ...formData, complexity: e.target.value })}>
                <option value="منخفض">منخفض</option>
                <option value="متوسط">متوسط</option>
                <option value="عالي">عالي</option>
              </select>
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="s-desc">الوصف</label>
            <textarea id="s-desc" rows={2} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="s-target">العميل المستهدف</label>
              <input id="s-target" type="text" value={formData.targetCustomer} onChange={e => setFormData({ ...formData, targetCustomer: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="s-problem">مشكلة العميل</label>
              <input id="s-problem" type="text" value={formData.problem} onChange={e => setFormData({ ...formData, problem: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="s-deliverables">المخرجات</label>
            <input id="s-deliverables" type="text" value={formData.deliverables} onChange={e => setFormData({ ...formData, deliverables: e.target.value })} placeholder="مثال: موقع متكامل + لوحة تحكم + توثيق" />
          </div>

          <div>
            <label className="form-label" htmlFor="s-tech">التقنيات</label>
            <input id="s-tech" type="text" value={formData.technologies || ''} onChange={e => setFormData({ ...formData, technologies: e.target.value })} placeholder="React, Node.js, PostgreSQL…" />
          </div>

          {/* Pricing */}
          <div className="form-section">
            <p className="form-section-title">التسعير (يدوي — لا يُفترض أي سعر)</p>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="form-label" htmlFor="s-pricing-model">نمط التسعير</label>
                <select id="s-pricing-model" value={formData.pricingModel || ''} onChange={e => setFormData({ ...formData, pricingModel: e.target.value })}>
                  {PRICING_MODELS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="s-pricing-text">قيمة السعر (نص حر)</label>
                <input
                  id="s-pricing-text"
                  type="text"
                  value={formData.pricingText || ''}
                  onChange={e => setFormData({ ...formData, pricingText: e.target.value })}
                  placeholder="مثال: يبدأ من 800$ — أو: يُحدد بعد الاجتماع"
                  disabled={!formData.pricingModel || formData.pricingModel === 'undetermined'}
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <p className="form-section-title">إضافات داخلية</p>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="form-label" htmlFor="s-status">حالة الخدمة</label>
                <select id="s-status" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                  <option value="available">متاحة</option>
                  <option value="unavailable">موقوفة</option>
                  <option value="future">مستقبلاً</option>
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="s-notes">ملاحظات داخلية</label>
                <input id="s-notes" type="text" value={formData.internalNotes || ''} onChange={e => setFormData({ ...formData, internalNotes: e.target.value })} placeholder="ملاحظات لا تُعرض للعميل" />
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} className="btn btn-primary">{editingService ? 'حفظ التعديلات' : 'إضافة الخدمة'}</button>
            <button onClick={() => { setShowForm(false); setEditingService(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
