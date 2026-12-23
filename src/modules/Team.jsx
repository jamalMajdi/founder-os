import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { Plus, Edit2, Trash2, User, Mail, Phone, Globe, Link2 } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const defaultPositions = [
  { id: 'founder', label: 'المؤسس وقائد الفريق' },
  { id: 'tech_lead', label: 'القائد التقني' },
  { id: 'frontend', label: 'مطور واجهات أمامية' },
  { id: 'backend', label: 'مطور خلفية' },
  { id: 'designer', label: 'مصمم UI/UX' },
  { id: 'fullstack_ai', label: 'مطور Full Stack & AI' },
];

export default function Team() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('members');
  const [showForm, setShowForm] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const emptyMember = {
    fullName: '', email: '', phone: '', position: '', skills: '',
    experienceLevel: '', portfolioUrl: '', githubUrl: '', linkedinUrl: '',
    availability: '', responsibilities: '', workload: '', joiningDate: '',
    status: 'active', notes: '', ownership: '', contributions: '',
  };
  const [formData, setFormData] = useState(emptyMember);

  const tabs = [
    { id: 'members', label: 'أعضاء الفريق' },
    { id: 'recruitment', label: 'عملية التوظيف' },
    { id: 'agreement', label: 'اتفاقية العضوية' },
  ];

  const recruitmentTasks = [
    'تحديد أعضاء محتملين', 'إجراء لقاءات تعريفية', 'تقييم المهارات التقنية',
    'التواصل', 'تقييم الالتزام', 'تعيين مهام تجريبية',
    'فترة تجريبية 30 يوم', 'مراجعة الأداء', 'قبول أو رفض العضوية',
  ];

  const agreementChecklist = [
    'حقوق ومسؤوليات الأعضاء', 'السرية', 'الملكية الفكرية',
    'ملكية الكود', 'حماية بيانات العملاء', 'مبادئ توزيع الإيرادات',
    'الانسحاب والمغادرة', 'حل النزاعات', 'إجراءات اتخاذ القرارات',
  ];

  const handleSave = () => {
    if (!formData.fullName.trim()) { toast.warning('الاسم الكامل إجباري'); return; }
    if (editingMember) {
      dispatch({ type: 'UPDATE_MEMBER', payload: { ...editingMember, ...formData } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_MEMBER', payload: formData });
      toast.success('تمت إضافة العضو');
    }
    setShowForm(false);
    setEditingMember(null);
    setFormData(emptyMember);
  };

  const handleDelete = async (member) => {
    const ok = await confirm({ message: `حذف العضو «${member.fullName}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_MEMBER', payload: member.id });
    toast.success('تم حذف العضو');
  };

  const agreementChecked = (state.checklists?.agreement || []).filter(Boolean).length;


  // Open a member when navigated from global search
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'member') {
      const member = state.teamMembers.find(m => m.id === openId);
      if (member) {
        // oxlint-disable-next-line react/set-state-in-effect -- open record once on search navigation
        setEditingMember(member);
        setFormData({ ...emptyMember, ...member });
        setShowForm(true);
        setActiveTab('members');
      }
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  return (
    <div className="fade-in">
      <PageHeader
        title="الفريق والتنظيم"
        subtitle={`${state.teamMembers.length} / 6 أعضاء — الأدوار والملكية تُوثَّق يدوياً`}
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

      {activeTab === 'members' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-3">
              <p className="text-sm text-[var(--color-text-secondary)]">{state.teamMembers.length} / 6 أعضاء</p>
              <div className="w-32 progress-bar hidden sm:block">
                <div className="progress-bar-fill bg-primary-500" style={{ width: `${Math.min((state.teamMembers.length / 6) * 100, 100)}%` }} />
              </div>
            </div>
            <button onClick={() => { setEditingMember(null); setFormData(emptyMember); setShowForm(true); }} className="btn btn-primary">
              <Plus size={16} /> إضافة عضو
            </button>
          </div>

          {state.teamMembers.length === 0 ? (
            <EmptyState
              icon={User}
              title="لم يتم إضافة أعضاء بعد"
              description="سجّل بيانات الأعضاء الفعليين عند انضمامهم — الأدوار المقترحة قابلة للتعديل حسب مهاراتهم. لا تُضاف بيانات وهمية."
              action={{ label: 'إضافة أول عضو', onClick: () => setShowForm(true), icon: Plus }}
            />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {state.teamMembers.map(member => (
                <div key={member.id} className="card">
                  <div className="flex justify-between items-start mb-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{member.fullName}</h3>
                      <p className="text-sm text-primary-600">
                        {defaultPositions.find(p => p.id === member.position)?.label || member.position || '-'}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setEditingMember(member); setFormData({ ...emptyMember, ...member }); setShowForm(true); }} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                      <button onClick={() => handleDelete(member)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="space-y-1 text-sm text-[var(--color-text-secondary)]">
                    {member.email && <div className="flex items-center gap-2"><Mail size={14} className="shrink-0" /> <span className="truncate">{member.email}</span></div>}
                    {member.phone && <div className="flex items-center gap-2"><Phone size={14} className="shrink-0" /> {member.phone}</div>}
                    {member.githubUrl && <div className="flex items-center gap-2"><Globe size={14} className="shrink-0" /> <a href={member.githubUrl} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline truncate">{member.githubUrl}</a></div>}
                    {member.linkedinUrl && <div className="flex items-center gap-2"><Link2 size={14} className="shrink-0" /> <a href={member.linkedinUrl} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline truncate">{member.linkedinUrl}</a></div>}
                    {member.skills && <div><strong className="text-xs">المهارات:</strong> {member.skills}</div>}
                    {member.responsibilities && <div><strong className="text-xs">المسؤوليات:</strong> {member.responsibilities}</div>}
                    {member.contributions && <div><strong className="text-xs">المساهمات:</strong> {member.contributions}</div>}
                    {member.ownership && (
                      <div className="p-2 bg-purple-50 rounded text-xs text-purple-800 border border-purple-100">
                        ⚖️ الملكية/التعويض (حسب الاتفاق الموثّق): {member.ownership}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1 flex-wrap">
                      <span className={`badge ${member.status === 'active' ? 'badge-success' : member.status === 'trial' ? 'badge-warning' : 'badge-neutral'}`}>
                        {member.status === 'active' ? 'نشط' : member.status === 'trial' ? 'تجريبي' : member.status === 'inactive' ? 'غير نشط' : member.status}
                      </span>
                      {member.availability && <span className="badge badge-neutral">
                        {member.availability === 'full_time' ? 'دوام كامل' : member.availability === 'part_time' ? 'دوام جزئي' : 'مرن'}
                      </span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'recruitment' && (
        <div className="card">
          <h2 className="section-card-title">خطوات عملية التوظيف</h2>
          <div className="space-y-2">
            {recruitmentTasks.map((task, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded hover:bg-[var(--color-surface-hover)] text-sm">
                <span className="text-[var(--color-text-muted)] w-6">{i + 1}.</span>
                <span>{task}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'agreement' && (
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center justify-between mb-1">
              <h2 className="section-card-title mb-0">اتفاقية العضوية — قائمة التحقق</h2>
              <span className="badge badge-primary">{agreementChecked}/{agreementChecklist.length}</span>
            </div>
            <p className="text-sm text-[var(--color-text-muted)] mb-4">
              هذه نقاط يجب تناولها في الاتفاقية. لا تعتبر قوالب قانونية نهائية — يجب مراجعتها من مستشار قانوني.
            </p>
            <div className="space-y-2">
              {agreementChecklist.map((item, i) => {
                const checked = (state.checklists?.agreement || [])[i] || false;
                return (
                  <label key={i} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                    <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                      const current = [...(state.checklists?.agreement || [])];
                      current[i] = e.target.checked;
                      dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), agreement: current } } });
                    }} />
                    <span className={`text-sm ${checked ? 'line-through text-green-800' : ''}`}>{item}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="card bg-amber-50 border-amber-200">
            <p className="text-sm text-amber-800">
              <strong>ملاحظة:</strong> لا يتم توزيع الملكية أو الإيرادات بنسب متساوية تلقائياً. يجب تحديد الاتفاقية بوضوح بين الأعضاء.
              التمييز بين: العضوية، تعويض المشاريع، وحصة الملكية — تُوثَّق في حقل «الملكية» لكل عضو.
            </p>
          </div>
        </div>
      )}

      {/* Member Form Modal */}
      <Modal isOpen={showForm} onClose={() => { setShowForm(false); setEditingMember(null); }} title={editingMember ? 'تعديل العضو' : 'إضافة عضو جديد'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="m-name">الاسم الكامل *</label>
              <input id="m-name" type="text" value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="m-email">البريد الإلكتروني</label>
              <input id="m-email" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="m-phone">الهاتف</label>
              <input id="m-phone" type="tel" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="m-position">المنصب</label>
              <select id="m-position" value={formData.position} onChange={e => setFormData({ ...formData, position: e.target.value })}>
                <option value="">اختر المنصب</option>
                {defaultPositions.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="m-skills">المهارات</label>
              <input id="m-skills" type="text" value={formData.skills} onChange={e => setFormData({ ...formData, skills: e.target.value })} placeholder="React, Node.js, ..." />
            </div>
            <div>
              <label className="form-label" htmlFor="m-exp">مستوى الخبرة</label>
              <select id="m-exp" value={formData.experienceLevel} onChange={e => setFormData({ ...formData, experienceLevel: e.target.value })}>
                <option value="">اختر</option>
                <option value="junior">مبتدئ</option>
                <option value="mid">متوسط</option>
                <option value="senior">متقدم</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="m-github">GitHub</label>
              <input id="m-github" type="url" value={formData.githubUrl} onChange={e => setFormData({ ...formData, githubUrl: e.target.value })} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="form-label" htmlFor="m-linkedin">LinkedIn</label>
              <input id="m-linkedin" type="url" value={formData.linkedinUrl} onChange={e => setFormData({ ...formData, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/..." />
            </div>
            <div>
              <label className="form-label" htmlFor="m-portfolio">المحفظة</label>
              <input id="m-portfolio" type="url" value={formData.portfolioUrl} onChange={e => setFormData({ ...formData, portfolioUrl: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="m-avail">التوفر</label>
              <select id="m-avail" value={formData.availability} onChange={e => setFormData({ ...formData, availability: e.target.value })}>
                <option value="">اختر</option>
                <option value="full_time">دوام كامل</option>
                <option value="part_time">دوام جزئي</option>
                <option value="flexible">مرن</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="m-status">حالة العضوية</label>
              <select id="m-status" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                <option value="active">نشط</option>
                <option value="trial">تجريبي</option>
                <option value="inactive">غير نشط</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="m-join">تاريخ الانضمام</label>
              <input id="m-join" type="date" value={formData.joiningDate} onChange={e => setFormData({ ...formData, joiningDate: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="m-workload">حجم العمل المتوقع</label>
              <input id="m-workload" type="text" value={formData.workload} onChange={e => setFormData({ ...formData, workload: e.target.value })} placeholder="مثال: 20 ساعة/أسبوع" />
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="m-resp">المسؤوليات</label>
            <textarea id="m-resp" rows={2} value={formData.responsibilities} onChange={e => setFormData({ ...formData, responsibilities: e.target.value })} />
          </div>
          <div className="form-section">
            <p className="form-section-title">الملكية والمساهمات (اختياري — تُوثَّق بالاتفاق)</p>
            <div className="space-y-3">
              <div>
                <label className="form-label" htmlFor="m-ownership">حصة الملكية / التعويض</label>
                <input id="m-ownership" type="text" value={formData.ownership} onChange={e => setFormData({ ...formData, ownership: e.target.value })} placeholder="مثال: 15% بعد الاتفاق — أو: غير محدد بعد" />
                <p className="form-hint">لا تُفترض أي نسب — اكتب ما اتفق عليه فعلاً أو اتركه فارغاً.</p>
              </div>
              <div>
                <label className="form-label" htmlFor="m-contrib">المساهمات الموثقة</label>
                <textarea id="m-contrib" rows={2} value={formData.contributions} onChange={e => setFormData({ ...formData, contributions: e.target.value })} placeholder="ما الذي يساهم به هذا العضو فعلياً؟" />
              </div>
            </div>
          </div>
          <div>
            <label className="form-label" htmlFor="m-notes">ملاحظات</label>
            <textarea id="m-notes" rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} className="btn btn-primary">{editingMember ? 'حفظ التعديلات' : 'إضافة العضو'}</button>
            <button onClick={() => { setShowForm(false); setEditingMember(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
