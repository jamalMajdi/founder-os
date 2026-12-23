import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { LEAD_STAGE_LABELS, LEAD_STAGE_COLORS } from '../data/store';
import { Plus, Edit2, Trash2, Search, AlertTriangle, Clock, Save } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';

const defaultOutreachTemplates = [
  { id: 'intro', title: 'رسالة التعريف الأولى', content: 'السلام عليكم،\n\nنحن [اسم الاستوديو]، فريق تطوير برمجيات متخصص في...\n\nلاحظنا أن...\n\nنود أن نتعرف أكثر على احتياجاتكم...' },
  { id: 'problem', title: 'رسالة مشكلة العمل', content: 'السلام عليكم،\n\nلاحظنا أن [الاسم] يواجه تحدياً في...\n\nنعتقد أنه يمكننا المساعدة من خلال...\n\nهل يمكننا ترتيب لقاء قصير؟' },
  { id: 'followup', title: 'رسالة المتابعة', content: 'السلام عليكم،\n\nأردت أن أتابع حول...\n\nهل لا يزال هناك اهتمام بـ...\n\nنحن متحمسون لفرصة...' },
  { id: 'meeting_request', title: 'طلب اجتماع', content: 'السلام عليكم،\n\nبناءً على محادثتنا...\n\nنقترح اجتماعاً لمناقشة...\n\nما هو الموعد المناسب لكم؟' },
  { id: 'proposal_delivery', title: 'إرسال العرض', content: 'السلام عليكم،\n\nمرفق عرضنا المفصل لـ...\n\nيتضمن العرض...\n\nنتطلع لسماع ملاحظاتكم...' },
  { id: 'thankyou', title: 'رسالة شكر', content: 'السلام عليكم،\n\nنشكركم على وقتكم...\n\nنتطلع للعمل معكم...' },
  { id: 'reengage', title: 'إعادة التواصل', content: 'السلام عليكم،\n\nمر وقت منذ تواصلنا الأخير...\n\nأردت أن أطمئن على...\n\nنقوم حالياً بـ...' },
];

const proposalChecklist = [
  'مشكلة العميل', 'الحل المقترح', 'نطاق المشروع',
  'الميزات', 'الاستثناءات', 'المخرجات',
  'الجدول الزمني', 'السعر', 'مراحل الدفع',
  'شروط الصيانة', 'فترة صلاحية العرض',
];

const firstClientCriteria = [
  'عميل حقيقي محدد (ليس مجرد رد)',
  'حاجة عمل حقيقية موثقة',
  'عرض أو اتفاق مقبول من العميل',
  'تأكيد بدء المشروع',
];

export default function CRM() {
  const { state, dispatch } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();

  const [activeTab, setActiveTab] = useState('pipeline');
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);

  const emptyLead = {
    businessName: '', industry: '', location: '', website: '', socialLinks: '',
    contactPerson: '', contactEmail: '', contactPhone: '',
    businessProblem: '', potentialSolution: '', estimatedValue: '',
    source: '', assignedTo: '', stage: 'new', priority: 'medium',
    interestedServices: '', lostReason: '',
    lastContactDate: '', nextFollowUp: '', notes: '',
  };
  const [leadForm, setLeadForm] = useState(emptyLead);
  const emptyMeeting = {
    title: '', date: '', attendees: '', leadId: '',
    clientNeeds: '', discussedSolutions: '', objections: '',
    nextSteps: '', followUpDate: '', notes: '',
  };
  const [meetingForm, setMeetingForm] = useState(emptyMeeting);

  const tabs = [
    { id: 'pipeline', label: 'خط الأنابيب' },
    { id: 'prospects', label: 'قائمة الـ 30 prospects' },
    { id: 'templates', label: 'قوالب التواصل' },
    { id: 'meetings', label: 'الاجتماعات' },
    { id: 'proposals', label: 'العروض' },
    { id: 'first_client', label: 'العميل الأول' },
  ];

  // [stageValue, ArabicLabel] — keys must match the stored lead.stage value ('new', …)
  const stages = Object.entries(LEAD_STAGE_LABELS);

  // Editable outreach templates (persisted)
  const outreachTemplates = state.outreachTemplates?.length > 0 ? state.outreachTemplates : defaultOutreachTemplates;
  const updateTemplate = (id, content) => {
    const next = outreachTemplates.map(t => (t.id === id ? { ...t, content } : t));
    dispatch({ type: 'SET_DATA', payload: { outreachTemplates: next } });
  };

  // Open a specific lead (global search)
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'lead') {
      const lead = state.leads.find(l => l.id === openId);
      if (lead) {
        setEditingLead(lead);
        setLeadForm({ ...emptyLead, ...lead });
        setShowLeadForm(true);
      }
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleSaveLead = () => {
    if (!leadForm.businessName.trim()) { toast.warning('اسم المنشأة إجباري'); return; }
    if (editingLead) {
      dispatch({ type: 'UPDATE_LEAD', payload: { ...editingLead, ...leadForm } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_LEAD', payload: leadForm });
      toast.success('تمت إضافة العميل المحتمل');
    }
    setShowLeadForm(false);
    setEditingLead(null);
    setLeadForm(emptyLead);
  };

  const handleDeleteLead = async () => {
    if (!editingLead) return;
    const ok = await confirm({ message: `حذف «${editingLead.businessName}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_LEAD', payload: editingLead.id });
    toast.success('تم الحذف');
    setShowLeadForm(false);
    setEditingLead(null);
  };

  const handleSaveMeeting = () => {
    if (!meetingForm.title.trim()) { toast.warning('عنوان الاجتماع إجباري'); return; }
    if (editingMeeting) {
      dispatch({ type: 'UPDATE_MEETING', payload: { ...editingMeeting, ...meetingForm } });
      toast.success('تم حفظ التعديلات');
    } else {
      dispatch({ type: 'ADD_MEETING', payload: meetingForm });
      toast.success('تم تسجيل الاجتماع');
    }
    setShowMeetingForm(false);
    setEditingMeeting(null);
    setMeetingForm(emptyMeeting);
  };

  const handleDeleteMeeting = async (meeting) => {
    const ok = await confirm({ message: `حذف اجتماع «${meeting.title}»؟`, confirmLabel: 'حذف', danger: true });
    if (!ok) return;
    dispatch({ type: 'DELETE_MEETING', payload: meeting.id });
    toast.success('تم الحذف');
  };

  const openEditMeeting = (meeting) => {
    setEditingMeeting(meeting);
    setMeetingForm({ ...emptyMeeting, ...meeting, attendees: Array.isArray(meeting.attendees) ? meeting.attendees.join(', ') : (meeting.attendees || '') });
    setShowMeetingForm(true);
  };

  // Filtering
  const today = new Date().toISOString().split('T')[0];
  const filteredLeads = state.leads.filter(l => {
    if (stageFilter !== 'all' && l.stage !== stageFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const hay = [l.businessName, l.contactPerson, l.industry, l.location, l.contactEmail].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Attention: overdue follow-ups
  const overdueFollowUps = state.leads.filter(l =>
    l.nextFollowUp && l.nextFollowUp <= today && l.stage !== 'won' && l.stage !== 'lost',
  );

  const wonClients = state.leads.filter(l => l.stage === 'won');
  const firstClientChecked = (state.checklists?.firstClient || []);

  const toggleFirstClient = (i, checked) => {
    const current = [...(state.checklists?.firstClient || [])];
    current[i] = checked;
    dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), firstClient: current } } });
  };

  const stageColor = (s) => LEAD_STAGE_COLORS[s] || '#94a3b8';

  return (
    <div className="fade-in">
      <PageHeader
        title="اكتساب العملاء (CRM)"
        subtitle="إدارة العملاء المحتملين والوصول للعميل الأول — الفوز يُسجَّل على نفس السجل بدون تكرار"
        actions={
          <button onClick={() => { setEditingLead(null); setLeadForm(emptyLead); setShowLeadForm(true); }} className="btn btn-primary">
            <Plus size={16} /> عميل محتمل
          </button>
        }
      />

      {/* Overdue follow-ups alert */}
      {overdueFollowUps.length > 0 && (
        <div className="alert alert-warning mb-4 flex items-start gap-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <strong>{overdueFollowUps.length} متابعة متأخرة:</strong>{' '}
            {overdueFollowUps.slice(0, 3).map(l => `${l.businessName} (${l.nextFollowUp})`).join('، ')}
            {overdueFollowUps.length > 3 && ' …'}
          </div>
        </div>
      )}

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
            {tab.id === 'first_client' && firstClientChecked.filter(Boolean).length > 0 && (
              <span className="badge badge-primary mr-1 text-[10px]">{firstClientChecked.filter(Boolean).length}/4</span>
            )}
          </button>
        ))}
      </div>

      {/* Pipeline (Kanban) */}
      {activeTab === 'pipeline' && (
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-4 justify-between">
            <p className="text-sm">{state.leads.length} عميل محتمل — {overdueFollowUps.length} بحاجة لمتابعة</p>
            <div className="flex flex-wrap gap-2 min-w-0">
              <div className="relative flex-1 min-w-[180px]">
                <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="بحث بالاسم أو جهة الاتصال…"
                  className="pr-8 w-full min-w-[180px]"
                  aria-label="بحث في العملاء"
                />
              </div>
              <select value={stageFilter} onChange={e => setStageFilter(e.target.value)} className="w-auto" aria-label="فلتر المرحلة">
                <option value="all">كل المراحل</option>
                {stages.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto pb-4">
            <div className="flex gap-3" style={{ minWidth: 'max-content' }}>
              {stages.map(([stageKey, stageLabel]) => {
                const stageLeads = filteredLeads.filter(l => l.stage === stageKey);
                return (
                  <div key={stageKey} className="kanban-column">
                    <div className="flex items-center gap-2 mb-3 px-1">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ background: stageColor(stageKey) }} />
                      <span className="text-sm font-semibold">{stageLabel}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">({stageLeads.length})</span>
                    </div>
                    <div className="space-y-2">
                      {stageLeads.map(lead => {
                        const followUpOverdue = lead.nextFollowUp && lead.nextFollowUp <= today && lead.stage !== 'won' && lead.stage !== 'lost';
                        return (
                          <button
                            key={lead.id}
                            className={`card p-3 cursor-pointer hover:shadow-md transition-shadow w-full text-right ${followUpOverdue ? 'border-amber-400 bg-amber-50' : ''}`}
                            onClick={() => { setEditingLead(lead); setLeadForm({ ...emptyLead, ...lead }); setShowLeadForm(true); }}
                          >
                            <p className="font-medium text-sm">{lead.businessName || '(بدون اسم)'}</p>
                            {lead.contactPerson && <p className="text-xs text-[var(--color-text-muted)]">{lead.contactPerson}</p>}
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {lead.priority && lead.priority !== 'medium' && (
                                <span className={`badge text-[10px] ${lead.priority === 'high' || lead.priority === 'critical' ? 'badge-danger' : 'badge-neutral'}`}>
                                  {lead.priority === 'high' ? 'أولوية عالية' : lead.priority === 'critical' ? 'حرج' : 'منخفضة'}
                                </span>
                              )}
                              {followUpOverdue && (
                                <span className="badge badge-warning text-[10px]"><Clock size={9} /> متابعة {lead.nextFollowUp}</span>
                              )}
                            </div>
                            {lead.estimatedValue && <p className="text-xs text-green-600 mt-1">💰 {lead.estimatedValue}</p>}
                          </button>
                        );
                      })}
                      {stageLeads.length === 0 && (
                        <div className="text-center text-xs text-[var(--color-text-muted)] py-4 border border-dashed border-[var(--color-border)] rounded-lg">
                          لا يوجد
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Prospects Target */}
      {activeTab === 'prospects' && (
        <div className="card">
          <h2 className="section-card-title">هدف الـ 30 Prospect</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            البحث عن 30 عميل محتمل والتواصل مع 5 أسبوعياً كهدف في مرحلة الدخول للسوق.
          </p>
          <div className="flex items-center gap-4 mb-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary-600 tabular-nums">{state.leads.length}</p>
              <p className="text-xs text-[var(--color-text-muted)]">من 30</p>
            </div>
            <div className="flex-1">
              <div className="progress-bar" style={{ height: 12 }}>
                <div className="progress-bar-fill bg-primary-500" style={{ width: `${Math.min((state.leads.length / 30) * 100, 100)}%` }} />
              </div>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-3 text-sm">
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="font-medium">عملاء جدد</p>
              <p className="text-2xl font-bold text-blue-600">{state.leads.filter(l => l.stage === 'new').length}</p>
            </div>
            <div className="p-3 bg-green-50 rounded-lg">
              <p className="font-medium">تم التواصل</p>
              <p className="text-2xl font-bold text-green-600">{state.leads.filter(l => ['contacted', 'responded', 'meeting_scheduled'].includes(l.stage)).length}</p>
            </div>
            <div className="p-3 bg-purple-50 rounded-lg">
              <p className="font-medium">تم الفوز</p>
              <p className="text-2xl font-bold text-purple-600">{wonClients.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Templates (editable) */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <p className="muted-block">قوالب قابلة للتعديل — تُحفظ تلقائياً. خصّصها حسب كل موقف وقطاع.</p>
          {outreachTemplates.map(tpl => (
            <div key={tpl.id} className="card">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-sm">{tpl.title}</h3>
                <span className="text-[10px] text-[var(--color-text-muted)] flex items-center gap-1"><Save size={10} /> حفظ تلقائي</span>
              </div>
              <textarea
                rows={5}
                value={tpl.content}
                onChange={e => updateTemplate(tpl.id, e.target.value)}
                className="text-sm"
                aria-label={tpl.title}
              />
            </div>
          ))}
        </div>
      )}

      {/* Meetings */}
      {activeTab === 'meetings' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={() => { setEditingMeeting(null); setMeetingForm(emptyMeeting); setShowMeetingForm(true); }} className="btn btn-primary">
              <Plus size={16} /> تسجيل اجتماع
            </button>
          </div>
          {state.meetings.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="لا توجد اجتماعات مسجلة"
              description="سجّل اجتماعات الاكتشاف مع احتياجات العميل واعتراضاته وخطواته التالية — ستجدها هنا عند كل لقاء."
              action={{ label: 'تسجيل اجتماع', onClick: () => setShowMeetingForm(true), icon: Plus }}
            />
          ) : (
            <div className="space-y-3">
              {state.meetings.map(m => (
                <div key={m.id} className="card">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold">{m.title}</h3>
                        <span className="text-sm text-[var(--color-text-muted)]">{m.date}</span>
                        {m.followUpDate && (
                          <span className={`badge ${m.followUpDate <= today ? 'badge-warning' : 'badge-neutral'}`}>
                            متابعة: {m.followUpDate}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => openEditMeeting(m)} className="btn btn-icon btn-secondary" aria-label="تعديل"><Edit2 size={14} /></button>
                      <button onClick={() => handleDeleteMeeting(m)} className="btn btn-icon btn-secondary text-red-600" aria-label="حذف"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="mt-2 space-y-1 text-sm text-[var(--color-text-secondary)]">
                    {m.attendees && <p><strong>الحاضرون:</strong> {Array.isArray(m.attendees) ? m.attendees.join('، ') : m.attendees}</p>}
                    {m.clientNeeds && <p><strong>الاحتياجات:</strong> {m.clientNeeds}</p>}
                    {m.discussedSolutions && <p><strong>الحلول:</strong> {m.discussedSolutions}</p>}
                    {m.objections && <p><strong>الاعتراضات:</strong> {m.objections}</p>}
                    {m.nextSteps && <p><strong>الخطوات التالية:</strong> {m.nextSteps}</p>}
                    {m.notes && <p className="text-xs text-[var(--color-text-muted)]">{m.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Proposals */}
      {activeTab === 'proposals' && (
        <div className="card">
          <div className="flex items-center justify-between mb-1">
            <h2 className="section-card-title mb-0">قائمة تحقق العرض الفني والمالي</h2>
            <span className="badge badge-primary">{(state.checklists?.proposal || []).filter(Boolean).length}/{proposalChecklist.length}</span>
          </div>
          <div className="space-y-2">
            {proposalChecklist.map((item, i) => {
              const checked = (state.checklists?.proposal || [])[i] || false;
              return (
                <label key={i} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${checked ? 'bg-green-50' : 'hover:bg-[var(--color-surface-hover)]'}`}>
                  <input type="checkbox" className="w-4 h-4" checked={checked} onChange={e => {
                    const current = [...(state.checklists?.proposal || [])];
                    current[i] = e.target.checked;
                    dispatch({ type: 'SET_DATA', payload: { checklists: { ...(state.checklists || {}), proposal: current } } });
                  }} />
                  <span className={`text-sm ${checked ? 'line-through text-green-800' : ''}`}>{item}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">لا تحدد أسعاراً ثابتة. السعر يحدد حسب كل مشروع بعد فهم المتطلبات — راجع نمط التسعير في كتالوج الخدمات.</p>
          </div>
        </div>
      )}

      {/* First Client Milestone */}
      {activeTab === 'first_client' && (
        <div className="card">
          <div className="text-center py-6">
            <h2 className="text-xl font-bold text-primary-700 mb-2">🎯 إنجاز العميل الأول الحقيقي</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-6">هذا الإنجاز يتطلب تحقق شروط حقيقية:</p>
            <div className="space-y-3 text-right max-w-md mx-auto">
              {firstClientCriteria.map((criterion, i) => (
                <label key={i} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer ${firstClientChecked[i] ? 'bg-green-50 border-green-300' : 'hover:bg-gray-50'}`}>
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={!!firstClientChecked[i]}
                    onChange={e => toggleFirstClient(i, e.target.checked)}
                  />
                  <span className={`text-sm ${firstClientChecked[i] ? 'text-green-800 font-medium' : ''}`}>{criterion}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-4">
              الحفظ تلقائي — لكن تسجيل «أول عميل» كإنجاز في صفحة الإنجازات يتطلب دليلاً يدوياً دائماً.
            </p>
            {wonClients.length > 0 && (
              <div className="mt-6 p-4 bg-green-50 rounded-lg">
                <p className="text-green-800 font-medium">🎉 تم الحصول على {wonClients.length} عميل!</p>
                {wonClients.map(c => <p key={c.id} className="text-sm text-green-700">{c.businessName}</p>)}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lead Form Modal */}
      <Modal isOpen={showLeadForm} onClose={() => { setShowLeadForm(false); setEditingLead(null); }} title={editingLead ? 'تعديل العميل المحتمل' : 'عميل محتمل جديد'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="l-name">اسم المنشأة *</label>
              <input id="l-name" type="text" value={leadForm.businessName} onChange={e => setLeadForm({ ...leadForm, businessName: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-industry">القطاع</label>
              <input id="l-industry" type="text" value={leadForm.industry} onChange={e => setLeadForm({ ...leadForm, industry: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-location">الموقع</label>
              <input id="l-location" type="text" value={leadForm.location} onChange={e => setLeadForm({ ...leadForm, location: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-website">الموقع الإلكتروني</label>
              <input id="l-website" type="url" value={leadForm.website} onChange={e => setLeadForm({ ...leadForm, website: e.target.value })} placeholder="https://…" />
            </div>
            <div>
              <label className="form-label" htmlFor="l-contact">جهة الاتصال</label>
              <input id="l-contact" type="text" value={leadForm.contactPerson} onChange={e => setLeadForm({ ...leadForm, contactPerson: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-email">البريد الإلكتروني</label>
              <input id="l-email" type="email" value={leadForm.contactEmail} onChange={e => setLeadForm({ ...leadForm, contactEmail: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-phone">الهاتف</label>
              <input id="l-phone" type="tel" value={leadForm.contactPhone} onChange={e => setLeadForm({ ...leadForm, contactPhone: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-source">مصدر الاكتشاف</label>
              <input id="l-source" type="text" value={leadForm.source} onChange={e => setLeadForm({ ...leadForm, source: e.target.value })} placeholder="مثال: توصية، LinkedIn، بحث…" />
            </div>
            <div>
              <label className="form-label" htmlFor="l-stage">المرحلة</label>
              <select id="l-stage" value={leadForm.stage} onChange={e => setLeadForm({ ...leadForm, stage: e.target.value })}>
                {stages.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="l-priority">الأولوية</label>
              <select id="l-priority" value={leadForm.priority || 'medium'} onChange={e => setLeadForm({ ...leadForm, priority: e.target.value })}>
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عالية</option>
                <option value="critical">حرجة</option>
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="l-value">القيمة المقدرة</label>
              <input id="l-value" type="text" value={leadForm.estimatedValue} onChange={e => setLeadForm({ ...leadForm, estimatedValue: e.target.value })} placeholder="مثال: 1500$" />
            </div>
            <div>
              <label className="form-label" htmlFor="l-services">الخدمات المهتم بها</label>
              <input id="l-services" type="text" value={leadForm.interestedServices || ''} onChange={e => setLeadForm({ ...leadForm, interestedServices: e.target.value })} placeholder="مثال: متجر إلكتروني + CRM" />
            </div>
            <div>
              <label className="form-label" htmlFor="l-source2">المسؤول الداخلي</label>
              <input id="l-source2" type="text" value={leadForm.assignedTo} onChange={e => setLeadForm({ ...leadForm, assignedTo: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="l-problem">مشكلة العمل</label>
              <textarea id="l-problem" rows={2} value={leadForm.businessProblem} onChange={e => setLeadForm({ ...leadForm, businessProblem: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="l-solution">الحل المقترح</label>
              <textarea id="l-solution" rows={2} value={leadForm.potentialSolution} onChange={e => setLeadForm({ ...leadForm, potentialSolution: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-lastcontact">آخر تواصل</label>
              <input id="l-lastcontact" type="date" value={leadForm.lastContactDate} onChange={e => setLeadForm({ ...leadForm, lastContactDate: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="l-followup">موعد المتابعة</label>
              <input id="l-followup" type="date" value={leadForm.nextFollowUp} onChange={e => setLeadForm({ ...leadForm, nextFollowUp: e.target.value })} />
              {leadForm.nextFollowUp && leadForm.nextFollowUp <= today && leadForm.stage !== 'won' && leadForm.stage !== 'lost' && (
                <p className="form-hint text-amber-600">⚠ هذا الموعد منتهٍ أو اليوم — يتطلب متابعة.</p>
              )}
            </div>
            {leadForm.stage === 'lost' && (
              <div className="md:col-span-2">
                <label className="form-label" htmlFor="l-lost">سبب الخسارة</label>
                <textarea id="l-lost" rows={2} value={leadForm.lostReason || ''} onChange={e => setLeadForm({ ...leadForm, lostReason: e.target.value })} placeholder="لماذا لم يكتمل؟ (للاستفادة لاحقاً)" />
              </div>
            )}
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="l-notes">ملاحظات</label>
              <textarea id="l-notes" rows={2} value={leadForm.notes} onChange={e => setLeadForm({ ...leadForm, notes: e.target.value })} />
            </div>
          </div>

          {/* Stage history */}
          {editingLead && (editingLead.history || []).length > 0 && (
            <div className="form-section">
              <p className="form-section-title">سجل تغييرات المرحلة ({editingLead.history.length})</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {editingLead.history.map(h => (
                  <div key={h.id} className="text-xs flex items-center gap-2 p-1.5 bg-[var(--color-surface-secondary)] rounded">
                    <span className="text-[var(--color-text-muted)]">{new Date(h.date).toLocaleDateString('ar')}</span>
                    <span className="badge badge-neutral text-[10px]">{LEAD_STAGE_LABELS[h.from] || h.from}</span>
                    <span>←</span>
                    <span className="badge badge-primary text-[10px]">{LEAD_STAGE_LABELS[h.to] || h.to}</span>
                    {h.note && <span className="truncate text-[var(--color-text-muted)]">{h.note}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button onClick={handleSaveLead} className="btn btn-primary">حفظ</button>
            {editingLead && <button onClick={handleDeleteLead} className="btn btn-danger">حذف</button>}
            <button onClick={() => { setShowLeadForm(false); setEditingLead(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>

      {/* Meeting Form Modal */}
      <Modal isOpen={showMeetingForm} onClose={() => { setShowMeetingForm(false); setEditingMeeting(null); }} title={editingMeeting ? 'تعديل اجتماع' : 'تسجيل اجتماع'} size="lg">
        <div className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="form-label" htmlFor="mt-title">عنوان الاجتماع *</label>
              <input id="mt-title" type="text" value={meetingForm.title} onChange={e => setMeetingForm({ ...meetingForm, title: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="mt-date">التاريخ</label>
              <input id="mt-date" type="date" value={meetingForm.date} onChange={e => setMeetingForm({ ...meetingForm, date: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-attendees">الحاضرون</label>
              <input id="mt-attendees" type="text" value={meetingForm.attendees} onChange={e => setMeetingForm({ ...meetingForm, attendees: e.target.value })} placeholder="أسماء مفصولة بفواصل" />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-needs">احتياجات العميل</label>
              <textarea id="mt-needs" rows={2} value={meetingForm.clientNeeds} onChange={e => setMeetingForm({ ...meetingForm, clientNeeds: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-solutions">الحلول المقترحة</label>
              <textarea id="mt-solutions" rows={2} value={meetingForm.discussedSolutions} onChange={e => setMeetingForm({ ...meetingForm, discussedSolutions: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-objections">الاعتراضات</label>
              <textarea id="mt-objections" rows={2} value={meetingForm.objections} onChange={e => setMeetingForm({ ...meetingForm, objections: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-next">الخطوات التالية</label>
              <textarea id="mt-next" rows={2} value={meetingForm.nextSteps} onChange={e => setMeetingForm({ ...meetingForm, nextSteps: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="mt-followup">موعد المتابعة</label>
              <input id="mt-followup" type="date" value={meetingForm.followUpDate} onChange={e => setMeetingForm({ ...meetingForm, followUpDate: e.target.value })} />
            </div>
            <div className="md:col-span-2">
              <label className="form-label" htmlFor="mt-notes">ملاحظات</label>
              <textarea id="mt-notes" rows={2} value={meetingForm.notes} onChange={e => setMeetingForm({ ...meetingForm, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSaveMeeting} className="btn btn-primary">حفظ</button>
            <button onClick={() => { setShowMeetingForm(false); setEditingMeeting(null); }} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
