// IndexedDB storage for binary assets (case study images).
// localStorage is unsuitable for binary blobs — IndexedDB is used instead.

const DB_NAME = 'founder_os_assets';
const DB_VERSION = 1;
const STORE = 'images';

let dbPromise = null;

const openDB = () => {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('تخزين الصور غير مدعوم في هذا المتصفح.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(new Error('تعذر فتح مخزن الصور.'));
    };
  });
  return dbPromise;
};

const tx = async (mode, fn) => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let result;
    try {
      result = fn(store);
    } catch (e) {
      reject(e);
      return;
    }
    t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
    t.onerror = () => reject(new Error('فشلت عملية تخزين الصورة.'));
    t.onabort = () => reject(new Error('تم إلغاء عملية تخزين الصورة.'));
  });
};

const makeId = () => `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

/** Store an image blob. Returns the asset record metadata (without blob). */
export const storeImage = async ({ blob, name, type }) => {
  if (!blob) throw new Error('لا يوجد ملف لتخزينه.');
  const record = {
    id: makeId(),
    blob,
    name: name || 'image',
    type: type || blob.type || 'image/png',
    size: blob.size,
    createdAt: new Date().toISOString(),
  };
  await tx('readwrite', (store) => store.put(record));
  const { blob: _b, ...meta } = record;
  return meta;
};

/** Get one asset record including its blob, or null. */
export const getImage = async (id) => {
  if (!id) return null;
  const record = await tx('readonly', (store) => store.get(id));
  return record || null;
};

/** Delete one asset. Missing ids are ignored (idempotent). */
export const deleteImage = async (id) => {
  if (!id) return;
  await tx('readwrite', (store) => store.delete(id));
};

/** Delete many assets, ignoring errors per id. */
export const deleteImages = async (ids) => {
  const list = [...new Set((ids || []).filter(Boolean))];
  for (const id of list) {
    try {
      await deleteImage(id);
    } catch {
      // best effort — orphan cleanup must not break the app
    }
  }
};

/** List metadata of all stored assets (no blobs). */
export const listImages = async () => {
  const records = await tx('readonly', (store) => store.getAll());
  return (records || []).map((rec) => {
    const { blob: _blob, ...meta } = rec;
    return meta;
  });
};

/** Get blobs for a set of ids → Map(id, blob). Missing ids are skipped. */
export const getBlobs = async (ids) => {
  const map = new Map();
  const unique = [...new Set((ids || []).filter(Boolean))];
  for (const id of unique) {
    try {
      const rec = await getImage(id);
      if (rec && rec.blob) map.set(id, rec.blob);
    } catch {
      // skip broken entries
    }
  }
  return map;
};

/** Remove every asset (used by "clear all data"). */
export const clearAllImages = async () => {
  await tx('readwrite', (store) => store.clear());
};

/** Best-effort storage estimate for the settings page. */
export const estimateStorage = async () => {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return { usage: est.usage, quota: est.quota };
    } catch {
      return null;
    }
  }
  return null;
};
