// Formatting helpers for dates and money — driven by user settings.

export const CURRENCIES = [
  'USD', 'SAR', 'AED', 'YER', 'EGP', 'JOD', 'KWD', 'QAR', 'OMR', 'BHD',
  'IQD', 'MAD', 'TND', 'TRY', 'EUR', 'GBP', 'PKR', 'INR',
];

export const CURRENCY_LABELS = {
  USD: 'دولار أمريكي (USD)', SAR: 'ريال سعودي (SAR)', AED: 'درهم إماراتي (AED)',
  YER: 'ريال يمني (YER)', EGP: 'جنيه مصري (EGP)', JOD: 'دينار أردني (JOD)',
  KWD: 'دينار كويتي (KWD)', QAR: 'ريال قطري (QAR)', OMR: 'ريال عماني (OMR)',
  BHD: 'دينار بحريني (BHD)', IQD: 'دينار عراقي (IQD)', MAD: 'درهم مغربي (MAD)',
  TND: 'دينار تونسي (TND)', TRY: 'ليرة تركية (TRY)', EUR: 'يورو (EUR)',
  GBP: 'جنيه إسترليني (GBP)', PKR: 'روبية باكستانية (PKR)', INR: 'روبية هندية (INR)',
};

export const DATE_FORMAT_OPTIONS = [
  { value: 'iso', label: 'الصيغة القياسية (YYYY-MM-DD)' },
  { value: 'local', label: 'صيغة محلية مقروءة (‎15 يناير 2026)' },
];

/** Format a date value (YYYY-MM-DD or ISO datetime) according to settings. */
export const formatDate = (value, settings) => {
  if (!value) return '';
  const fmt = settings?.dateFormat || 'iso';
  if (fmt !== 'local') return String(value);
  try {
    const dateStr = String(value);
    const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    return String(value);
  }
};

/** Format a full timestamp (activity log) according to settings. */
export const formatDateTime = (value, settings) => {
  if (!value) return '';
  const fmt = settings?.dateFormat || 'iso';
  if (fmt !== 'local') {
    const s = String(value);
    return s.length > 10 ? s.replace('T', ' ').slice(0, 16) : s;
  }
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString('ar', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return String(value);
  }
};

/** Format a monetary amount with the configured currency. Never invents decimals. */
export const formatMoney = (amount, currency) => {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  const cur = currency || 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency', currency: cur, maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${n.toLocaleString('en-US')} ${cur}`;
  }
};
