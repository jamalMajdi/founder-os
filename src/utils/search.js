// Global search across important records — pure function, testable in Node.

export const SEARCH_SOURCES = [
  {
    type: 'task', label: 'مهمة', path: '/tasks',
    list: (s) => s.tasks || [],
    fields: ['title', 'description', 'assignee', 'category'],
    title: (t) => t.title,
  },
  {
    type: 'project', label: 'مشروع', path: '/projects',
    list: (s) => s.projects || [],
    fields: ['name', 'client', 'description', 'technologies'],
    title: (p) => p.name,
  },
  {
    type: 'lead', label: 'عميل محتمل', path: '/crm',
    list: (s) => s.leads || [],
    fields: ['businessName', 'contactPerson', 'industry', 'location'],
    title: (l) => l.businessName,
  },
  {
    type: 'member', label: 'عضو فريق', path: '/team',
    list: (s) => s.teamMembers || [],
    fields: ['fullName', 'skills', 'position', 'responsibilities'],
    title: (m) => m.fullName,
  },
  {
    type: 'service', label: 'خدمة', path: '/services',
    list: (s) => s.services || [],
    fields: ['name', 'description', 'targetCustomer'],
    title: (sv) => sv.name,
  },
  {
    type: 'document', label: 'وثيقة', path: '/documents',
    list: (s) => s.documents || [],
    fields: ['title', 'content'],
    title: (d) => d.title,
  },
  {
    type: 'content', label: 'محتوى', path: '/content',
    list: (s) => s.contentIdeas || [],
    fields: ['title', 'mainMessage', 'hook', 'category'],
    title: (c) => c.title,
  },
  {
    type: 'decision', label: 'قرار', path: '/vision',
    list: (s) => s.decisions || [],
    fields: ['title', 'description', 'reasoning'],
    title: (d) => d.title,
  },
  {
    type: 'milestone', label: 'إنجاز', path: '/milestones',
    list: (s) => s.milestones || [],
    fields: ['title', 'description', 'completionRequirements'],
    title: (m) => m.title,
  },
];

const matches = (record, fields, words) => {
  const haystack = fields
    .map((f) => (record && record[f] != null ? String(record[f]) : ''))
    .join(' ')
    .toLowerCase();
  return words.every((w) => haystack.includes(w));
};

/**
 * Search all registered sources. Returns a flat, capped list of
 * { type, typeLabel, id, title, subtitle, path }.
 */
export const searchAll = (state, query, { limitPerType = 6, maxTotal = 30 } = {}) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const results = [];

  for (const source of SEARCH_SOURCES) {
    const items = source.list(state || {});
    let found = 0;
    for (const item of items) {
      if (found >= limitPerType) break;
      if (!matches(item, source.fields, words)) continue;
      const subtitleFields = source.fields.filter((f) => f !== source.fields[0]);
      const subtitle = subtitleFields
        .map((f) => (item && item[f] != null ? String(item[f]) : ''))
        .find((v) => v.trim()) || '';
      results.push({
        type: source.type,
        typeLabel: source.label,
        id: item.id,
        title: source.title(item) || '(بدون عنوان)',
        subtitle: subtitle.slice(0, 80),
        path: source.path,
      });
      found += 1;
    }
    if (results.length >= maxTotal) break;
  }
  return results.slice(0, maxTotal);
};
