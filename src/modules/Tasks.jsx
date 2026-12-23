import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import {
  TASK_STATUS_LABELS, TASK_STATUS_COLORS, PRIORITY_LABELS, PRIORITY_COLORS,
  PHASE_LABELS, getUnmetDependencies,
} from '../data/store';
import { formatDate } from '../utils/format';
import { Plus, Search, Edit2, Trash2, Lock, Link2, ShieldAlert } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { CompletionModal, OverrideModal } from '../components/CompletionModals';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const SORT_OPTIONS = [
  { value: 'default', label: 'الترتيب الافتراضي' },
  { value: 'priority', label: 'حسب الأولوية' },
  { value: 'due', label: 'حسب موعد الاستحقاق' },
  { value: 'title', label: 'حسب العنوان' },
  { value: 'status', label: 'حسب الحالة' },
];

export default function Tasks() {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();

  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterPhase, setFilterPhase] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [showDetail, setShowDetail] = useState(null);
  const [completionTask, setCompletionTask] = useState(null);
  const [overrideInfo, setOverrideInfo] = useState(null); // { task, unmet }

  const emptyTask = {
    title: '', description: '', phase: 'foundation', category: '',
    priority: 'medium', status: 'not_started', assignee: '',
    startDate: '', dueDate: '', dependencies: [],
    completionCriteria: '', expectedDeliverable: '', expectedEvidence: '', steps: [], completedSteps: [], notes: '',
  };
  const [formData, setFormData] = useState(emptyTask);

  const [stepsText, setStepsText] = useState('');

  // Open a specific task when navigated to (global search / dashboard links)
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'task') {
      const task = state.tasks.find(t => t.id === openId);
      if (task) setShowDetail(task);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const statusOrder = { in_progress: 0, blocked: 1, under_review: 2, not_started: 3, completed: 4, cancelled: 5 };

  const filteredTasks = useMemo(() => {
    const list = state.tasks.filter(t => {
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        if (!(t.title || '').toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q)) return false;
      }
      if (filterStatus !== 'all' && t.status !== filterStatus) return false;
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
      if (filterPhase !== 'all' && t.phase !== filterPhase) return false;
      return true;
    });
    const sorted = [...list];
    if (sortBy === 'priority') sorted.sort((a, b) => (priorityOrder[a.priority] ?? 9) - (priorityOrder[b.priority] ?? 9));
    else if (sortBy === 'due') sorted.sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    else if (sortBy === 'title') sorted.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ar'));
    else if (sortBy === 'status') sorted.sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9));
    return sorted;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.tasks, searchTerm, filterStatus, filterPriority, filterPhase, sortBy]);

  const handleSave = () => {
    if (!formData.title.trim()) {
      toast.warning('عنوان المهمة إجباري');
      return;
    }
    const steps = stepsText
      .split('\n')
      .map(step => step.trim())
      .filter(Boolean);
    const payload = {
      ...formData,
      steps,
      expectedEvidence: formData.expectedEvidence || formData.expectedDeliverable,
      expectedDeliverable: formData.expectedEvidence || formData.expectedDeliverable,
    };
    if (editingTask) {
      dispatch({ type: 'UPDATE_TASK', payload: { ...editingTask, ...payload } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_TASK', payload });
      toast.success('تمت إضافة المهمة');
    }
    setShowForm(false);
    setEditingTask(null);
    setFormData(emptyTask);
    setStepsText('');
  };

  const handleEdit = (task) => {
    setEditingTask(task);
    setFormData({
      title: task.title, description: task.description, phase: task.phase,
      category: task.category, priority: task.priority, status: task.status,
      assignee: task.assignee, startDate: task.startDate, dueDate: task.dueDate,
      dependencies: task.dependencies || [], completionCriteria: task.completionCriteria,
      expectedDeliverable: task.expectedDeliverable,
      expectedEvidence: task.expectedEvidence || task.expectedDeliverable || '',
      steps: task.steps || [], completedSteps: task.completedSteps || [],
      notes: task.notes,
    });
    setStepsText((task.steps || []).join('\n'));
    setShowForm(true);
  };

  const loadStarterTasks = () => {
    dispatch({ type: 'LOAD_DEFAULT_TASKS' });
    toast.success('تم تحميل خطة التأسيس الجاهزة');
  };

  const toggleTaskStep = (task, stepIndex) => {
    const completedSteps = task.completedSteps || [];
    const next = completedSteps.includes(stepIndex)
      ? completedSteps.filter(index => index !== stepIndex)
      : [...completedSteps, stepIndex];
    dispatch({ type: 'UPDATE_TASK', payload: { ...task, completedSteps: next } });
    if (showDetail?.id === task.id) setShowDetail({ ...task, completedSteps: next });
  };

  const handleDelete = async (id) => {
    const ok = await confirm({ message: 'هل أنت متأكد من حذف هذه المهمة؟', confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_TASK', payload: id });
    toast.success('تم حذف المهمة');
    if (showDetail?.id === id) setShowDetail(null);
  };

  const handleStatusChange = (task, newStatus) => {
    if (newStatus === 'completed') {
      const unmet = getUnmetDependencies(task, state.tasks);
      if (unmet.length > 0) {
        setOverrideInfo({ task, unmet });
        return;
      }
      setCompletionTask(task);
    } else {
      dispatch({ type: 'UPDATE_TASK', payload: { ...task, status: newStatus } });
      toast.success(`تم تحديث الحالة: ${TASK_STATUS_LABELS[newStatus]}`);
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
    toast.warning('تم الإكمال بتجاوز التبعيات — سُجّل التفسير في سجل النشاط');
  };

  const openForm = () => {
    setEditingTask(null);
    setFormData(emptyTask);
    setStepsText('');
    setShowForm(true);
  };

  const availableDependencies = state.tasks.filter(t => !editingTask || t.id !== editingTask.id);

  const toggleDependency = (depId) => {
    const current = formData.dependencies || [];
    if (current.includes(depId)) {
      setFormData({ ...formData, dependencies: current.filter(d => d !== depId) });
    } else {
      setFormData({ ...formData, dependencies: [...current, depId] });
    }
  };

  const getDependencyNames = (task) => {
    if (!task.dependencies || task.dependencies.length === 0) return [];
    return task.dependencies.map(depId => {
      const dep = state.tasks.find(t => t.id === depId);
      return dep
        ? { id: depId, title: dep.title, status: dep.status, statusLabel: TASK_STATUS_LABELS[dep.status] }
        : { id: depId, title: '(محذوفة)', status: 'unknown', statusLabel: 'محذوفة' };
    });
  };

  const completedCount = state.tasks.filter(t => t.status === 'completed').length;
  const overriddenCount = state.tasks.filter(t => t.overrideDependencies && t.status === 'completed').length;

  return (
    <div className="fade-in">
      <PageHeader
        title="إدارة المهام"
        subtitle={`${state.tasks.length} مهمة — ${completedCount} مكتملة${overriddenCount > 0 ? ` (${overriddenCount} بتجاوز)` : ''}`}
        actions={
          <button onClick={openForm} className="btn btn-primary">
            <Plus size={16} /> مهمة جديدة
          </button>
        }
      />

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="بحث في المهام…"
                className="pr-9"
                aria-label="بحث في المهام"
              />
            </div>
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-auto min-w-[130px]" aria-label="فلتر الحالة">
            <option value="all">كل الحالات</option>
            {Object.entries(TASK_STATUS_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
          <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="w-auto min-w-[130px]" aria-label="فلتر الأولوية">
            <option value="all">كل الأولويات</option>
            {Object.entries(PRIORITY_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
          <select value={filterPhase} onChange={e => setFilterPhase(e.target.value)} className="w-auto min-w-[130px]" aria-label="فلتر المرحلة">
            <option value="all">كل المراحل</option>
            {Object.entries(PHASE_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </select>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="w-auto min-w-[140px]" aria-label="الترتيب">
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Tasks Table */}
      <div className="card overflow-x-auto">
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={Search}
            title={state.tasks.length === 0 ? 'لا توجد مهام بعد' : 'لا نتائج مطابقة'}
            description={state.tasks.length === 0
              ? 'ابدأ بمهمة خاصة بك، أو حمّل خطة تأسيسية اختيارية تتضمن شرحاً وخطوات ودليلاً لكل مهمة.'
              : 'جرّب تعديل كلمة البحث أو إلغاء الفلاتر.'}
            action={state.tasks.length === 0 ? { label: 'مهمة جديدة', onClick: openForm, icon: Plus } : undefined}
          >
            {state.tasks.length === 0 && (
              <button onClick={loadStarterTasks} className="btn btn-secondary mt-2">
                تحميل خطة التأسيس الجاهزة
              </button>
            )}
          </EmptyState>
        ) : (
          <table>
            <thead>
              <tr>
                <th>المهمة</th>
                <th>الحالة</th>
                <th>الأولوية</th>
                <th>المرحلة</th>
                <th>المسؤول</th>
                <th>الموعد</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(task => {
                const isOverdue = task.dueDate && task.status !== 'completed' && task.status !== 'cancelled' && task.dueDate < new Date().toISOString().split('T')[0];
                const unmet = task.status !== 'completed' ? getUnmetDependencies(task, state.tasks) : [];
                const hasDeps = task.dependencies && task.dependencies.length > 0;
                const isOverridden = task.overrideDependencies && task.status === 'completed';
                return (
                  <tr key={task.id} className={isOverdue ? 'bg-red-50' : ''}>
                    <td>
                      <div className="cursor-pointer hover:text-primary-600" onClick={() => setShowDetail(task)}>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium">{task.title}</span>
                          {hasDeps && unmet.length > 0 && task.status !== 'completed' && (
                            <Lock size={12} className="text-orange-500" title={`محجوز: ${unmet.length} تبعيات لم تُستوفَ`} />
                          )}
                          {isOverridden && (
                            <span className="badge badge-purple" title={`تجاوز معتمد في ${task.overrideDate || ''}`}>
                              <ShieldAlert size={10} /> بتجاوز
                            </span>
                          )}
                        </div>
                        {task.description && <p className="text-xs text-[var(--color-text-muted)] mt-0.5 line-clamp-1">{task.description}</p>}
                        {hasDeps && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {getDependencyNames(task).map(dep => (
                              <span key={dep.id} className={`text-[10px] px-1.5 py-0.5 rounded ${dep.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                {dep.status === 'completed' ? '✓' : '○'} {dep.title.length > 22 ? dep.title.slice(0, 22) + '…' : dep.title}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <select
                        value={task.status}
                        onChange={e => handleStatusChange(task, e.target.value)}
                        className="text-xs py-1 px-2 w-auto"
                        aria-label={`حالة ${task.title}`}
                      >
                        {Object.entries(TASK_STATUS_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                      </select>
                    </td>
                    <td><span className={`badge ${PRIORITY_COLORS[task.priority]}`}>{PRIORITY_LABELS[task.priority]}</span></td>
                    <td className="text-sm text-[var(--color-text-secondary)]">{PHASE_LABELS[task.phase] || '-'}</td>
                    <td className="text-sm">{task.assignee || '-'}</td>
                    <td className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : ''}`}>
                      {formatDate(task.dueDate, state.settings) || '-'}{isOverdue && ' ⚠'}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={() => handleEdit(task)} className="btn btn-icon btn-secondary" title="تعديل" aria-label={`تعديل ${task.title}`}><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(task.id)} className="btn btn-icon btn-secondary text-red-600" title="حذف" aria-label={`حذف ${task.title}`}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Task Form Modal with Dependencies */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingTask(null); }} title={editingTask ? 'تعديل المهمة' : 'مهمة جديدة'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="task-title">عنوان المهمة *</label>
              <input id="task-title" type="text" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="عنوان المهمة..." />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="task-desc">الوصف</label>
              <textarea id="task-desc" rows={3} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="وصف تفصيلي..." />
            </div>
            <div>
              <label className="form-label" htmlFor="task-phase">المرحلة</label>
              <select id="task-phase" value={formData.phase} onChange={e => setFormData({ ...formData, phase: e.target.value })}>
                {Object.entries(PHASE_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="task-category">التصنيف</label>
              <input id="task-category" type="text" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} placeholder="مثال: فريق، علامة تجارية..." />
            </div>
            <div>
              <label className="form-label" htmlFor="task-priority">الأولوية</label>
              <select id="task-priority" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value })}>
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="task-status">الحالة</label>
              <select id="task-status" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                {Object.entries(TASK_STATUS_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="task-assignee">المسؤول</label>
              <input id="task-assignee" type="text" value={formData.assignee} onChange={e => setFormData({ ...formData, assignee: e.target.value })} placeholder="اسم المسؤول..." />
            </div>
            <div>
              <label className="form-label" htmlFor="task-start">تاريخ البدء</label>
              <input id="task-start" type="date" value={formData.startDate} onChange={e => setFormData({ ...formData, startDate: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="task-due">تاريخ الاستحقاق</label>
              <input id="task-due" type="date" value={formData.dueDate} onChange={e => setFormData({ ...formData, dueDate: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="task-criteria">معايير الإكمال</label>
              <input id="task-criteria" type="text" value={formData.completionCriteria} onChange={e => setFormData({ ...formData, completionCriteria: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="task-deliverable">المخرج المتوقع</label>
              <input id="task-deliverable" type="text" value={formData.expectedDeliverable} onChange={e => setFormData({ ...formData, expectedDeliverable: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="task-evidence">الدليل المطلوب عند الإغلاق</label>
              <textarea id="task-evidence" rows={2} value={formData.expectedEvidence} onChange={e => setFormData({ ...formData, expectedEvidence: e.target.value, expectedDeliverable: e.target.value })} placeholder="ما الدليل أو المخرج الذي يجب إرفاقه؟" />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="task-steps">خطوات التنفيذ (سطر لكل خطوة)</label>
              <textarea id="task-steps" rows={5} value={stepsText} onChange={e => setStepsText(e.target.value)} placeholder={'الخطوة الأولى\nالخطوة الثانية\nالخطوة الثالثة'} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="task-notes">ملاحظات</label>
              <textarea id="task-notes" rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
            </div>
          </div>

          {/* Dependencies Section */}
          <div className="form-section">
            <label className="form-label">
              <Link2 size={14} className="inline ml-1" /> التبعيات (المهام التي يجب أن تكتمل قبل هذه)
            </label>
            {availableDependencies.length === 0 ? (
              <p className="form-hint">لا توجد مهام أخرى لتحديد تبعيات</p>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-[var(--color-border)] rounded-lg p-2 space-y-1">
                {availableDependencies.map(t => {
                  const isSelected = (formData.dependencies || []).includes(t.id);
                  return (
                    <label key={t.id} className="flex items-center gap-2 p-1 rounded hover:bg-[var(--color-surface-hover)] cursor-pointer text-sm">
                      <input type="checkbox" checked={isSelected} onChange={() => toggleDependency(t.id)} className="w-3.5 h-3.5" />
                      <span className={t.status === 'completed' ? 'text-green-700' : ''}>
                        {t.status === 'completed' ? '✓' : '○'} {t.title}
                      </span>
                      <span className={`badge ${TASK_STATUS_COLORS[t.status]} text-xs mr-auto`}>{TASK_STATUS_LABELS[t.status]}</span>
                    </label>
                  );
                })}
              </div>
            )}
            {(formData.dependencies || []).length > 0 && (
              <p className="form-hint">محدد: {(formData.dependencies || []).length} تبعية/تبعيات</p>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} className="btn btn-primary">{editingTask ? 'حفظ التعديلات' : 'إضافة المهمة'}</button>
            <button onClick={() => { setShowForm(false); setEditingTask(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Task Detail Modal */}
      <Modal isOpen={!!showDetail} onClose={() => setShowDetail(null)} title="تفاصيل المهمة" size="lg">
        {showDetail && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-semibold">{showDetail.title}</h3>
                {showDetail.overrideDependencies && showDetail.status === 'completed' && (
                  <span className="badge badge-purple"><ShieldAlert size={11} /> أُكمل بتجاوز التبعيات</span>
                )}
              </div>
              <p className="text-sm text-[var(--color-text-secondary)] mt-1">{showDetail.description || 'لا يوجد وصف'}</p>
            </div>
            {showDetail.steps && showDetail.steps.length > 0 && (
              <div className="border border-[var(--color-border)] rounded-lg p-3">
                <h4 className="text-sm font-semibold mb-2">خطوات التنفيذ</h4>
                <div className="space-y-2">
                  {showDetail.steps.map((step, index) => (
                    <label key={index} className="flex items-start gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(showDetail.completedSteps || []).includes(index)}
                        onChange={() => toggleTaskStep(showDetail, index)}
                        className="mt-0.5"
                      />
                      <span className={(showDetail.completedSteps || []).includes(index) ? 'line-through text-[var(--color-text-muted)]' : ''}>{step}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {(showDetail.expectedEvidence || showDetail.expectedDeliverable) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-blue-900 mb-1">الدليل المطلوب عند الإغلاق</h4>
                <p className="text-sm text-blue-800">{showDetail.expectedEvidence || showDetail.expectedDeliverable}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-[var(--color-text-muted)]">الحالة:</span> <span className={`badge ${TASK_STATUS_COLORS[showDetail.status]}`}>{TASK_STATUS_LABELS[showDetail.status]}</span></div>
              <div><span className="text-[var(--color-text-muted)]">الأولوية:</span> <span className={`badge ${PRIORITY_COLORS[showDetail.priority]}`}>{PRIORITY_LABELS[showDetail.priority]}</span></div>
              <div><span className="text-[var(--color-text-muted)]">المرحلة:</span> {PHASE_LABELS[showDetail.phase] || '-'}</div>
              <div><span className="text-[var(--color-text-muted)]">المسؤول:</span> {showDetail.assignee || '-'}</div>
              <div><span className="text-[var(--color-text-muted)]">تاريخ البدء:</span> {formatDate(showDetail.startDate, state.settings) || '-'}</div>
              <div><span className="text-[var(--color-text-muted)]">تاريخ الاستحقاق:</span> {formatDate(showDetail.dueDate, state.settings) || '-'}</div>
            </div>

            {/* Dependencies Status */}
            {showDetail.dependencies && showDetail.dependencies.length > 0 && (
              <div className="border-t border-[var(--color-border)] pt-3">
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                  <Link2 size={14} /> التبعيات
                </h4>
                <div className="space-y-1">
                  {getDependencyNames(showDetail).map(dep => (
                    <div key={dep.id} className={`flex items-center justify-between p-2 rounded text-sm ${dep.status === 'completed' ? 'bg-green-50' : 'bg-orange-50'}`}>
                      <span>{dep.title}</span>
                      <span className={`badge ${dep.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                        {dep.status === 'completed' ? '✓ مكتمل' : '○ لم يكتمل'}
                      </span>
                    </div>
                  ))}
                </div>
                {showDetail.status !== 'completed' && getUnmetDependencies(showDetail, state.tasks).length > 0 && (
                  <div className="flex items-center gap-2 mt-2 p-2 bg-orange-100 rounded text-sm text-orange-800">
                    <Lock size={14} />
                    <span>لا يمكن إكمال هذه المهمة حتى تُستوفى التبعيات المعلقة</span>
                  </div>
                )}
              </div>
            )}

            {/* Override record */}
            {showDetail.overrideDependencies && (
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-sm">
                <p className="font-medium text-purple-800 flex items-center gap-1 mb-1">
                  <ShieldAlert size={14} /> سجل التجاوز
                </p>
                <p className="text-purple-700"><strong>التفسير:</strong> {showDetail.overrideExplanation || '-'}</p>
                <p className="text-purple-700"><strong>الدليل:</strong> {showDetail.overrideEvidence || '-'}</p>
                <p className="text-xs text-purple-500 mt-1">التاريخ: {formatDate(showDetail.overrideDate, state.settings) || '-'} — التبعيات الأصلية محفوظة أعلاه.</p>
              </div>
            )}

            {showDetail.completionCriteria && (
              <div><span className="text-[var(--color-text-muted)] text-sm">معايير الإكمال:</span> <span className="text-sm">{showDetail.completionCriteria}</span></div>
            )}
            {showDetail.completionDate && (
              <div className="bg-green-50 p-3 rounded-lg">
                <p className="text-sm font-medium text-green-800">✓ مكتملة في {formatDate(showDetail.completionDate, state.settings)}</p>
                {showDetail.completionNotes && <p className="text-sm text-green-700 mt-1">{showDetail.completionNotes}</p>}
                {showDetail.completionEvidence && <p className="text-sm text-green-700 mt-1">الدليل: {showDetail.completionEvidence}</p>}
              </div>
            )}
            {showDetail.notes && <div className="bg-gray-50 p-3 rounded-lg"><p className="text-sm">{showDetail.notes}</p></div>}

            <div className="flex gap-2 justify-end border-t border-[var(--color-border)] pt-3">
              <button onClick={() => { handleEdit(showDetail); setShowDetail(null); }} className="btn btn-secondary">
                <Edit2 size={14} /> تعديل
              </button>
              <button onClick={() => setShowDetail(null)} className="btn btn-primary">إغلاق</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Completion modal (notes + evidence required) */}
      <CompletionModal
        task={completionTask}
        isOpen={!!completionTask}
        onClose={() => setCompletionTask(null)}
        onConfirm={handleComplete}
      />

      {/* Override modal (explanation + evidence required) */}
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
