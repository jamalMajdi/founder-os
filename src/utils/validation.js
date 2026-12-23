// Validation helpers — pure functions, testable in Node.

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5MB
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const ARRAY_KEYS = [
  'tasks', 'teamMembers', 'leads', 'meetings', 'projects', 'contentIdeas',
  'decisions', 'milestones', 'documents', 'financialRecords', 'activities',
  'objectives', 'services', 'namingCandidates',
];

const OBJECT_KEYS = [
  'digitalPresence', 'brandData', 'checklists', 'settings', 'strategy', 'opsDocs',
];

/** Validate an uploaded image file. Returns { ok, error? } with Arabic messages. */
export const validateImageFile = (file) => {
  if (!file) return { ok: false, error: 'لم يتم اختيار ملف.' };
  if (!IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: `نوع الملف غير مدعوم: ${file.type || 'غير معروف'} — الأنواع المدعومة: JPG, PNG, WebP, GIF.` };
  }
  if (file.size > IMAGE_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return { ok: false, error: `حجم الملف ${mb}MB يتجاوز الحد الأقصى 5MB.` };
  }
  return { ok: true };
};

/**
 * Validate imported backup data (legacy JSON or extracted from ZIP).
 * Returns { ok: true, data } or { ok: false, errors: [...] }.
 * Never returns partial data on failure.
 */
export const validateImportedData = (raw) => {
  const errors = [];
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['الملف لا يحتوي على كائن بيانات صالح.'] };
  }
  for (const key of ARRAY_KEYS) {
    if (key in raw && !Array.isArray(raw[key])) {
      errors.push(`الحقل "${key}" يجب أن يكون قائمة.`);
    }
  }
  for (const key of OBJECT_KEYS) {
    if (key in raw && (typeof raw[key] !== 'object' || raw[key] === null || Array.isArray(raw[key]))) {
      errors.push(`الحقل "${key}" يجب أن يكون كائناً.`);
    }
  }
  // A backup with no recognizable application data at all is suspicious.
  const recognized = [...ARRAY_KEYS, ...OBJECT_KEYS, 'onboardingCompleted', 'studioName', 'createdAt', 'schemaVersion']
    .some((k) => k in raw);
  if (!recognized) {
    errors.push('الملف لا يشبه نسخة احتياطية من Founder OS.');
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: raw };
};

/** Override requires BOTH an explanation and evidence before completing. */
export const validateOverride = ({ explanation, evidence } = {}) => {
  const errors = [];
  if (!explanation || !explanation.trim()) errors.push('السبب/التفسير إجباري عند التجاوز.');
  else if (explanation.trim().length < 10) errors.push('اكتب تفسيراً واضحاً (10 أحرف على الأقل).');
  if (!evidence || !evidence.trim()) errors.push('الدليل الموثّق إجباري عند التجاوز.');
  return { ok: errors.length === 0, errors };
};

/** Normal task completion requires notes and evidence. */
export const validateCompletion = ({ notes, evidence } = {}) => {
  const errors = [];
  if (!notes || !notes.trim()) errors.push('ملاحظات الإكمال إجبارية — ما الذي تم إنجازه؟');
  if (!evidence || !evidence.trim()) errors.push('رابط/دليل الإكمال إجباري.');
  return { ok: errors.length === 0, errors };
};
