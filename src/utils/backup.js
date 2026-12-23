// Backup & restore — packages app data + binary assets into a ZIP,
// while keeping legacy JSON backups importable.
// Pure parts (package building/reading) are testable in Node with jszip.

import { validateImportedData } from './validation.js';

export const DATA_FILE = 'founder-os-data.json';
export const MANIFEST_FILE = 'manifest.json';

// jszip is loaded on demand — only needed during export/import.
const loadJSZip = async () => {
  const mod = await import('jszip');
  return mod.default || mod;
};

/** Collect all asset ids referenced by application state. */
export const collectAssetIds = (state) => {
  const ids = [];
  const projects = state && Array.isArray(state.projects) ? state.projects : [];
  projects.forEach((p) => {
    if (Array.isArray(p.images)) {
      p.images.forEach((img) => { if (img && img.id) ids.push(img.id); });
    }
  });
  return [...new Set(ids)];
};

/**
 * Build a ZIP backup blob.
 * @param {object} state - full application state (JSON-serializable)
 * @param {Map<string, Blob>} assetsBlobs - id → blob for referenced images
 * @returns {Promise<Blob>}
 */
export const createBackupPackage = async (state, assetsBlobs) => {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  const assets = assetsBlobs instanceof Map ? assetsBlobs : new Map();
  const manifestAssets = [];

  zip.file(DATA_FILE, JSON.stringify(state, null, 2));

  const folder = zip.folder('assets');
  assets.forEach((blob, id) => {
    const ext = (blob.type || '').split('/')[1] || 'bin';
    folder.file(`${id}.${ext}`, blob);
    manifestAssets.push({ id, file: `assets/${id}.${ext}`, type: blob.type, name: blob.name || id });
  });

  zip.file(MANIFEST_FILE, JSON.stringify({
    app: 'Founder OS',
    format: 'founder-os-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    assetCount: manifestAssets.length,
    assets: manifestAssets,
  }, null, 2));

  return zip.generateAsync({ type: 'blob' });
};

const isZipFile = (file) => {
  const name = (file.name || '').toLowerCase();
  return name.endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';
};

/**
 * Read a backup file (legacy .json or new .zip) into
 * { data, assets: [{ id, blob, name, type }], format: 'json'|'zip', warnings: [] }.
 * Throws Arabic error messages on invalid files.
 */
export const readBackupPackage = async (file) => {
  if (!file) throw new Error('لم يتم اختيار ملف.');

  if (!isZipFile(file)) {
    let text;
    try {
      text = await file.text();
    } catch {
      throw new Error('تعذر قراءة الملف.');
    }
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error('الملف ليس JSON صالحاً.');
    }
    const check = validateImportedData(parsed);
    if (!check.ok) throw new Error(check.errors.join(' '));
    return {
      data: check.data,
      assets: [],
      format: 'json',
      warnings: ['النسخة بصيغة JSON قديمة — لا تتضمن الصور المرفقة. ستُستبدل بيانات التطبيق فقط، وستبقى الصور الحالية ما لم تُمسح.'],
    };
  }

  let zip;
  try {
    const JSZip = await loadJSZip();
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error('تعذر فتح ملف ZIP — تأكد من أنه نسخة احتياطية سليمة.');
  }

  const dataEntry = zip.file(DATA_FILE) || zip.file(/\.json$/)[0];
  if (!dataEntry) throw new Error('ملف ZIP لا يحتوي على بيانات التطبيق.');
  let parsed;
  try {
    parsed = JSON.parse(await dataEntry.async('string'));
  } catch {
    throw new Error('بيانات التطبيق داخل ZIP غير صالحة.');
  }
  const check = validateImportedData(parsed);
  if (!check.ok) throw new Error(check.errors.join(' '));

  const assets = [];
  const warnings = [];
  const manifestEntry = zip.file(MANIFEST_FILE);
  let manifest = null;
  if (manifestEntry) {
    try {
      manifest = JSON.parse(await manifestEntry.async('string'));
    } catch {
      warnings.push('قائمة الأصول (manifest) غير قابلة للقراءة — سيتم البحث عن الصور مباشرة.');
    }
  }

  const assetEntries = [];
  if (manifest && Array.isArray(manifest.assets)) {
    manifest.assets.forEach((a) => {
      const entry = zip.file(a.file);
      if (entry) assetEntries.push({ id: a.id, entry, type: a.type, name: a.name });
      else warnings.push(`الأصل المفقود في النسخة: ${a.id}`);
    });
  } else {
    zip.folder('assets').forEach((relPath, entry) => {
      if (!entry.dir) assetEntries.push({ id: relPath.replace(/\.[^.]+$/, ''), entry, type: '', name: relPath });
    });
  }

  for (const a of assetEntries) {
    try {
      const buf = await a.entry.async('blob');
      const blob = a.type && buf.type !== a.type
        ? new Blob([buf], { type: a.type })
        : buf;
      assets.push({ id: a.id, blob, name: a.name, type: a.type || blob.type });
    } catch {
      warnings.push(`تعذر قراءة الصورة: ${a.id}`);
    }
  }

  return { data: check.data, assets, format: 'zip', warnings };
};

/** Trigger a browser download for a blob. */
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};

export const backupFilename = (ext) => {
  const d = new Date();
  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `founder-os-backup-${ymd}.${ext}`;
};
