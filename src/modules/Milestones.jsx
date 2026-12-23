import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { Check, Trophy, Star } from 'lucide-react';
import Modal from '../components/Modal';
import PageHeader from '../components/PageHeader';
import { useToast } from '../components/ToastProvider';

const defaultMilestones = [
  { id: 'ms1', title: 'تأسيس فريق التأسيس', description: 'تجميع الفريق الأساسي وتحديد المسؤوليات', completionRequirements: '6 أعضاء مع تحديد الأدوار', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms2', title: 'اعتماد اسم العلامة التجارية', description: 'اختيار اسم رسمي للاستوديو', completionRequirements: 'اسم مختار مع فحص الدومين والسوشيال', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms3', title: 'اكتمال الهوية البصرية', description: 'شعار وألوان وخطوط ودليل هوية', completionRequirements: 'دليل هوية بصرية كامل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms4', title: 'إعداد الاتفاقيات الداخلية', description: 'اتفاقية العضوية والشروط', completionRequirements: 'وثيقة معتمدة من جميع الأعضاء', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms5', title: 'إقامة الحضور الرقمي', description: 'حسابات سوشيال وموقع إلكتروني', completionRequirements: 'جميع المنصات نشطة', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms6', title: 'إكمال أول مشروع للمحفظة', description: 'تطبيق عملي كامل يعرض قدرات الفريق', completionRequirements: 'مشروع منشور مع فيديو توضيحي', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms7', title: 'إطلاق موقع الاستوديو', description: 'موقع رسمي للستوديو', completionRequirements: 'موقع يعمل على الدومين الرسمي', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms8', title: 'أول تواصل مع عميل محتمل', description: 'التواصل مع أول prospect', completionRequirements: 'رسالة أو اتصال مسجل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms9', title: 'أول اجتماع اكتشاف', description: 'لقاء مع عميل محتمل حقيقي', completionRequirements: 'محضر اجتماع مسجل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms10', title: 'أول عرض فني ومالي', description: 'إرسال أول proposal', completionRequirements: 'عرض مرسل للعميل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms11', title: '🎯 أول عميل حقيقي', description: 'الحصول على أول عميل يدفع', completionRequirements: 'عميل حقيقي + عرض مقبول + بدء المشروع', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms12', title: 'تسليم أول مشروع عميل', description: 'إنجاز وتسليم أول مشروع', completionRequirements: 'تسليم رسمي + قبول العميل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms13', title: 'أول شهادة عميل', description: 'تلقي testimonial من عميل', completionRequirements: 'شهادة مكتوبة أو مسجلة', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms14', title: 'نشر أول دراسة حالة', description: 'دراسة حالة موثقة لمشروع', completionRequirements: 'دراسة حالة منشورة', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms15', title: 'نشر أول فيديو تعليمي', description: 'أول محتوى فيديو منشور', completionRequirements: 'فيديو منشور مع رابط عام', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms16', title: 'أول عميل متكرر', description: 'عميل يعود لطلب خدمة ثانية', completionRequirements: 'عقد ثانٍ مع نفس العميل', status: 'pending', completionDate: '', evidence: '' },
  { id: 'ms17', title: 'أول إيرادات متكررة', description: 'دخل شهري ثابت', completionRequirements: 'عقد صيانة أو اشتراك شهري', status: 'pending', completionDate: '', evidence: '' },
];

export default function Milestones() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [highlightId, setHighlightId] = useState(null);
  const [showCompleteModal, setShowCompleteModal] = useState(null);

  // Scroll to + flash a milestone when navigated from global search
  useEffect(() => {
    const openId = location.state?.openId;
    if (openId && location.state?.searchType === 'milestone') {
      // oxlint-disable-next-line react/set-state-in-effect -- highlight once on search navigation
      setHighlightId(openId);
      const el = document.getElementById(`ms-${openId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const timer = setTimeout(() => setHighlightId(null), 3000);
      navigate(location.pathname, { replace: true, state: null });
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  const [evidence, setEvidence] = useState('');
  const [evidenceError, setEvidenceError] = useState('');
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().split('T')[0]);

  // Initialize milestones if empty
  useEffect(() => {
    if (state.milestones.length === 0) {
      defaultMilestones.forEach(ms => {
        dispatch({ type: 'ADD_MILESTONE', payload: ms });
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const milestones = state.milestones.length > 0 ? state.milestones : defaultMilestones;
  const completedCount = milestones.filter(m => m.status === 'completed').length;
  const progress = milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  const handleComplete = () => {
    if (!showCompleteModal) return;
    if (!evidence.trim()) {
      setEvidenceError('يجب إدخال دليل حقيقي على الإنجاز (رابط أو وصف).');
      toast.error('الدليل إجباري لتسجيل الإنجاز');
      return;
    }
    dispatch({
      type: 'UPDATE_MILESTONE',
      payload: {
        ...showCompleteModal,
        status: 'completed',
        completionDate,
        evidence,
      },
    });
    toast.success('تم تسجيل الإنجاز بالدليل');
    setShowCompleteModal(null);
    setEvidence('');
    setEvidenceError('');
  };

  const handleReset = (milestone) => {
    dispatch({
      type: 'UPDATE_MILESTONE',
      payload: { ...milestone, status: 'pending', completionDate: '', evidence: '' },
    });
    toast.info('تمت إعادة فتح الإنجاز');
  };

  return (
    <div className="fade-in">
      <PageHeader
        title="الإنجازات الرئيسية"
        subtitle="تتبع أهم محطات رحلة التأسيس — كل إنجاز يتطلب دليلاً حقيقياً"
      />

      {/* Progress */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy size={20} className="text-yellow-500" />
            <h3 className="font-semibold">التقدم في الإنجازات</h3>
          </div>
          <span className="text-2xl font-bold text-primary-600">{completedCount}/{milestones.length}</span>
        </div>
        <div className="progress-bar" style={{ height: 10 }}>
          <div className="progress-bar-fill bg-yellow-500" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Milestones Timeline */}
      <div className="space-y-3">
        {milestones.map((milestone, index) => (
          <div
            key={milestone.id}
            id={`ms-${milestone.id}`}
            className={`card flex items-center gap-4 ${milestone.status === 'completed' ? 'bg-green-50 border-green-200' : ''} ${highlightId === milestone.id ? 'highlight-flash' : ''}`}
          >
            <div className={`w-10 h-10 flex items-center justify-center rounded-full ${milestone.status === 'completed' ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
              {milestone.status === 'completed' ? <Check size={20} /> : <span className="font-bold text-sm">{index + 1}</span>}
            </div>
            <div className="flex-1">
              <h4 className={`font-medium ${milestone.status === 'completed' ? 'text-green-800' : ''}`}>{milestone.title}</h4>
              <p className="text-sm text-[var(--color-text-secondary)]">{milestone.description}</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                شرط الإكمال: {milestone.completionRequirements}
              </p>
              {milestone.status === 'completed' && (
                <div className="mt-1 flex items-center gap-3 text-xs text-green-700">
                  <span>✓ {milestone.completionDate}</span>
                  {milestone.evidence && <span>الدليل: {milestone.evidence}</span>}
                </div>
              )}
            </div>
            <div>
              {milestone.status === 'completed' ? (
                <button onClick={() => handleReset(milestone)} className="btn btn-sm btn-secondary">إعادة تعيين</button>
              ) : (
                <button
                  onClick={() => { setShowCompleteModal(milestone); setEvidence(''); setEvidenceError(''); setCompletionDate(new Date().toISOString().split('T')[0]); }}
                  className="btn btn-sm btn-success"
                >
                  <Star size={14} /> تسجيل إنجاز
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Complete Modal */}
      <Modal isOpen={!!showCompleteModal} onClose={() => setShowCompleteModal(null)} title="تسجيل إنجاز">
        <div className="space-y-4">
          <p className="text-sm font-medium">{showCompleteModal?.title}</p>
          <p className="text-xs text-[var(--color-text-muted)]">
            شرط الإكمال: {showCompleteModal?.completionRequirements}
          </p>
          <div>
            <label className="block text-sm font-medium mb-1">تاريخ الإنجاز</label>
            <input type="date" value={completionDate} onChange={e => setCompletionDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="ms-evidence">الدليل / الرابط *</label>
            <input
              id="ms-evidence"
              type="text"
              value={evidence}
              onChange={e => { setEvidence(e.target.value); setEvidenceError(''); }}
              placeholder="رابط أو وصف الدليل على الإنجاز..."
              className={evidenceError ? 'input-error' : ''}
            />
            {evidenceError && <p className="form-hint text-red-600">{evidenceError}</p>}
            {!evidenceError && (
              <p className="form-hint">يجب إدخال دليل حقيقي (رابط منشور، مستند، صورة، إلخ)</p>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={handleComplete} className="btn btn-success">تأكيد الإنجاز</button>
            <button onClick={() => setShowCompleteModal(null)} className="btn btn-secondary">إلغاء</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
