// UI/UX smoke test — visits every route, collects console errors, checks
// horizontal overflow at desktop + mobile widths, and verifies key flows.
// Usage: node scripts/smoke.mjs [baseUrl]   (default http://127.0.0.1:4173)
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const ROUTES = [
  ['/', 'الاستوديو'],
  ['/vision', 'الرؤية'],
  ['/brand', 'العلامة التجارية'],
  ['/tasks', 'المهام'],
  ['/roadmap', 'خارطة الطريق'],
  ['/projects', 'المشاريع'],
  ['/services', 'الخدمات'],
  ['/portfolio', 'المحفظة'],
  ['/crm', 'CRM'],
  ['/content', 'المحتوى'],
  ['/growth', 'النمو'],
  ['/finance', 'المالية'],
  ['/milestones', 'الإنجازات'],
  ['/team', 'الفريق'],
  ['/documents', 'الوثائق'],
  ['/technical', 'التقني'],
  ['/settings', 'الإعدادات'],
];

const results = [];
const consoleErrors = [];
let failures = 0;

const check = (ok, label) => {
  results.push(`${ok ? '✅' : '❌'} ${label}`);
  if (!ok) failures += 1;
};

mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => consoleErrors.push(`PAGEERROR: ${err.message}`));

// ---- 1. Route coverage (desktop) ----
for (const [route] of ROUTES) {
  consoleErrors.length = 0;
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);

  const h1 = await page.locator('main h1').first().textContent().catch(() => null);
  check(!!h1 && h1.trim().length > 0, `Route ${route} renders a page heading (${(h1 || '').trim().slice(0, 40)})`);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 2, `Route ${route} no horizontal overflow (delta=${overflow}px)`);

  const pageErrors = consoleErrors.filter(e => !e.includes('favicon') && !e.includes('net::ERR'));
  check(pageErrors.length === 0, `Route ${route} no console errors${pageErrors.length ? ` → ${pageErrors[0].slice(0, 120)}` : ''}`);

  await page.screenshot({ path: `screenshots/${route === '/' ? 'dashboard' : route.slice(1)}.png`, fullPage: false });
}

// ---- 2. Mobile width pass (390px) ----
await page.setViewportSize({ width: 390, height: 844 });
for (const [route] of ROUTES) {
  await page.goto(BASE + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(150);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(overflow <= 2, `Mobile ${route} no horizontal overflow (delta=${overflow}px)`);
}
await page.screenshot({ path: 'screenshots/mobile-dashboard.png' });
await page.setViewportSize({ width: 1280, height: 900 });

// ---- 3. Global search flow ----
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
const searchInput = page.locator('.global-search input, input[placeholder*="بحث"]').first();
check(await searchInput.isVisible().catch(() => false), 'Global search input visible');
if (await searchInput.isVisible().catch(() => false)) {
  await searchInput.fill('تجربة');
  await page.waitForTimeout(300);
  const open = await page.locator('.global-search-results, [class*="search-results"]').count();
  check(open > 0, 'Search results panel opens (empty-query state shows guidance)');
}

// ---- 4. Task completion gate flow (override required) ----
// Seed a blocked task + an open task through localStorage, then complete.
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.evaluate(() => {
  const raw = localStorage.getItem('founder_os_data');
  const data = raw ? JSON.parse(raw) : null;
  if (!data) return;
  const now = new Date().toISOString();
  data.tasks = [
    { id: 'smoke_pending', title: 'تبعية غير مكتملة للاختبار', status: 'not_started', dependencies: [], priority: 'high', dueDate: '', createdAt: now },
    { id: 'smoke_blocked', title: 'مهمة محجوبة بخصوص الاختبار', status: 'not_started', dependencies: ['smoke_pending'], priority: 'medium', dueDate: '', createdAt: now },
    { id: 'smoke_free', title: 'مهمة حرة للاختبار', status: 'not_started', dependencies: [], priority: 'medium', dueDate: '', createdAt: now },
  ];
  localStorage.setItem('founder_os_data', JSON.stringify(data));
});
await page.goto(BASE + '/tasks', { waitUntil: 'networkidle' });
await page.waitForTimeout(300);

// 4a. Blocked task → Override modal must open (dependency gate)
const row = page.locator('tr', { hasText: 'مهمة محجوبة بخصوص الاختبار' }).first();
if (await row.count()) {
  await row.locator('select').first().selectOption('completed');
  await page.waitForTimeout(400);
  const modalText = await page.locator('.modal-overlay, [role="dialog"]').first().textContent().catch(() => '');
  check(/تجاوز|التبعيات/.test(modalText), `Blocked task opens the Override modal (got: ${modalText.slice(0, 60).replace(/\s+/g, ' ')})`);

  // 4b. Attempt submit without explanation → must NOT complete
  const confirmBtn = page.locator('.modal-content button', { hasText: /إكمال|تجاوز|تأكيد/ }).last();
  await confirmBtn.click();
  await page.waitForTimeout(300);
  let blockedState = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data')).tasks.find(t => t.id === 'smoke_blocked'));
  check(blockedState.status !== 'completed', 'Override without explanation is refused (gate holds)');

  // 4c. Fill explanation + evidence → completes with stamps
  const expl = page.locator('.modal-content textarea').first();
  await expl.fill('سبب تجاوز واضح ومفصل للاختبار هنا');
  const evid = page.locator('.modal-content input[type="text"], .modal-content input:not([type])').first();
  if (await evid.isVisible().catch(() => false)) await evid.fill('https://example.com/evidence');
  await page.locator('.modal-content button', { hasText: /إكمال|تجاوز|تأكيد/ }).last().click();
  await page.waitForTimeout(500);
  blockedState = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data')).tasks.find(t => t.id === 'smoke_blocked'));
  check(blockedState.status === 'completed' && !!blockedState.overrideExplanation && !!blockedState.overrideDate,
    'Valid override completes task and stamps explanation + date');
  const activity = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data')).activities.find(a => a.type === 'task_overridden'));
  check(!!activity && activity.message.includes('تجاوز'), 'task_overridden activity recorded (traceable)');
  const depsIntact = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data')).tasks.find(t => t.id === 'smoke_blocked').dependencies);
  check(JSON.stringify(depsIntact) === JSON.stringify(['smoke_pending']), 'Dependencies preserved after override (history intact)');
} else {
  check(false, 'Blocked task row found on /tasks');
}

// 4d. Free task → normal CompletionModal (notes + evidence required)
const freeRow = page.locator('tr', { hasText: 'مهمة حرة للاختبار' }).first();
if (await freeRow.count()) {
  await freeRow.locator('select').first().selectOption('completed');
  await page.waitForTimeout(400);
  const modalText = await page.locator('.modal-overlay, [role="dialog"]').first().textContent().catch(() => '');
  check(/الإكمال|إكمال المهمة|الدليل/.test(modalText), `Free task opens normal Completion modal (got: ${modalText.slice(0, 50).replace(/\s+/g, ' ')})`);
  const noteInput = page.locator('.modal-content textarea').first();
  if (await noteInput.isVisible().catch(() => false)) {
    await noteInput.fill('تم إنجاز المهمة في الاختبار');
    const evidInput = page.locator('.modal-content input[type="text"], .modal-content input:not([type])').first();
    if (await evidInput.isVisible().catch(() => false)) await evidInput.fill('https://example.com/proof');
    await page.locator('.modal-content button', { hasText: /إكمال|تأكيد/ }).last().click();
    await page.waitForTimeout(400);
    const freeState = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data')).tasks.find(t => t.id === 'smoke_free'));
    check(freeState.status === 'completed' && !!freeState.completionEvidence, 'Normal completion records evidence');
  } else {
    check(false, 'Completion modal has inputs');
  }
}

// ---- 5. Settings: currency persists ----
await page.goto(BASE + '/settings', { waitUntil: 'networkidle' });
const currencySelect = page.locator('select').first();
if (await currencySelect.isVisible().catch(() => false)) {
  await currencySelect.selectOption('SAR').catch(() => {});
  await page.waitForTimeout(300);
  const cur = await page.evaluate(() => JSON.parse(localStorage.getItem('founder_os_data'))?.settings?.currency);
  check(cur === 'SAR', `Currency change persists (got ${cur})`);
} else {
  check(false, 'Settings page has controls');
}

await browser.close();

console.log('\n========== SMOKE RESULTS ==========');
results.forEach(r => console.log(r));
console.log(`\nTotal: ${results.length} | Failures: ${failures}`);
process.exit(failures > 0 ? 1 : 0);
