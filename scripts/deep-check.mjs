// Deep functional checks: CRM lead flow, project image upload (IndexedDB),
// ZIP export download. Usage: node scripts/deep-check.mjs [baseUrl]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const fails = [];
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails.push(m); };

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });

// --- 1. CRM: add lead → appears in Arabic-labeled kanban column ---
await p.goto(BASE + '/crm', { waitUntil: 'networkidle' });
await p.click('button.btn-primary:has-text("عميل محتمل")');
await p.waitForTimeout(300);
await p.fill('#l-name', 'شركة الاختبار الذكي');
await p.fill('#l-contact', 'أحمد مدير');
await p.click('.modal-content button:has-text("حفظ")');
await p.waitForTimeout(500);
const card = await p.locator('.kanban-column', { hasText: 'عميل جديد' }).locator('button:has-text("شركة الاختبار الذكي")').count();
ok(card > 0, 'New lead appears in Arabic-labeled kanban column');
const toast = await p.locator('[class*="toast"]').count();
ok(toast > 0, 'Toast feedback shown on save');
const optLabels = await p.locator('select[aria-label="فلتر المرحلة"] option').allTextContents();
ok(optLabels.some(t => t.includes('عميل جديد')), `Stage filter options are Arabic (${optLabels.length} options, first: ${optLabels[1] || optLabels[0]})`);

// move stage via the lead modal → history recorded
await p.locator('.kanban-column button:has-text("شركة الاختبار الذكي")').first().click();
await p.waitForTimeout(300);
await p.selectOption('#l-stage', 'contacted');
await p.click('.modal-content button:has-text("حفظ")');
await p.waitForTimeout(400);
const contactedCol = await p.locator('.kanban-column', { hasText: 'تم التواصل' }).locator('button:has-text("شركة الاختبار الذكي")').count();
ok(contactedCol > 0, 'Stage change moves card to "تم التواصل" column');

// --- 2. Projects: case study image upload persists to IndexedDB ---
await p.goto(BASE + '/projects', { waitUntil: 'networkidle' });
await p.click('button:has-text("مشروع جديد")');
await p.waitForTimeout(300);
await p.fill('#p-name', 'مشروع الاختبار');
await p.click('.modal-content button:has-text("حفظ")');
await p.waitForTimeout(500);
const csBtn = p.locator('button[aria-label="دراسة الحالة"]').first();
if (await csBtn.count()) {
  await csBtn.click();
  await p.waitForTimeout(400);
  // enter edit mode so the ImageManager becomes editable
  const editBtn = p.locator('.modal-content button:has-text("تعديل")').first();
  if (await editBtn.count()) { await editBtn.click(); await p.waitForTimeout(300); }
  const fileInput = p.locator('input[type="file"]').first();
  if (await fileInput.count()) {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await fileInput.setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: png });
    await p.waitForTimeout(1000);
    const imgShown = await p.locator('img[src^="blob:"], img[src^="data:"]').count();
    ok(imgShown > 0, `Uploaded image preview shown (${imgShown} img elements)`);
    const idb = await p.evaluate(async () => {
      const req = indexedDB.open('founder_os_assets');
      const db = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      const n = await new Promise((res) => { const r = db.transaction('images').objectStore('images').count(); r.onsuccess = () => res(r.result); r.onerror = () => res(-1); });
      db.close(); return n;
    });
    ok(idb >= 1, `Image persisted in IndexedDB (count=${idb})`);
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    ok(true, 'Reload after upload did not crash');
  } else { ok(false, 'File input found in image manager'); }
} else { ok(false, 'Case study button exists'); }

// --- 3. Settings: ZIP export downloads a real ZIP ---
await p.goto(BASE + '/settings', { waitUntil: 'networkidle' });
const [download] = await Promise.all([
  p.waitForEvent('download', { timeout: 20000 }).catch(() => null),
  p.click('button:has-text("تصدير نسخة كاملة")'),
]);
ok(!!download, `ZIP export triggers download${download ? ': ' + download.suggestedFilename() : ''}`);
if (download) {
  const path = await download.path();
  const buf = readFileSync(path);
  ok(buf.length > 100 && buf[0] === 0x50 && buf[1] === 0x4b, `Downloaded file is a real ZIP (PK header, ${buf.length} bytes)`);
}

// --- 4. Global search navigation opens the exact record ---
await p.goto(BASE + '/', { waitUntil: 'networkidle' });
await p.evaluate(() => {
  const d = JSON.parse(localStorage.getItem('founder_os_data') || '{}');
  d.teamMembers = [{ id: 'mem1', fullName: 'عضو الاختبار', position: 'founder', status: 'active' }];
  d.documents = [{ id: 'doc1', title: 'وثيقة الاختبار العميقة', category: 'strategy', content: 'محتوى' }];
  d.services = [{ id: 'srv1', name: 'خدمة الاختبار', category: 'dev', status: 'active' }];
  d.milestones = [{ id: 'msX', title: 'إنجاز الاختبار', description: '', status: 'pending', completionRequirements: '' }];
  localStorage.setItem('founder_os_data', JSON.stringify(d));
});
await p.reload({ waitUntil: 'networkidle' });

const searchAndClick = async (query, expectText) => {
  const input = p.locator('.global-search input').first();
  await input.fill('');
  await input.fill(query);
  await p.waitForTimeout(400);
  const hit = p.locator('.global-search-results button', { hasText: expectText }).first();
  if (!(await hit.count())) return false;
  await hit.click();
  await p.waitForTimeout(500);
  return true;
};

// member → edit modal with name prefilled
ok(await searchAndClick('عضو الاختبار', 'عضو الاختبار'), 'Search finds the member');
ok((await p.locator('#m-name').inputValue().catch(() => '')) === 'عضو الاختبار', 'Member record opened prefilled from search');
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
if (await p.locator('.modal-overlay').count()) await p.locator('button[aria-label="إغلاق النافذة"]').first().click().catch(() => {});
await p.waitForTimeout(300);

// document → viewer modal
ok(await searchAndClick('الاختبار العميقة', 'الاختبار العميقة'), 'Search finds the document');
ok((await p.locator('.modal-content').textContent().catch(() => '')).includes('محتوى'), 'Document viewer opened from search');
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
if (await p.locator('.modal-overlay').count()) await p.locator('button[aria-label="إغلاق النافذة"]').first().click().catch(() => {});
await p.waitForTimeout(300);

// service → edit modal
ok(await searchAndClick('خدمة الاختبار', 'خدمة الاختبار'), 'Search finds the service');
const svcOpen = await p.locator('.modal-content').count();
ok(svcOpen > 0, 'Service record opened from search');
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
if (await p.locator('.modal-overlay').count()) await p.locator('button[aria-label="إغلاق النافذة"]').first().click().catch(() => {});
await p.waitForTimeout(300);

// milestone → highlight
ok(await searchAndClick('إنجاز الاختبار', 'إنجاز الاختبار'), 'Search finds the milestone');
const flashed = await p.locator('#ms-msX.highlight-flash').count();
ok(flashed > 0, 'Milestone highlighted after search navigation');

await browser.close();
console.log(fails.length === 0 ? '\nALL DEEP CHECKS PASSED' : `\nFAILURES: ${fails.length}`);
process.exit(fails.length ? 1 : 0);
