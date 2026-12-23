import React, { useState, useEffect } from 'react';
import { Lock, AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import { validateCompletion, validateOverride } from '../utils/validation';

/**
 * Modal for normal task completion — requires notes + evidence.
 * Used by Tasks and Roadmap.
 */
export function CompletionModal({ task, isOpen, onClose, onConfirm }) {
  const [notes, setNotes] = useState('');
  const [evidence, setEvidence] = useState('');
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    if (isOpen) { setNotes(''); setEvidence(''); setErrors([]); }
  }, [isOpen, task?.id]);

  const submit = () => {
    const check = validateCompletion({ notes, evidence });
    if (!check.ok) { setErrors(check.errors); return; }
    onConfirm({ notes: notes.trim(), evidence: evidence.trim() });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="تأكيد إكمال المهمة">
      <div className="space-y-4">
        <p className="text-sm">
          هل تريد إكمال المهمة: <strong>{task?.title}</strong>؟
        </p>
        {errors.length > 0 && (
          <div className="alert alert-danger" role="alert">
            <ul className="list-disc pr-4 space-y-0.5">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </div>
        )}
        <div>
          <label className="form-label" htmlFor="completion-notes">ملاحظات الإكمال *</label>
          <textarea
            id="completion-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ماذا تم إنجازه بالضبط؟"
            className={errors.length > 0 && !notes.trim() ? 'input-error' : ''}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="completion-evidence">رابط الدليل / المخرج *</label>
          <input
            id="completion-evidence"
            type="text"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder="رابط منشور، مستند، مستودع كود…"
            className={errors.length > 0 && !evidence.trim() ? 'input-error' : ''}
          />
          <p className="form-hint">الإنجاز يتطلب دليلاً حقيقياً — هذا شرط أساسي للنظام.</p>
        </div>
        <div className="flex gap-2 justify-end">
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-success" onClick={submit}>تأكيد الإكمال</button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * Modal for dependency override — requires a documented explanation
 * AND evidence. The override is recorded (activity log + task fields).
 */
export function OverrideModal({ task, unmet = [], isOpen, onClose, onConfirm }) {
  const [explanation, setExplanation] = useState('');
  const [evidence, setEvidence] = useState('');
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    if (isOpen) { setExplanation(''); setEvidence(''); setErrors([]); }
  }, [isOpen, task?.id]);

  const submit = () => {
    const check = validateOverride({ explanation, evidence });
    if (!check.ok) { setErrors(check.errors); return; }
    onConfirm({ explanation: explanation.trim(), evidence: evidence.trim() });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="⚠️ تجاوز التبعيات — قرار استثنائي">
      <div className="space-y-4">
        <div className="alert alert-warning">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={16} />
            <span>المهمة «{task?.title}» محجوزة</span>
          </div>
          <p className="text-sm mt-1">المهام التالية لم تكتمل بعد:</p>
        </div>
        <div className="space-y-1">
          {unmet.map((dep) => (
            <div key={dep.id} className="flex items-center justify-between p-2 bg-orange-50 rounded text-sm">
              <span className="flex items-center gap-1.5"><Lock size={12} className="text-orange-500" /> {dep.title}</span>
              <span className="badge badge-warning">{dep.statusLabel || dep.status}</span>
            </div>
          ))}
        </div>

        {errors.length > 0 && (
          <div className="alert alert-danger" role="alert">
            <ul className="list-disc pr-4 space-y-0.5">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </div>
        )}

        <div>
          <label className="form-label" htmlFor="override-explanation">سبب التجاوز / التفسير *</label>
          <textarea
            id="override-explanation"
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="لماذا يُسمح بإكمال هذه المهمة قبل تبعياتها؟ (اكتب تفسيراً واضحاً ومقنعاً)"
            className={errors.length > 0 && !explanation.trim() ? 'input-error' : ''}
          />
          <p className="form-hint">10 أحرف على الأقل — يُسجَّل هذا التفسير في سجل النشاط.</p>
        </div>
        <div>
          <label className="form-label" htmlFor="override-evidence">الدليل الموثّق *</label>
          <input
            id="override-evidence"
            type="text"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder="رابط أو مستند يبرر الإكمال"
            className={errors.length > 0 && !evidence.trim() ? 'input-error' : ''}
          />
        </div>
        <div className="alert alert-info text-xs">
          سيُسجَّل: أن الإتمام تم بتجاوز التبعيات + التفسير + الدليل + التاريخ.
          حالة التبعيات الأصلية تبقى محفوظة في المهمة.
        </div>
        <div className="flex gap-2 justify-end">
          <button className="btn btn-secondary" onClick={onClose}>إلغاء</button>
          <button className="btn btn-danger" onClick={submit}>تجاوز وإكمال</button>
        </div>
      </div>
    </Modal>
  );
}
