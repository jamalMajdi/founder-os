// In-app notifications derived ONLY from actual stored dates and statuses.
// Pure function — testable in Node with a fixed `now`.

const dateOnly = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const dayDiff = (dateStr, todayStr) => {
  const a = Date.parse(`${dateStr}T00:00:00Z`);
  const b = Date.parse(`${todayStr}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((a - b) / 86400000);
};

const isActiveTask = (t) => t && t.status !== 'completed' && t.status !== 'cancelled';

/**
 * Build the notification list from application state.
 * Returns [{ id, severity, type, title, message, path, count }]
 */
export const buildNotifications = (state, now = new Date()) => {
  const s = state || {};
  const today = dateOnly(now);
  const out = [];

  const tasks = Array.isArray(s.tasks) ? s.tasks : [];
  const leads = Array.isArray(s.leads) ? s.leads : [];
  const meetings = Array.isArray(s.meetings) ? s.meetings : [];
  const records = Array.isArray(s.financialRecords) ? s.financialRecords : [];

  // 1) Overdue tasks
  const overdue = tasks.filter((t) => {
    if (!isActiveTask(t) || !t.dueDate) return false;
    const diff = dayDiff(t.dueDate, today);
    return diff !== null && diff < 0;
  });
  if (overdue.length > 0) {
    out.push({
      id: 'overdue_tasks',
      severity: 'danger',
      type: 'overdue_tasks',
      title: `مهام متأخرة (${overdue.length})`,
      message: overdue.slice(0, 2).map((t) => t.title).join('، '),
      path: '/tasks',
      count: overdue.length,
    });
  }

  // 2) Tasks due within the next 3 days
  const dueSoon = tasks.filter((t) => {
    if (!isActiveTask(t) || !t.dueDate) return false;
    const diff = dayDiff(t.dueDate, today);
    return diff !== null && diff >= 0 && diff <= 3;
  });
  if (dueSoon.length > 0) {
    out.push({
      id: 'due_soon_tasks',
      severity: 'warning',
      type: 'due_soon_tasks',
      title: `مواعيد استحقاق قريبة (${dueSoon.length})`,
      message: dueSoon.slice(0, 2).map((t) => t.title).join('، '),
      path: '/tasks',
      count: dueSoon.length,
    });
  }

  // 3) Blocked tasks (unmet dependencies)
  const blocked = tasks.filter((t) => {
    if (!isActiveTask(t) || !Array.isArray(t.dependencies) || t.dependencies.length === 0) return false;
    const byId = new Map(tasks.map((x) => [x.id, x]));
    return t.dependencies.some((depId) => {
      const dep = byId.get(depId);
      return dep && dep.status !== 'completed';
    });
  });
  if (blocked.length > 0) {
    out.push({
      id: 'blocked_tasks',
      severity: 'warning',
      type: 'blocked_tasks',
      title: `مهام محجوزة بتبعيات (${blocked.length})`,
      message: blocked.slice(0, 2).map((t) => t.title).join('، '),
      path: '/tasks',
      count: blocked.length,
    });
  }

  // 4) Lead follow-ups due or overdue (active pipeline only)
  const followUps = leads.filter((l) => {
    if (!l || l.stage === 'won' || l.stage === 'lost' || !l.nextFollowUp) return false;
    const diff = dayDiff(l.nextFollowUp, today);
    return diff !== null && diff <= 0;
  });
  if (followUps.length > 0) {
    out.push({
      id: 'lead_followups',
      severity: 'warning',
      type: 'lead_followups',
      title: `متابعة عملاء (${followUps.length})`,
      message: followUps.slice(0, 2).map((l) => l.businessName).join('، '),
      path: '/crm',
      count: followUps.length,
    });
  }

  // 5) Meeting follow-ups due or overdue
  const meetingFollowUps = meetings.filter((m) => {
    if (!m || !m.followUpDate) return false;
    const diff = dayDiff(m.followUpDate, today);
    return diff !== null && diff <= 0;
  });
  if (meetingFollowUps.length > 0) {
    out.push({
      id: 'meeting_followups',
      severity: 'warning',
      type: 'meeting_followups',
      title: `متابعات اجتماعات (${meetingFollowUps.length})`,
      message: meetingFollowUps.slice(0, 2).map((m) => m.title).join('، '),
      path: '/crm',
      count: meetingFollowUps.length,
    });
  }

  // 6) Pending payments past their due date
  const overduePayments = records.filter((r) => {
    if (!r || r.paymentStatus !== 'pending' || !r.dueDate) return false;
    const diff = dayDiff(r.dueDate, today);
    return diff !== null && diff < 0;
  });
  if (overduePayments.length > 0) {
    out.push({
      id: 'overdue_payments',
      severity: 'danger',
      type: 'overdue_payments',
      title: `مدفوعات مستحقة متأخرة (${overduePayments.length})`,
      message: overduePayments.slice(0, 2).map((r) => r.description).join('، '),
      path: '/finance',
      count: overduePayments.length,
    });
  }

  return out;
};
