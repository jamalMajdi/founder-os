import React, { useState, useEffect } from 'react';
import { Download, Upload, Database, Info, Trash2, HardDrive, CheckCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useToast } from '../components/ToastProvider';
import { useConfirm } from '../components/ConfirmProvider';
import PageHeader from '../components/PageHeader';
import Modal from '../components/Modal';
import { CURRENCIES, CURRENCY_LABELS, DATE_FORMAT_OPTIONS, formatMoney, formatDate } from '../utils/format';
import { defaultData } from '../data/store';
import {
  createBackupPackage, readBackupPackage, downloadBlob,
  backupFilename, collectAssetIds,
} from '../utils/backup';
import { listImages, getBlobs, deleteImages, clearAllImages, estimateStorage, storeImage } from '../services/assets';

const STORAGE_KEY = 'founder_os_data';

export default function Settings() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const confirm = useConfirm();

  const settings = state.settings || { currency: 'USD', dateFormat: 'iso' };
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [storageInfo, setStorageInfo] = useState({ jsonSize: 0, imageCount: 0, imageSize: 0, estimate: null });
  const [showClearModal, setShowClearModal] = useState(false);

  const refreshStorageInfo = async () => {
    let jsonSize = 0;
    try {
      jsonSize = new Blob([JSON.stringify(state)]).size;
    } catch { jsonSize = 0; }
    let imageCount = 0;
    let imageSize = 0;
    try {
      const metas = await listImages();
      imageCount = metas.length;
      imageSize = metas.reduce((s, m) => s + (m.size || 0), 0);
    } catch { /* storage unavailable */ }
    const estimate = await estimateStorage().catch(() => null);
    setStorageInfo({ jsonSize, imageCount, imageSize, estimate });
  };

  useEffect(() => {
    refreshStorageInfo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const updateSetting = (key, value) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: { [key]: value } });
    toast.success('تم حفظ الإعداد');
  };

  const handleExportZip = async () => {
    setExporting(true);
    try {
      const ids = collectAssetIds(state);
      const blobs = await getBlobs(ids);
      const missing = ids.length - blobs.size;
      const zipBlob = await createBackupPackage(state, blobs);
      downloadBlob(zipBlob, backupFilename('zip'));
      if (missing > 0) toast.warning(`تم التصدير — لكن ${missing} صورة غير متوفرة في المتصفح`);
      else toast.success(ids.length > 0 ? `تم التصدير مع ${ids.length} صورة` : 'تم التصدير بنجاح');
    } catch (e) {
      toast.error(`فشل التصدير: ${e.message || 'خطأ غير معروف'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = () => {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      downloadBlob(blob, backupFilename('json'));
      toast.success('تم تصدير بيانات JSON (بدون الصور المرفقة)');
    } catch (e) {
      toast.error(`فشل التصدير: ${e.message || ''}`);
    }
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const pkg = await readBackupPackage(file);
      const ok = await confirm({
        title: 'استعادة نسخة احتياطية',
        message:
          `سيتم استبدال بيانات التطبيق الحالية بالكامل بالبيانات من الملف.\n\n` +
          `الملف: ${file.name}\n` +
          `الصيغة: ${pkg.format === 'zip' ? 'ZIP (بيانات + صور)' : 'JSON قديم (بيانات فقط)'}\n` +
          `الصور المرفقة: ${pkg.assets.length}\n\n` +
          `هل أنت متأكد؟ لا يمكن التراجع عن هذا الإجراء.`,
        confirmLabel: 'استعادة الآن',
        danger: true,
      });
      if (!ok) return;

      // Restore assets first (IDs are stable, so references stay valid)
      for (const asset of pkg.assets) {
        await storeImage({ blob: asset.blob, name: asset.name || asset.id, type: asset.type });
      }

      // Full restore semantics: keys missing from the backup fall back to defaults
      // (not to the current state), while every key present in the backup is applied.
      dispatch({ type: 'SET_DATA', payload: { ...defaultData, ...pkg.data } });
      dispatch({
        type: 'ADD_ACTIVITY',
        payload: { type: 'data_restored', message: `استعادة نسخة احتياطية: ${file.name}` },
      });

      // Remove orphaned assets not referenced by the restored data (ZIP restores only)
      if (pkg.format === 'zip') {
        const referenced = new Set(collectAssetIds(pkg.data));
        try {
          const metas = await listImages();
          const orphans = metas.map((m) => m.id).filter((id) => !referenced.has(id));
          if (orphans.length > 0) await deleteImages(orphans);
        } catch { /* best effort */ }
      }

      const warnings = pkg.warnings || [];
      if (warnings.length > 0) warnings.forEach((w) => toast.warning(w));
      toast.success('تمت استعادة البيانات بنجاح');
    } catch (e) {
      toast.error(e.message || 'فشل قراءة الملف');
    } finally {
      setImporting(false);
    }
  };

  const handleClearAll = async () => {
    const ok = await confirm({
      title: 'مسح جميع البيانات',
      message:
        'سيتم حذف:\n• جميع بيانات التطبيق (المهام، الفريق، العملاء، المشاريع، المالية…)\n• جميع الصور المرفقة في دراسات الحالة\n\n' +
        'هذا الإجراء لا يمكن التراجع عنه. هل تريد المتابعة؟',
      confirmLabel: 'نعم، امسح كل شيء',
      danger: true,
    });
    if (!ok) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      await clearAllImages();
      toast.success('تم مسح جميع البيانات');
      window.location.reload();
    } catch (e) {
      toast.error(`فشل المسح: ${e.message || ''}`);
    }
  };

  const fmtBytes = (n) => {
    if (!n) return '0 B';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="fade-in">
      <PageHeader
        title="الإعدادات والنظام"
        subtitle="التفضيلات والنسخ الاحتياطي ومعلومات التطبيق"
      />

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Preferences */}
        <div className="card">
          <h2 className="section-card-title">⚙️ التفضيلات</h2>
          <div className="space-y-4">
            <div>
              <label className="form-label" htmlFor="setting-currency">العملة المالية</label>
              <select
                id="setting-currency"
                value={settings.currency || 'USD'}
                onChange={(e) => updateSetting('currency', e.target.value)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{CURRENCY_LABELS[c] || c}</option>
                ))}
              </select>
              <p className="form-hint">
                تُستخدم في عرض جميع السجلات المالية. مثال: {formatMoney(1250, settings.currency)}
              </p>
            </div>
            <div>
              <label className="form-label" htmlFor="setting-dateformat">صيغة التواريخ</label>
              <select
                id="setting-dateformat"
                value={settings.dateFormat || 'iso'}
                onChange={(e) => updateSetting('dateFormat', e.target.value)}
              >
                {DATE_FORMAT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <p className="form-hint">
                مثال: {formatDate('2026-12-23', settings) || '2026-12-23'}
              </p>
            </div>
          </div>
        </div>

        {/* Backup & Restore */}
        <div className="card">
          <h2 className="section-card-title">💾 النسخ الاحتياطي والاستعادة</h2>
          <p className="text-sm text-[var(--color-text-secondary)] mb-4">
            جميع البيانات محفوظة محلياً في هذا المتصفح. صدّر نسخة كاملة بشكل دورى —
            الصيغة ZIP تتضمن البيانات <strong>والصور المرفقة</strong> معاً.
          </p>
          <div className="flex flex-col gap-2">
            <button className="btn btn-primary justify-center" onClick={handleExportZip} disabled={exporting}>
              <Download size={16} />
              {exporting ? 'جارٍ التصدير…' : 'تصدير نسخة كاملة (ZIP — البيانات + الصور)'}
            </button>
            <button className="btn btn-secondary justify-center" onClick={handleExportJson}>
              <Download size={16} />
              تصدير JSON (للتوافق — بدون الصور)
            </button>
            <label className={`btn btn-secondary justify-center cursor-pointer ${importing ? 'opacity-60' : ''}`}>
              <Upload size={16} />
              {importing ? 'جارٍ الاستعادة…' : 'استعادة من ملف (ZIP أو JSON)'}
              <input
                type="file"
                accept=".zip,.json,application/json,application/zip"
                onChange={handleImportFile}
                className="hidden"
                disabled={importing}
              />
            </label>
          </div>
          <p className="form-hint mt-3">
            ✅ ملفات JSON القديمة تبقى قابلة للاستيراد. الاستعادة تتطلب تأكيداً صريحاً.
          </p>
        </div>

        {/* Storage status */}
        <div className="card">
          <h2 className="section-card-title"><HardDrive size={16} /> حالة التخزين</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between p-2 bg-[var(--color-surface-secondary)] rounded-lg">
              <span className="text-[var(--color-text-secondary)]">حجم بيانات التطبيق</span>
              <span className="font-medium tabular-nums">{fmtBytes(storageInfo.jsonSize)}</span>
            </div>
            <div className="flex justify-between p-2 bg-[var(--color-surface-secondary)] rounded-lg">
              <span className="text-[var(--color-text-secondary)]">الصور المرفقة</span>
              <span className="font-medium tabular-nums">{storageInfo.imageCount} صورة ({fmtBytes(storageInfo.imageSize)})</span>
            </div>
            {storageInfo.estimate && storageInfo.estimate.quota && (
              <div className="flex justify-between p-2 bg-[var(--color-surface-secondary)] rounded-lg">
                <span className="text-[var(--color-text-secondary)]">السعة التقديرية للمتصفح</span>
                <span className="font-medium tabular-nums">
                  {fmtBytes(storageInfo.estimate.usage)} / {fmtBytes(storageInfo.estimate.quota)}
                </span>
              </div>
            )}
            <p className="form-hint">
              حد تقريبي لمخزن localStorage ≈ 5MB للبيانات النصية. الصور تُخزَّن في IndexedDB بسعة أكبر.
            </p>
          </div>
        </div>

        {/* Danger zone + app info */}
        <div className="space-y-6">
          <div className="card border-red-200">
            <h2 className="section-card-title text-red-700"><Trash2 size={16} /> منطقة الخطر</h2>
            <p className="text-sm text-[var(--color-text-secondary)] mb-3">
              مسح نهائي لجميع بيانات التطبيق وكل الصور المرفقة. لا يوجد تراجع —
              تأكد من وجود نسخة احتياطية أولاً.
            </p>
            <button className="btn btn-danger" onClick={() => setShowClearModal(true)}>
              <Trash2 size={16} /> مسح جميع البيانات
            </button>
          </div>

          <div className="card">
            <h2 className="section-card-title"><Info size={16} /> معلومات التطبيق</h2>
            <div className="space-y-1.5 text-sm text-[var(--color-text-secondary)]">
              <p><strong>الاسم:</strong> Founder OS — نظام إدارة تأسيس الاستوديو</p>
              <p><strong>الإصدار:</strong> 1.1 (مرحلة الإكمال الشامل)</p>
              <p><strong>النمط:</strong> تطبيق شخصي كامل من جهة العميل (بدون خادم)</p>
              <p><strong>التخزين:</strong> localStorage للبيانات + IndexedDB للصور</p>
              <p><strong>عدد الوحدات:</strong> 17 وحدة (16 + الإعدادات)</p>
              <p className="flex items-center gap-1 pt-1">
                <CheckCircle size={14} className="text-green-600" />
                الفائدة الأساسية: نسخة احتياطية دورية بصيغة ZIP
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clear confirmation modal (extra explicit) */}
      <Modal isOpen={showClearModal} onClose={() => setShowClearModal(false)} title="تأكيد المسح النهائي">
        <div className="space-y-4">
          <div className="alert alert-danger">
            <strong>تحذير:</strong> سيتم حذف كل شيء نهائياً من هذا المتصفح.
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            إن لم تملك نسخة احتياطية حديثة، أغلق هذه النافذة وصدّر نسخة كاملة أولاً.
          </p>
          <div className="flex gap-2 justify-end">
            <button className="btn btn-secondary" onClick={() => setShowClearModal(false)}>إلغاء</button>
            <button className="btn btn-danger" onClick={async () => { setShowClearModal(false); await handleClearAll(); }}>
              مسح نهائي
            </button>
          </div>
        </div>
      </Modal>

      <div className="card mt-6 bg-blue-50 border-blue-200">
        <p className="text-sm text-blue-800 flex items-start gap-2">
          <Database size={16} className="mt-0.5 shrink-0" />
          <span>
            <strong>نصيحة:</strong> صدّر نسخة ZIP بعد كل إنجاز مهم. النسخة تحتوي على كل شيء
            (المهام، المالية، الوثائق، والصور) ويمكن استعادتها على أي متصفح.
          </span>
        </p>
      </div>
    </div>
  );
}
