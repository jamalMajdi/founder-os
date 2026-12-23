import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { Plus, Edit2, Trash2, FileText, FolderKanban } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';
import { deleteImages } from '../services/assets';

export default function Portfolio() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const emptyProject = {
    name: '', type: 'demo', client: '', problem: '', solution: '',
    technologies: '', teamContributions: '', features: '', challenges: '',
    results: '', screenshots: '', liveDemo: '', repoUrl: '', testimonial: '',
    status: 'in_progress',
  };
  const [formData, setFormData] = useState(emptyProject);

  const demoChecklist = [
    'اختيار فكرة المشروع', 'تحديد المستخدمين المستهدفين', 'تحديد المشكلة',
    'تحليل المتطلبات', 'تحديد نطاق MVP', 'تدفقات المستخدمين',
    'Wireframes', 'تصميم UI', 'تحديد المعمارية', 'تصميم قاعدة البيانات',
    'تطوير Frontend', 'تطوير Backend', 'تكامل APIs',
    'تنفيذ المصادقة والصلاحيات', 'اختبار الوظائف', 'اختبار التجاوب',
    'مراجعة الأمان', 'نشر المشروع', 'إعداد التوثيق',
    'إنشاء عرض المحفظة', 'تسجيل فيديو توضيحي',
  ];

  const checklistChecked = (state.checklists?.demoProject || []).filter(Boolean).length;

  const handleSave = () => {
    if (!formData.name.trim()) { toast.warning('اسم المشروع إجباري'); return; }
    if (editingProject) {
      dispatch({ type: 'UPDATE_PROJECT', payload: { ...editingProject, ...formData } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_PROJECT', payload: { ...formData } });
      toast.success('تم إنشاء المشروع');
    }
    setShowForm(false);
    setEditingProject(null);
    setFormData(emptyProject);
  };

  const handleDelete = async (project) => {
    const ok = await confirm({
      message: `حذف المشروع «${project.name}»؟ سيتم حذف صوره أيضاً.`,
      confirmLabel: 'حذف', danger: true,
    });
    if (!ok) return;
    const imageIds = (project.images || []).map(i => i.id);
    dispatch({ type: 'DELETE_PROJECT', payload: project.id });
    if (imageIds.length > 0) await deleteImages(imageIds).catch(() => {});
    toast.success('تم حذف المشروع');
  };

  return (
    <div className="fade-in">
      <PageHeader
        title="المحفظة وتطوير المشاريع"
        subtitle="بناء المحفظة الأولية وإنجاز مشاريع مميزة"
        actions={
          <button onClick={() => { setEditingProject(null); setFormData(emptyProject); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> مشروع جديد
          </button>
        }
      />

      {/* Demo Project Checklist */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
          <h2 className="section-card-title mb-0">قائمة تطوير مشروع المحفظة</h2>
          <span className="badge badge-primary">{checklistChecked}/{demoChecklist.length}</span>
        </div>
        <div className="progress-bar mb-3">
          <div className="progress-bar-fill bg-primary-500" style={{ width: `${(checklistChecked / demoChecklist.length) * 100}%` }} />
        </div>
        <p className="text-sm text-[var(--color-text-muted)] mb-3">
          المشروع الأول يجب أن يكون تطبيق عملي واقعي يعرض قدرات الفريق. خيارات مقترحة:
          نظام إدارة مركز تدريبات، منصة حجز، لوحة إدارة أعمال.
        </p>
        <div className="bg-amber-50 p-3 rounded-lg mb-4">
          <p className="text-sm text-amber-800">يمكن اختيار المشروع لاحقاً — لا يوجد مشروع مفروض حالياً.</p>
        </div>
        <div className="space-y-1">
          {demoChecklist.map((item, i) => {
            const checked = (state.checklists?.demoProject || [])[i] || false;
            return (
              <label key={i} className={`flex items-center gap-2 p-1.5 rounded cursor-pointer text-sm ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                  const current = [...(state.checklists?.demoProject || [])];
                  current[i] = e.target.checked;
                  dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), demoProject: current } } });
                }} />
                <span className={checked ? 'line-through text-green-800' : ''}>{i + 1}. {item}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Projects List */}
      <div className="card">
        <h2 className="section-card-title">مشاريع المحفظة</h2>
        {state.projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="لا توجد مشاريع بعد"
            description="عند اختيار فكرة المشروع، أنشئه هنا لبدء قائمة التحقق — التمييز بين مشاريع تجريبية داخلية ومشاريع عملاء حقيقيين."
            action={{ label: 'مشروع جديد', onClick: () => setShowForm(true), icon: Plus }}
          />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {state.projects.map(project => (
              <div key={project.id} className="border border-[var(--color-border)] rounded-lg p-4">
                <div className="flex justify-between items-start mb-2 gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{project.name}</h3>
                    <div className="flex gap-1.5 mt-1 flex-wrap">
                      <span className={`badge ${project.type === 'client' ? 'badge-primary' : 'badge-neutral'}`}>
                        {project.type === 'client' ? 'مشروع عميل' : 'مشروع تجريبي'}
                      </span>
                      {(project.images || []).length > 0 && <span className="badge badge-purple">📷 {project.images.length}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => navigate('/projects', { state: { openId: project.id, openCaseStudy: true } })}
                      className="btn btn-icon btn-secondary"
                      title="دراسة الحالة"
                      aria-label="دراسة الحالة"
                    >
                      <FileText size={14} />
                    </button>
                    <button onClick={() => { setEditingProject(project); setFormData({ ...emptyProject, ...project }); setShowForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                    <button onClick={() => handleDelete(project)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                  </div>
                </div>
                {project.description && <p className="text-sm text-[var(--color-text-secondary)] mt-2">{project.description}</p>}
                {project.technologies && <p className="text-xs text-[var(--color-text-muted)] mt-2">التقنيات: {project.technologies}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Project Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingProject(null); }} title={editingProject ? 'تعديل المشروع' : 'مشروع جديد'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="pf-name">اسم المشروع *</label>
              <input id="pf-name" type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="pf-type">النوع</label>
              <select id="pf-type" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                <option value="demo">مشروع تجريبي داخلي</option>
                <option value="client">مشروع عميل حقيقي</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="pf-desc">الوصف</label>
              <textarea id="pf-desc" rows={2} value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">المشكلة والحل</label>
              <textarea rows={2} value={formData.problem || ''} onChange={e => setFormData({ ...formData, problem: e.target.value })} placeholder="المشكلة..." />
              <textarea rows={2} value={formData.solution || ''} onChange={e => setFormData({ ...formData, solution: e.target.value })} placeholder="الحل المقترح..." className="mt-2" />
            </div>
            <div>
              <label className="form-label" htmlFor="pf-tech">التقنيات</label>
              <input id="pf-tech" type="text" value={formData.technologies || ''} onChange={e => setFormData({ ...formData, technologies: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="pf-status">الحالة</label>
              <select id="pf-status" value={formData.status || 'in_progress'} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                <option value="in_progress">قيد التطوير</option>
                <option value="completed">مكتمل</option>
                <option value="planned">مخطط</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="pf-demo">الرابط المباشر</label>
              <input id="pf-demo" type="url" value={formData.liveDemo || ''} onChange={e => setFormData({ ...formData, liveDemo: e.target.value })} placeholder="https://…" />
            </div>
            <div>
              <label className="form-label" htmlFor="pf-repo">مستودع الكود</label>
              <input id="pf-repo" type="url" value={formData.repoUrl || ''} onChange={e => setFormData({ ...formData, repoUrl: e.target.value })} placeholder="https://…" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSave} className="btn btn-primary">حفظ</button>
            <button onClick={() => { setShowForm(false); setEditingProject(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
