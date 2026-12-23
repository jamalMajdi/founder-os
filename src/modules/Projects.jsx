import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { PROJECT_PHASE_LABELS } from '../data/store';
import { Plus, Edit2, Trash2, FileText } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ImageManager from '../components/ImageManager';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';
import { deleteImages } from '../services/assets';

const PROJECT_STATUS_LABELS = {
  active: 'نشط', completed: 'مكتمل', on_hold: 'متوقف', planned: 'مخطط',
  in_progress: 'قيد التطوير', cancelled: 'ملغي',
};

export default function Projects() {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [showCaseStudy, setShowCaseStudy] = useState(null);
  const [editingCaseStudy, setEditingCaseStudy] = useState(false);

  const emptyProject = {
    name: '', client: '', type: 'client', description: '', scope: '',
    teamMembers: '', projectManager: '', startDate: '', deadline: '',
    budget: '', paymentStatus: '', phase: 'discovery', status: 'active',
    technologies: '', notes: '',
    // Case study fields
    problem: '', objectives: '', solution: '', keyFeatures: '',
    challenges: '', results: '', screenshots: '', liveDemo: '', repoUrl: '',
    testimonial: '', teamContributions: '',
  };
  const [formData, setFormData] = useState(emptyProject);
  const [caseStudyForm, setCaseStudyForm] = useState({});

  const lifecycleSteps = Object.entries(PROJECT_PHASE_LABELS);

  const qualityChecklist = [
    'المتطلبات معتمدة', 'التصميم معتمد', 'الكود تمت مراجعته',
    'الاختبارات مكتملة', 'مراجعة الأمان', 'فحص الأداء',
    'تم النشر', 'التسليم والتوثيق', 'قبول العميل',
  ];

  const handoverChecklist = [
    'التسليم النهائي', 'نقل بيانات الدخول بأمان', 'التوثيق',
    'التدريب', 'فترة الضمان/الدعم', 'المدفوعات المتبقية', 'رضا العميل',
  ];

  const handleSave = () => {
    if (!formData.name.trim()) { toast.warning('اسم المشروع إجباري'); return; }
    if (editingProject) {
      dispatch({ type: 'UPDATE_PROJECT', payload: { ...editingProject, ...formData } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_PROJECT', payload: formData });
      toast.success('تم إنشاء المشروع');
    }
    setShowForm(false);
    setEditingProject(null);
    setFormData(emptyProject);
  };

  const handleDelete = async (project) => {
    const ok = await confirm({
      message: `حذف المشروع «${project.name}»؟ سيتم حذف صوره المرفقة أيضاً.`,
      confirmLabel: 'حذف',
      danger: true,
    });
    if (!ok) return;
    const imageIds = (project.images || []).map(i => i.id);
    dispatch({ type: 'DELETE_PROJECT', payload: project.id });
    if (imageIds.length > 0) await deleteImages(imageIds).catch(() => {});
    toast.success('تم حذف المشروع');
    if (showCaseStudy?.id === project.id) setShowCaseStudy(null);
  };

  const handleSaveCaseStudy = () => {
    if (!showCaseStudy) return;
    dispatch({ type: 'UPDATE_PROJECT', payload: { ...showCaseStudy, ...caseStudyForm } });
    setShowCaseStudy({ ...showCaseStudy, ...caseStudyForm });
    setEditingCaseStudy(false);
    toast.success('تم حفظ دراسة الحالة');
  };

  const openCaseStudy = (project) => {
    setShowCaseStudy(project);
    setCaseStudyForm({
      problem: project.problem || '', objectives: project.objectives || '',
      solution: project.solution || '', keyFeatures: project.keyFeatures || '',
      challenges: project.challenges || '', results: project.results || '',
      screenshots: project.screenshots || '', liveDemo: project.liveDemo || '',
      repoUrl: project.repoUrl || '', testimonial: project.testimonial || '',
      teamContributions: project.teamContributions || '',
    });
    setEditingCaseStudy(false);
  };

  const updateCaseStudyImages = (images) => {
    if (!showCaseStudy) return;
    const updated = { ...showCaseStudy, images };
    dispatch({ type: 'UPDATE_PROJECT', payload: { id: showCaseStudy.id, images } });
    setShowCaseStudy(updated);
    setCaseStudyForm((prev) => ({ ...prev, images }));
  };

  // Open a specific project when navigated to (global search / dashboard links)
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId) {
      const project = state.projects.find(p => p.id === openId);
      if (project) {
        if (location.state?.openCaseStudy) openCaseStudy(project);
        else { setEditingProject(project); setFormData({ ...emptyProject, ...project }); setShowForm(true); }
      }
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const clientProjects = state.projects.filter(p => p.type === 'client');
  const demoProjects = state.projects.filter(p => p.type === 'demo');

  return (
    <div className="fade-in">
      <PageHeader
        title="إدارة المشاريع والتسليم"
        subtitle={`${clientProjects.length} مشروع عميل — ${demoProjects.length} مشروع تجريبي`}
        actions={
          <button onClick={() => { setEditingProject(null); setFormData(emptyProject); setShowForm(true); }} className="btn btn-primary">
            <Plus size={16} /> مشروع جديد
          </button>
        }
      />

      {state.projects.length === 0 ? (
        <div className="mb-6">
          <EmptyState
            icon={FileText}
            title="لا توجد مشاريع بعد"
            description="أنشئ مشروعاً عند بدء العمل مع عميل حقيقي، أو مشروعاً تجريبياً لبناء المحفظة. يمكنك توثيق دراسة حالة لكل مشروع لاحقاً."
            action={{ label: 'مشروع جديد', onClick: () => { setFormData(emptyProject); setShowForm(true); }, icon: Plus }}
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          {state.projects.map(project => (
            <div key={project.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{project.name}</h3>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    <span className={`badge ${project.type === 'client' ? 'badge-primary' : 'badge-neutral'}`}>
                      {project.type === 'client' ? 'عميل' : 'تجريبي'}
                    </span>
                    <span className="badge badge-warning">{PROJECT_PHASE_LABELS[project.phase] || project.phase}</span>
                    {project.status && <span className="badge badge-neutral">{PROJECT_STATUS_LABELS[project.status] || project.status}</span>}
                    {(project.images || []).length > 0 && (
                      <span className="badge badge-purple">📷 {project.images.length}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openCaseStudy(project)} className="btn btn-icon btn-secondary" title="دراسة الحالة" aria-label="دراسة الحالة"><FileText size={14} /></button>
                  <button onClick={() => { setEditingProject(project); setFormData({ ...emptyProject, ...project }); setShowForm(true); }} className="btn btn-icon btn-secondary" title="تعديل" aria-label="تعديل"><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(project)} className="btn btn-icon btn-secondary text-red-600" title="حذف" aria-label="حذف"><Trash2 size={14} /></button>
                </div>
              </div>
              {project.client && <p className="text-sm text-[var(--color-text-secondary)]">العميل: {project.client}</p>}
              {project.deadline && <p className="text-sm text-[var(--color-text-muted)]">الموعد: {project.deadline}</p>}
              {project.budget && <p className="text-sm text-green-600">الميزانية: {project.budget}</p>}
              <div className="mt-3">
                <div className="flex gap-1" role="img" aria-label={`تقدم المشروع: ${PROJECT_PHASE_LABELS[project.phase]}`}>
                  {lifecycleSteps.map(([key, label], i) => {
                    const currentIndex = lifecycleSteps.findIndex(([k]) => k === project.phase);
                    const isDone = i < currentIndex;
                    const isCurrent = i === currentIndex;
                    return <div key={key} className={`h-2 flex-1 rounded ${isDone ? 'bg-green-500' : isCurrent ? 'bg-blue-500' : 'bg-gray-200'}`} title={label} />;
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lifecycle & Checklists */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="section-card-title">دورة حياة المشروع</h2>
          <div className="space-y-2">
            {lifecycleSteps.map(([key, label], i) => (
              <div key={key} className="flex items-center gap-3 p-2">
                <span className="w-7 h-7 flex items-center justify-center rounded-full bg-primary-100 text-primary-700 text-xs font-bold shrink-0">{i + 1}</span>
                <span className="text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="card">
            <h2 className="section-card-title">قائمة جودة المشروع</h2>
            <div className="space-y-1">
              {qualityChecklist.map((item, i) => {
                const checked = (state.checklists?.quality || [])[i] || false;
                return (
                  <label key={i} className="flex items-center gap-2 p-1.5 rounded hover:bg-[var(--color-surface-hover)] cursor-pointer text-sm">
                    <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                      const current = [...(state.checklists?.quality || [])]; current[i] = e.target.checked;
                      dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), quality: current } } });
                    }} /><span>{item}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="card">
            <h2 className="section-card-title">تسليم العميل</h2>
            <div className="space-y-1">
              {handoverChecklist.map((item, i) => {
                const checked = (state.checklists?.handover || [])[i] || false;
                return (
                  <label key={i} className="flex items-center gap-2 p-1.5 rounded hover:bg-[var(--color-surface-hover)] cursor-pointer text-sm">
                    <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                      const current = [...(state.checklists?.handover || [])]; current[i] = e.target.checked;
                      dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), handover: current } } });
                    }} /><span>{item}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Project Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingProject(null); }} title={editingProject ? 'تعديل المشروع' : 'مشروع جديد'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div><label className="form-label" htmlFor="p-name">اسم المشروع *</label><input id="p-name" type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} /></div>
            <div><label className="form-label" htmlFor="p-client">العميل</label><input id="p-client" type="text" value={formData.client} onChange={e => setFormData({ ...formData, client: e.target.value })} /></div>
            <div><label className="form-label" htmlFor="p-type">النوع</label><select id="p-type" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}><option value="client">مشروع عميل</option><option value="demo">مشروع تجريبي</option></select></div>
            <div><label className="form-label" htmlFor="p-phase">المرحلة</label><select id="p-phase" value={formData.phase} onChange={e => setFormData({ ...formData, phase: e.target.value })}>{lifecycleSteps.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
            <div><label className="form-label" htmlFor="p-status">الحالة</label>
              <select id="p-status" value={formData.status || 'active'} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                <option value="active">نشط</option>
                <option value="in_progress">قيد التطوير</option>
                <option value="on_hold">متوقف مؤقتاً</option>
                <option value="completed">مكتمل</option>
                <option value="planned">مخطط</option>
                <option value="cancelled">ملغي</option>
              </select>
            </div>
            <div><label className="form-label" htmlFor="p-pm">مدير المشروع</label><input id="p-pm" type="text" value={formData.projectManager || ''} onChange={e => setFormData({ ...formData, projectManager: e.target.value })} /></div>
            <div><label className="form-label" htmlFor="p-start">تاريخ البدء</label><input id="p-start" type="date" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} /></div>
            <div><label className="form-label" htmlFor="p-deadline">الموعد النهائي</label><input id="p-deadline" type="date" value={formData.deadline} onChange={e => setFormData({ ...formData, deadline: e.target.value })} /></div>
            <div><label className="form-label" htmlFor="p-budget">الميزانية</label><input id="p-budget" type="text" value={formData.budget} onChange={e => setFormData({ ...formData, budget: e.target.value })} placeholder="مثال: 2000$" /></div>
            <div><label className="form-label" htmlFor="p-tech">التقنيات</label><input id="p-tech" type="text" value={formData.technologies || ''} onChange={e => setFormData({ ...formData, technologies: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="form-label" htmlFor="p-desc">الوصف</label><textarea id="p-desc" rows={2} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} /></div>
            <div className="md:col-span-2"><label className="form-label" htmlFor="p-scope">نطاق العمل</label><textarea id="p-scope" rows={2} value={formData.scope} onChange={e => setFormData({ ...formData, scope: e.target.value })} /></div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSave} className="btn btn-primary">حفظ</button>
            <button onClick={() => { setShowForm(false); setEditingProject(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Case Study Modal */}
      <Modal isOpen={!!showCaseStudy} onClose={() => { setShowCaseStudy(null); setEditingCaseStudy(false); }} title={showCaseStudy ? `دراسة الحالة: ${showCaseStudy.name}` : ''} size="lg">
        {showCaseStudy && (
          <div className="space-y-4">
            {!editingCaseStudy ? (
              <>
                {/* View Mode */}
                <div className="flex justify-between items-start gap-2 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    <span className={`badge ${showCaseStudy.type === 'client' ? 'badge-primary' : 'badge-neutral'}`}>
                      {showCaseStudy.type === 'client' ? 'مشروع عميل' : 'مشروع تجريبي داخلي'}
                    </span>
                    {showCaseStudy.client && <span className="badge badge-neutral">العميل: {showCaseStudy.client}</span>}
                    <span className="badge badge-warning">{PROJECT_PHASE_LABELS[showCaseStudy.phase] || showCaseStudy.phase}</span>
                    {showCaseStudy.status && <span className="badge badge-neutral">{PROJECT_STATUS_LABELS[showCaseStudy.status] || showCaseStudy.status}</span>}
                  </div>
                  <button onClick={() => setEditingCaseStudy(true)} className="btn btn-sm btn-secondary"><Edit2 size={14} /> تعديل</button>
                </div>

                <div className="space-y-3">
                  <CaseStudyField label="نظرة عامة" value={showCaseStudy.description} emptyHint="لم يُكتب وصف للمشروع بعد" />
                  <CaseStudyField label="المشكلة" value={showCaseStudy.problem} emptyHint="لم يتم تحديد المشكلة بعد" />
                  <CaseStudyField label="الأهداف" value={showCaseStudy.objectives} emptyHint="لم يتم تحديد الأهداف بعد" />
                  <CaseStudyField label="الحل المقترح" value={showCaseStudy.solution} emptyHint="لم يتم توثيق الحل بعد" />
                  <CaseStudyField label="التقنيات المستخدمة" value={showCaseStudy.technologies} />
                  <CaseStudyField label="الميزات الرئيسية" value={showCaseStudy.keyFeatures} emptyHint="لم يتم توثيق الميزات بعد" />
                  <CaseStudyField label="التحديات والحلول" value={showCaseStudy.challenges} emptyHint="لم يتم توثيق التحديات بعد" />
                  <CaseStudyField label="النتائج" value={showCaseStudy.results} emptyHint="لم يتم تسجيل نتائج قابلة للقياس بعد" />
                  <CaseStudyField label="مساهمات الفريق" value={showCaseStudy.teamContributions} />

                  {/* Images gallery */}
                  <div>
                    <p className="form-label">صور المشروع</p>
                    <ImageManager
                      images={showCaseStudy.images || []}
                      onChange={updateCaseStudyImages}
                      editable={false}
                    />
                  </div>

                  {showCaseStudy.liveDemo && <div className="text-sm"><span className="text-[var(--color-text-muted)]">الرابط المباشر:</span> <a href={showCaseStudy.liveDemo} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline mr-1">{showCaseStudy.liveDemo}</a></div>}
                  {showCaseStudy.repoUrl && <div className="text-sm"><span className="text-[var(--color-text-muted)]">مستودع الكود:</span> <a href={showCaseStudy.repoUrl} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline mr-1">{showCaseStudy.repoUrl}</a></div>}
                  {showCaseStudy.testimonial && (
                    <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                      <p className="text-xs text-green-600 font-medium mb-1">شهادة العميل</p>
                      <p className="text-sm text-green-800 italic">"{showCaseStudy.testimonial}"</p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Edit Mode */}
                <div className="space-y-3">
                  <div><label className="form-label" htmlFor="cs-problem">المشكلة التي حلها المشروع</label><textarea id="cs-problem" rows={3} value={caseStudyForm.problem} onChange={e => setCaseStudyForm({ ...caseStudyForm, problem: e.target.value })} placeholder="ما هي المشكلة التي كان المشروع يحلها؟" /></div>
                  <div><label className="form-label" htmlFor="cs-objectives">الأهداف</label><textarea id="cs-objectives" rows={2} value={caseStudyForm.objectives} onChange={e => setCaseStudyForm({ ...caseStudyForm, objectives: e.target.value })} placeholder="ما الأهداف التي تم تحقيقها؟" /></div>
                  <div><label className="form-label" htmlFor="cs-solution">الحل المقترح</label><textarea id="cs-solution" rows={3} value={caseStudyForm.solution} onChange={e => setCaseStudyForm({ ...caseStudyForm, solution: e.target.value })} placeholder="كيف تم حل المشكلة؟" /></div>
                  <div><label className="form-label" htmlFor="cs-features">الميزات الرئيسية</label><textarea id="cs-features" rows={3} value={caseStudyForm.keyFeatures} onChange={e => setCaseStudyForm({ ...caseStudyForm, keyFeatures: e.target.value })} placeholder="ما الميزات الأساسية التي تم تطويرها؟" /></div>
                  <div><label className="form-label" htmlFor="cs-challenges">التحديات والحلول</label><textarea id="cs-challenges" rows={3} value={caseStudyForm.challenges} onChange={e => setCaseStudyForm({ ...caseStudyForm, challenges: e.target.value })} placeholder="ما التحديات التي واجهتموها وكيف تم حلها؟" /></div>
                  <div><label className="form-label" htmlFor="cs-results">النتائج القابلة للقياس</label><textarea id="cs-results" rows={3} value={caseStudyForm.results} onChange={e => setCaseStudyForm({ ...caseStudyForm, results: e.target.value })} placeholder="ما النتائج المحققة؟ (أرقام، تحسينات...) — لا تكتب نتائج غير موجودة" /></div>
                  <div><label className="form-label" htmlFor="cs-team">مساهمات الفريق</label><textarea id="cs-team" rows={2} value={caseStudyForm.teamContributions} onChange={e => setCaseStudyForm({ ...caseStudyForm, teamContributions: e.target.value })} placeholder="دور كل عضو في الفريق..." /></div>

                  {/* Images */}
                  <div className="form-section">
                    <p className="form-section-title">صور ولقطات المشروع</p>
                    <ImageManager
                      images={showCaseStudy.images || []}
                      onChange={updateCaseStudyImages}
                      editable
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="form-label" htmlFor="cs-demo">الرابط المباشر</label><input id="cs-demo" type="url" value={caseStudyForm.liveDemo} onChange={e => setCaseStudyForm({ ...caseStudyForm, liveDemo: e.target.value })} placeholder="https://…" /></div>
                    <div><label className="form-label" htmlFor="cs-repo">مستودع الكود</label><input id="cs-repo" type="url" value={caseStudyForm.repoUrl} onChange={e => setCaseStudyForm({ ...caseStudyForm, repoUrl: e.target.value })} placeholder="https://…" /></div>
                  </div>
                  <div><label className="form-label" htmlFor="cs-testimonial">شهادة العميل</label><textarea id="cs-testimonial" rows={2} value={caseStudyForm.testimonial} onChange={e => setCaseStudyForm({ ...caseStudyForm, testimonial: e.target.value })} placeholder="شهادة العميل (عند التوفر والموافقة فقط)" /></div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleSaveCaseStudy} className="btn btn-primary">حفظ دراسة الحالة</button>
                  <button onClick={() => setEditingCaseStudy(false)} className="btn btn-secondary">إلغاء</button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function CaseStudyField({ label, value, emptyHint }) {
  if (!value) {
    return emptyHint ? (
      <div className="text-sm p-2 bg-gray-50 rounded border border-dashed border-gray-200">
        <span className="text-[var(--color-text-muted)]">{label}:</span>{' '}
        <span className="text-[var(--color-text-muted)] italic">{emptyHint}</span>
      </div>
    ) : null;
  }
  return (
    <div className="text-sm">
      <span className="text-[var(--color-text-muted)] font-medium">{label}:</span>
      <p className="mt-0.5 whitespace-pre-wrap">{value}</p>
    </div>
  );
}
