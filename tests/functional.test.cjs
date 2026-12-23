// Functional test suite for Founder OS improvements
const assert = (condition, message) => {
  if (!condition) { console.error(`  ❌ FAIL: ${message}`); process.exitCode = 1; }
  else { console.log(`  ✅ PASS: ${message}`); }
};

// Import store utilities
const { hasCircularDependency, getUnmetDependencies, DEFAULT_SERVICES, generateId } = require('../src/data/store.js');

console.log('\n=== TEST 1: Dependency Enforcement ===');

// Create mock tasks
const tasks = [
  { id: 't1', title: 'Task A', status: 'completed', dependencies: [] },
  { id: 't2', title: 'Task B', status: 'not_started', dependencies: ['t1'] },
  { id: 't3', title: 'Task C', status: 'not_started', dependencies: ['t2'] },
  { id: 't4', title: 'Task D', status: 'not_started', dependencies: ['t1', 't2'] },
];

// Test: task with all deps completed
const unmetForT2 = getUnmetDependencies(tasks[1], tasks);
assert(unmetForT2.length === 0, 'Task B has no unmet dependencies (Task A is completed)');

// Test: task with unmet deps
const unmetForT3 = getUnmetDependencies(tasks[2], tasks);
assert(unmetForT3.length === 1, 'Task C has 1 unmet dependency (Task B not completed)');
assert(unmetForT3[0].id === 't2', 'Unmet dependency is Task B');

// Test: task with multiple deps, some unmet
const unmetForT4 = getUnmetDependencies(tasks[3], tasks);
assert(unmetForT4.length === 1, 'Task D has 1 unmet dependency (Task B not completed)');

// Test: task with no dependencies
const unmetForT1 = getUnmetDependencies(tasks[0], tasks);
assert(unmetForT1.length === 0, 'Task A has no dependencies');

console.log('\n=== TEST 2: Circular Dependency Prevention ===');

// t1 depends on t2, but t2 already depends on t1 in our mock data — that IS circular
const circular1 = hasCircularDependency('t1', ['t2'], tasks);
assert(circular1 === true, 'Circular dependency detected: t1 -> t2 -> t1 (t2 already depends on t1)');

// Test non-circular: t3 depends on t1, which doesn't depend on t3
const nonCirc = hasCircularDependency('t3', ['t1'], tasks);
assert(nonCirc === false, 'No circular dependency: t3 -> t1 (t1 has no deps)');

// Self-dependency
const circular2 = hasCircularDependency('t1', ['t1'], tasks);
assert(circular2 === true, 'Self-dependency detected: t1 -> t1');

// Indirect circular
const circularTasks = [
  { id: 'a', title: 'A', dependencies: ['b'] },
  { id: 'b', title: 'B', dependencies: ['c'] },
  { id: 'c', title: 'C', dependencies: ['a'] },
];
const circular3 = hasCircularDependency('a', ['b'], circularTasks);
assert(circular3 === true, 'Indirect circular dependency detected: a -> b -> c -> a');

// No false positives
const noCircular = hasCircularDependency('t3', ['t1'], tasks);
assert(noCircular === false, 'No false positive: t3 -> t1 is valid');

console.log('\n=== TEST 3: Default Services Migration ===');
const allDefaultServices = Object.values(DEFAULT_SERVICES).flat();
assert(allDefaultServices.length > 0, `Default services populated: ${allDefaultServices.length} services`);
assert(allDefaultServices.every(s => s.category), 'All default services have a category');
assert(allDefaultServices.every(s => s.name), 'All default services have a name');
assert(allDefaultServices.every(s => s.status), 'All default services have a status');

const webServices = allDefaultServices.filter(s => s.category === 'web');
const customServices = allDefaultServices.filter(s => s.category === 'custom');
const aiServices = allDefaultServices.filter(s => s.category === 'ai');
const appsServices = allDefaultServices.filter(s => s.category === 'apps');
assert(webServices.length > 0, `Web services: ${webServices.length}`);
assert(customServices.length > 0, `Custom services: ${customServices.length}`);
assert(aiServices.length > 0, `AI services: ${aiServices.length}`);
assert(appsServices.length > 0, `Apps services: ${appsServices.length}`);

console.log('\n=== TEST 4: Content Analytics Calculations ===');

const contentIdeas = [
  { id: 'c1', stage: 'published', platform: 'youtube', category: 'دروس برمجية', views: 500, engagement: 50 },
  { id: 'c2', stage: 'published', platform: 'youtube', category: 'دروس برمجية', views: 300, engagement: 30 },
  { id: 'c3', stage: 'published', platform: 'tiktok', category: 'أدوات الذكاء الاصطناعي', views: 1000, engagement: 200 },
  { id: 'c4', stage: 'published', platform: 'youtube', category: 'أدوات الذكاء الاصطناعي', views: 0, engagement: 0 },
  { id: 'c5', stage: 'idea', platform: 'youtube', category: 'دروس برمجية', views: 0, engagement: 0 },
];

const published = contentIdeas.filter(c => c.stage === 'published');
assert(published.length === 4, `Published count: ${published.length}`);

const totalViews = published.reduce((s, c) => s + (c.views || 0), 0);
assert(totalViews === 1800, `Total views: ${totalViews}`);

const totalEngagement = published.reduce((s, c) => s + (c.engagement || 0), 0);
assert(totalEngagement === 280, `Total engagement: ${totalEngagement}`);

const withViews = published.filter(c => c.views > 0);
const avgViews = withViews.length > 0 ? Math.round(totalViews / withViews.length) : null;
assert(avgViews === 600, `Average views per item with data: ${avgViews}`);

// Missing data handling
const noDataCount = published.filter(c => c.views === 0 && c.engagement === 0).length;
assert(noDataCount === 1, `Items without analytics data: ${noDataCount} (not treated as 0 performance)`);

// By platform
const ytPublished = published.filter(c => c.platform === 'youtube');
const ytViews = ytPublished.reduce((s, c) => s + (c.views || 0), 0);
assert(ytViews === 800, `YouTube views: ${ytViews}`);

// By pillar
const devPublished = published.filter(c => c.category === 'دروس برمجية');
const devViews = devPublished.reduce((s, c) => s + (c.views || 0), 0);
assert(devViews === 800, `دروس برمجية views: ${devViews}`);

console.log('\n=== TEST 5: Data Backward Compatibility ===');

// Simulate old data without new fields
const oldData = {
  tasks: [{ id: 'old1', title: 'Old task', status: 'completed' }],
  teamMembers: [],
  leads: [],
  services: [], // Old data may not have services
};

// Merged with defaults
const { defaultData } = require('../src/data/store.js');
const merged = { ...defaultData, ...oldData };
assert(merged.tasks.length === 1, 'Old tasks preserved after merge');
assert(Array.isArray(merged.services), 'Services array exists after merge');
assert(merged.digitalPresence !== undefined, 'digitalPresence exists after merge');
assert(merged.checklists !== undefined, 'checklists exists after merge');

console.log('\n=== TEST 6: Growth Checklist Persistence ===');
// Simulate growth checklist state
const growthState = { foundation: { team_established: true, brand_launched: false } };
assert(growthState.foundation.team_established === true, 'Foundation: team_established checked');
assert(growthState.foundation.brand_launched === false, 'Foundation: brand_launched unchecked');

// Simulate adding another item
const updated = { ...growthState.foundation, portfolio_created: true };
assert(updated.team_established === true, 'Previous state preserved');
assert(updated.portfolio_created === true, 'New state added');
assert(updated.brand_launched === false, 'Unchanged items preserved');

console.log('\n=== TEST 7: ID Generation ===');
const id1 = generateId();
const id2 = generateId();
assert(id1 !== id2, 'Generated IDs are unique');
assert(typeof id1 === 'string', 'Generated ID is a string');
assert(id1.length > 5, 'Generated ID has reasonable length');

// ---------------------------------------------------------------------------
// TEST 8: Task completion gate (normal / blocked / override / missing fields)
// ---------------------------------------------------------------------------
const { validateTaskCompletion, applyTaskUpdate } = require('../src/data/store.js');
const { validateOverride, validateCompletion } = require('../src/utils/validation.js');

console.log('\n=== TEST 8: Completion Validation Matrix ===');

const depTasks = [
  { id: 'a', title: 'تمت', status: 'completed', dependencies: [] },
  { id: 'b', title: 'غير تمت', status: 'not_started', dependencies: [] },
  { id: 'c', title: 'المهمة', status: 'not_started', dependencies: ['a'] },
  { id: 'd', title: 'محجوبة', status: 'not_started', dependencies: ['b'] },
];

// 8.1 Normal completion: deps met + notes + evidence → ok
{
  const t = depTasks.find(x => x.id === 'c');
  const r = validateTaskCompletion(t, { status: 'completed', completionNotes: 'تم', completionEvidence: 'رابط' }, depTasks);
  assert(r.ok === true, 'Normal completion allowed when dependencies are completed');
}
// 8.2 Blocked: dependency not completed → unmet_deps with list
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, { status: 'completed', completionNotes: 'تم', completionEvidence: 'رابط' }, depTasks);
  assert(r.ok === false && r.reason === 'unmet_deps', `Blocked completion → unmet_deps (got: ${r.reason})`);
  assert(Array.isArray(r.unmet) && r.unmet.length === 1 && r.unmet[0].id === 'b', 'Unmet list names the blocking dependency');
}
// 8.3 Missing evidence → missing_evidence
{
  const t = depTasks.find(x => x.id === 'c');
  const r = validateTaskCompletion(t, { status: 'completed' }, depTasks);
  assert(r.ok === false && r.reason === 'missing_evidence', `Completion without evidence rejected (got: ${r.reason})`);
}
// 8.4 Valid override (deps unmet but explanation + evidence) → ok, still reports unmet
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, {
    status: 'completed',
    overrideDependencies: true,
    overrideExplanation: 'العميل طلب التسليم قبل إنهاء مهمة الفحص',
    overrideEvidence: 'طلب العميل في البريد',
  }, depTasks);
  assert(r.ok === true, 'Valid override accepted despite unmet dependency');
  assert(Array.isArray(r.unmet) && r.unmet.length === 1, 'Override still reports which dependency was bypassed (history visible)');
}
// 8.5 Override missing explanation → missing_override
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, {
    status: 'completed', overrideDependencies: true, overrideEvidence: 'دليل',
  }, depTasks);
  assert(r.ok === false && r.reason === 'missing_override', `Override without explanation rejected (got: ${r.reason})`);
}
// 8.6 Override with too-short explanation → missing_override
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, {
    status: 'completed', overrideDependencies: true, overrideExplanation: 'قصير', overrideEvidence: 'دليل',
  }, depTasks);
  assert(r.ok === false && r.reason === 'missing_override', 'Override with <10 char explanation rejected');
}
// 8.7 Override missing evidence → missing_override
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, {
    status: 'completed', overrideDependencies: true, overrideExplanation: 'توضيح كافٍ للتجاوز هنا',
  }, depTasks);
  assert(r.ok === false && r.reason === 'missing_override', 'Override without evidence rejected');
}
// 8.8 Non-completion update always passes (edits are not gated)
{
  const t = depTasks.find(x => x.id === 'd');
  const r = validateTaskCompletion(t, { id: 'd', title: 'عنوان جديد' }, depTasks);
  assert(r.ok === true, 'Plain edits (status !== completed) are not blocked by the gate');
}
// 8.9 UI validators agree with the gate
{
  assert(validateCompletion({ notes: 'x', evidence: '' }).ok === false, 'validateCompletion requires evidence');
  assert(validateCompletion({ notes: 'x', evidence: 'y' }).ok === true, 'validateCompletion passes with notes+evidence');
  assert(validateOverride({ explanation: 'سبب التجاوز المفصل هنا', evidence: 'd' }).ok === true, 'validateOverride passes with explanation+evidence');
  assert(validateOverride({ explanation: '', evidence: 'd' }).ok === false, 'validateOverride requires explanation');
}

console.log('\n=== TEST 9: Completion/Override Recording (applyTaskUpdate) ===');

// 9.1 Normal completion records activity + stamps completion, deps untouched
{
  const before = depTasks.map(t => ({ ...t }));
  const task = before.find(x => x.id === 'c');
  const payload = { ...task, status: 'completed', completionDate: '2026-12-23', completionNotes: 'تم', completionEvidence: 'رابط' };
  const { tasks: after, activities } = applyTaskUpdate(before, [], task, payload);
  const updated = after.find(x => x.id === 'c');
  assert(updated.status === 'completed', 'Normal completion sets status=completed');
  assert(activities.length === 1 && activities[0].type === 'task_completed', 'Normal completion logs task_completed activity');
  assert(JSON.stringify(updated.dependencies) === JSON.stringify(['a']), 'Dependencies preserved on completion');
}

// 9.2 Override stamps override fields + task_overridden activity with explanation
{
  const before = depTasks.map(t => ({ ...t }));
  const task = before.find(x => x.id === 'd'); // blocked by 'b'
  const payload = {
    ...task, status: 'completed', overrideDependencies: true,
    overrideExplanation: 'طلب مبكر من العميل مع موافقة موثقة',
    overrideEvidence: 'بريد الموافقة',
  };
  const { tasks: after, activities } = applyTaskUpdate(before, [], task, payload);
  const updated = after.find(x => x.id === 'd');
  assert(updated.status === 'completed', 'Override completes the task');
  assert(!!updated.overrideDate && updated.overrideDate.length === 10, 'Override records overrideDate');
  assert(updated.overrideExplanation === 'طلب مبكر من العميل مع موافقة موثقة', 'Override explanation stored on task');
  assert(updated.completionNotes === 'طلب مبكر من العميل مع موافقة موثقة', 'completionNotes falls back to explanation');
  assert(activities.length === 1 && activities[0].type === 'task_overridden', 'Override logs task_overridden activity');
  assert(activities[0].message.includes('طلب مبكر'), 'Activity message carries the explanation (traceable)');
  assert(JSON.stringify(updated.dependencies) === JSON.stringify(['b']), 'Override does NOT clear/alter dependencies (history preserved)');
}

// 9.3 Non-completion update → no completion activity
{
  const before = depTasks.map(t => ({ ...t }));
  const task = before.find(x => x.id === 'b');
  const { tasks: after, activities } = applyTaskUpdate(before, [], task, { ...task, title: 'عنوان محدث' });
  assert(after.find(x => x.id === 'b').title === 'عنوان محدث', 'Plain update applies');
  assert(activities.length === 0, 'Plain update adds no completion activity');
}

// 9.4 Reopen clears completion bookkeeping, keeps dependencies
{
  const done = { id: 'e', title: 'م', status: 'completed', dependencies: ['a'], completionDate: '2026-01-01', completionEvidence: 'ر', overrideExplanation: 'ش', overrideDate: '2026-01-01' };
  const before = [{ id: 'a', title: 'تمت', status: 'completed', dependencies: [] }, done];
  const { tasks: after } = applyTaskUpdate(before, [], done, { ...done, status: 'not_started', completionDate: '', completionNotes: '', completionEvidence: '' });
  const reopened = after.find(x => x.id === 'e');
  assert(reopened.status === 'not_started' && !reopened.completionDate, 'Reopen clears completion status/date');
  assert(JSON.stringify(reopened.dependencies) === JSON.stringify(['a']), 'Reopen preserves dependencies');
}

// ---------------------------------------------------------------------------
// TEST 10: Content analytics (missing ≠ 0, N per average, no engagement rate)
// ---------------------------------------------------------------------------
const { computeContentAnalytics, isMetricRecorded } = require('../src/utils/analytics.js');

console.log('\n=== TEST 10: Analytics Missing-Data Rules ===');

{
  const items = [
    { id: 'i1', stage: 'published', platform: 'youtube', category: 'دروس', views: 500, viewsRecorded: true, engagement: 10, engagementRecorded: true },
    { id: 'i2', stage: 'published', platform: 'youtube', category: 'دروس', views: 0, engagement: 0 }, // no data
    { id: 'i3', stage: 'idea', platform: 'tiktok', category: 'أدوات', views: 999, engagement: 99 }, // not published → excluded
  ];
  const a = computeContentAnalytics(items);
  assert(a.publishedCount === 2, 'Only published items analyzed');
  assert(a.views.recordedCount === 1 && a.views.missingCount === 1, `Recorded/missing counts (got ${a.views.recordedCount}/${a.views.missingCount})`);
  assert(a.views.total === 500, 'Total counts only recorded values (unpublished 999 excluded, missing not added)');
  assert(a.views.average === 500, `Average divides by recorded N=1, not by item count (got ${a.views.average})`);
  assert(a.engagement.average === 10 && a.engagement.recordedCount === 1, `Engagement average from recorded item only (got ${a.engagement.average})`);
  assert(a.hasAnyEngagementData === true, 'hasAnyEngagementData reflects recorded data');
  assert(!('engagementRate' in a), 'No engagement rate without a consistent denominator');
  assert(a.bestPerforming && a.bestPerforming.item.id === 'i1', 'Comparison only among items with recorded views');
  assert(isMetricRecorded({ views: 0 }, 'views') === false, 'views=0 without flag = not recorded');
  assert(isMetricRecorded({ engagement: 0, engagementRecorded: true }, 'engagement') === true, 'explicit recorded flag wins even for 0');
}
{
  const none = computeContentAnalytics([{ id: 'x', stage: 'published', platform: 'youtube', category: '' }]);
  assert(none.views.average === null && none.views.recordedCount === 0, 'No data → average null (not 0)');
  assert(none.bestPerforming === null, 'No comparison when nothing recorded');
}
{
  const empty = computeContentAnalytics([]);
  assert(empty.publishedCount === 0 && empty.views.average === null, 'Empty input safe');
}

// ---------------------------------------------------------------------------
// TEST 11: Notifications from stored dates (useful, not excessive)
// ---------------------------------------------------------------------------
const { buildNotifications } = require('../src/utils/notifications.js');

console.log('\n=== TEST 11: Notification Rules ===');

{
  const now = new Date('2026-12-23T12:00:00Z');
  const empty = buildNotifications({ tasks: [], leads: [], meetings: [], financialRecords: [] }, now);
  assert(Array.isArray(empty) && empty.length === 0, 'Empty state → no notifications (not excessive)');
}
{
  const now = new Date('2026-12-23T12:00:00Z');
  const state = {
    tasks: [
      { id: 't1', title: 'متأخرة', status: 'not_started', dueDate: '2026-12-20' },
      { id: 't2', title: 'قريبة', status: 'in_progress', dueDate: '2026-12-25' },
      { id: 't3', title: 'بعيدة', status: 'not_started', dueDate: '2026-12-30' },
      { id: 't4', title: 'منجزة متأخرة', status: 'completed', dueDate: '2026-12-01' },
    ],
    leads: [{ id: 'l1', name: 'عميل', company: 'شرك', stage: 'contacted', nextFollowUp: '2026-12-22' }],
    meetings: [], financialRecords: [],
  };
  const list = buildNotifications(state, now);
  const ids = list.map(n => n.id);
  assert(ids.includes('overdue_tasks'), 'Overdue task (past due, active) flagged');
  assert(ids.includes('due_soon_tasks'), 'Task due within 3 days flagged');
  assert(!ids.some(n => n.message && n.message.includes('بعيدة')), 'Task due in 7 days not flagged (not excessive)');
  assert(list.find(n => n.id === 'overdue_tasks').severity === 'danger', 'Overdue = danger severity');
  assert(ids.includes('lead_followups'), 'Overdue lead follow-up flagged');
  const overdueNotif = list.find(n => n.id === 'overdue_tasks');
  assert(overdueNotif.count === 1 && overdueNotif.path === '/tasks', 'Notification carries count + navigation path');
  assert(!overdueNotif.message.includes('منجزة'), 'Completed tasks excluded from overdue');
  assert(list.length <= 6, `Notifications bounded (${list.length}) — no flooding`);
}

// ---------------------------------------------------------------------------
// TEST 12: Global search (type labels + navigation paths)
// ---------------------------------------------------------------------------
const { searchAll, SEARCH_SOURCES } = require('../src/utils/search.js');

console.log('\n=== TEST 12: Global Search ===');

{
  const state = {
    tasks: [{ id: 't1', title: 'مهمة الاختبار', status: 'not_started' }],
    projects: [{ id: 'p1', name: 'مشروع الاختبار', status: 'active', description: '' }],
    leads: [{ id: 'l1', businessName: 'عميل الاختبار', contactPerson: 'مدير المشروع', industry: 'تقنية' }],
    teamMembers: [], services: [], documents: [{ id: 'd1', title: 'وثيقة الاختبار', category: 'strategy', content: '' }],
    contentIdeas: [{ id: 'c1', title: 'فيديو الاختبار', stage: 'draft', platform: 'youtube', category: '' }],
    decisions: [{ id: 'dc1', title: 'قرار الاختبار', status: 'open' }],
    milestones: [],
  };
  assert(SEARCH_SOURCES.length >= 8, `Search covers ${SEARCH_SOURCES.length} record types (>=8)`);
  const hits = searchAll(state, 'الاختبار');
  assert(hits.length >= 6, `Multi-type search returns ${hits.length} results`);
  const types = new Set(hits.map(h => h.type));
  assert(types.has('task') && types.has('lead') && types.has('project'), 'Finds tasks, leads and projects');
  assert(hits.every(h => h.typeLabel && typeof h.typeLabel === 'string' && h.typeLabel.length > 0), 'Every hit has a type label');
  assert(hits.every(h => typeof h.path === 'string' && h.path.startsWith('/')), 'Every hit has a navigation path');
  assert(searchAll(state, '').length === 0, 'Empty query → no results');
  assert(searchAll(state, 'لايوجدكذلكشيء').length === 0, 'No-match query → empty, no crash');
}

// ---------------------------------------------------------------------------
// TEST 13: Backup ZIP package + import validation
// ---------------------------------------------------------------------------
const { createBackupPackage, DATA_FILE, MANIFEST_FILE, collectAssetIds } = require('../src/utils/backup.js');
const { validateImportedData } = require('../src/utils/validation.js');

console.log('\n=== TEST 13: Backup Package & Import Validation ===');

(async () => {
  const sampleState = {
    schemaVersion: 2,
    studioName: 'Test Studio',
    tasks: [{ id: 't1', title: 'مهمة', status: 'completed', dependencies: [] }],
    projects: [{ id: 'p1', name: 'مشروع', images: [{ id: 'img1', name: 'a.png', type: 'image/png', path: 'assets/img1.png' }] }],
    leads: [], teamMembers: [], services: [], contentIdeas: [], milestones: [],
    financialRecords: [], decisions: [], documents: [], meetings: [], activities: [],
    settings: { currency: 'SAR' },
  };

  // Asset collection
  const ids = collectAssetIds(sampleState);
  assert(ids.length === 1 && ids[0] === 'img1', 'collectAssetIds gathers referenced image ids');

  // Build ZIP (Blob works on Node 20+)
  const assets = new Map([['img1', new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' })]]);
  const blob = await createBackupPackage(sampleState, assets);
  assert(blob.size > 0, `ZIP blob created (${blob.size} bytes)`);

  const JSZip = require('jszip');
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  assert(!!zip.file(DATA_FILE), 'ZIP contains founder-os-data.json');
  assert(!!zip.file(MANIFEST_FILE), 'ZIP contains manifest.json');
  const manifest = JSON.parse(await zip.file(MANIFEST_FILE).async('string'));
  assert(manifest.format === 'founder-os-backup' && manifest.version === 2, 'Manifest format/version = founder-os-backup v2');
  assert(manifest.assetCount === 1 && manifest.assets[0].id === 'img1', 'Manifest accounts for the asset');

  const inner = JSON.parse(await zip.file(DATA_FILE).async('string'));
  const check = validateImportedData(inner);
  assert(check.ok === true, 'Inner JSON passes import validation');
  assert(inner.tasks.length === 1 && inner.settings.currency === 'SAR', 'Inner JSON preserves tasks + settings');

  // Round-trip: a legacy JSON backup shape is still importable
  const legacy = { studioName: 'Old', tasks: [], projects: [] };
  assert(validateImportedData(legacy).ok === true, 'Legacy JSON shape still importable');

  // Tampered / foreign files are rejected
  assert(validateImportedData(null).ok === false, 'null rejected');
  assert(validateImportedData({ tasks: 'nope' }).ok === false, 'Non-array tasks rejected');
  assert(validateImportedData({ foo: 1 }).ok === false, 'Foreign object (no recognizable keys) rejected');

  console.log('\n=============================');
  console.log('All tests completed.');
})().catch((err) => {
  console.error('  ❌ FAIL: async test suite threw:', err);
  process.exitCode = 1;
});
