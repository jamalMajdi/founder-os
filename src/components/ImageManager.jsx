import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Trash2, ChevronLeft, ChevronRight, X, Image as ImageIcon } from 'lucide-react';
import { useToast } from './ToastProvider';
import { storeImage, getImage, deleteImage } from '../services/assets';
import { validateImageFile } from '../utils/validation';

/**
 * Image manager for case study screenshots.
 * - Upload multiple images (validated type/size) into IndexedDB
 * - Preview thumbnails with captions
 * - Remove / reorder (up-down)
 * - Large preview lightbox with navigation
 */
export default function ImageManager({ images = [], onChange, editable = true }) {
  const toast = useToast();
  const [previews, setPreviews] = useState({}); // id → objectURL
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState(-1);
  const fileInputRef = useRef(null);
  const urlsRef = useRef(new Set());

  // Load previews for current images
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const next = {};
      for (const img of images) {
        if (!img || !img.id) continue;
        if (previews[img.id]) { next[img.id] = previews[img.id]; continue; }
        try {
          const rec = await getImage(img.id);
          if (rec && rec.blob) {
            const url = URL.createObjectURL(rec.blob);
            urlsRef.current.add(url);
            next[img.id] = url;
          }
        } catch {
          // missing asset — show placeholder instead
        }
      }
      if (!cancelled) setPreviews((prev) => ({ ...prev, ...next }));
    };
    load();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    const urls = urlsRef.current;
    return () => { urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, []);

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;
    setBusy(true);
    const added = [];
    const errors = [];
    for (const file of files) {
      const check = validateImageFile(file);
      if (!check.ok) { errors.push(`${file.name}: ${check.error}`); continue; }
      try {
        const meta = await storeImage({ blob: file, name: file.name, type: file.type });
        added.push({ id: meta.id, caption: '' });
      } catch (e) {
        errors.push(`${file.name}: ${e.message || 'تعذر الحفظ'}`);
      }
    }
    setBusy(false);
    if (added.length > 0) {
      onChange([...images, ...added]);
      toast.success(`تم رفع ${added.length} صورة`);
    }
    errors.forEach((err) => toast.error(err));
  };

  const removeAt = async (index) => {
    const img = images[index];
    if (!img) return;
    try {
      await deleteImage(img.id);
    } catch {
      // continue — record removal is what matters
    }
    onChange(images.filter((_, i) => i !== index));
    toast.info('تمت إزالة الصورة');
  };

  const move = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const setCaption = (index, caption) => {
    const next = images.map((img, i) => (i === index ? { ...img, caption } : img));
    onChange(next);
  };

  const step = useCallback((dir) => {
    setLightbox((i) => {
      if (i < 0) return i;
      const n = i + dir;
      if (n < 0) return images.length - 1;
      if (n >= images.length) return 0;
      return n;
    });
  }, [images.length]);

  useEffect(() => {
    if (lightbox < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(-1);
      if (e.key === 'ArrowRight') step(-1); // RTL: right arrow = previous
      if (e.key === 'ArrowLeft') step(1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [lightbox, step]);

  return (
    <div className="image-manager">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium">
          صور المشروع {images.length > 0 && <span className="text-[var(--color-text-muted)] font-normal">({images.length})</span>}
        </p>
        {editable && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
            >
              <Plus size={14} />
              {busy ? 'جارٍ الرفع…' : 'رفع صور'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={handleFiles}
              className="hidden"
              aria-label="رفع صور"
            />
          </>
        )}
      </div>

      {images.length === 0 ? (
        <div className="image-manager-empty">
          <ImageIcon size={22} aria-hidden="true" />
          <p className="text-xs">لا توجد صور بعد — ارفع لقطات شاشة حقيقية للمشروع (JPG/PNG/WebP/GIF، حتى 5MB لكل صورة).</p>
        </div>
      ) : (
        <div className="image-manager-grid">
          {images.map((img, i) => (
            <figure key={img.id || i} className="image-thumb">
              <button
                type="button"
                className="image-thumb-preview"
                onClick={() => setLightbox(i)}
                title="معاينة أكبر"
                aria-label={`معاينة الصورة ${i + 1}`}
              >
                {previews[img.id] ? (
                  <img src={previews[img.id]} alt={img.caption || `صورة المشروع ${i + 1}`} />
                ) : (
                  <span className="image-thumb-missing">غير متاحة</span>
                )}
              </button>
              {editable && (
                <figcaption className="image-thumb-caption">
                  <input
                    type="text"
                    value={img.caption || ''}
                    onChange={(e) => setCaption(i, e.target.value)}
                    placeholder="وصف الصورة…"
                    aria-label="وصف الصورة"
                  />
                  <div className="image-thumb-actions">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="تحريك للأعلى" aria-label="تحريك للأعلى">↑</button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} title="تحريك للأسفل" aria-label="تحريك للأسفل">↓</button>
                    <button type="button" className="danger" onClick={() => removeAt(i)} title="حذف الصورة" aria-label="حذف الصورة">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox >= 0 && images[lightbox] && (
        <div className="lightbox-overlay" role="dialog" aria-modal="true" aria-label="معاينة الصورة" onClick={() => setLightbox(-1)}>
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
            <button className="lightbox-close" onClick={() => setLightbox(-1)} aria-label="إغلاق"><X size={20} /></button>
            {images.length > 1 && (
              <button className="lightbox-nav lightbox-prev" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="السابق"><ChevronRight size={24} /></button>
            )}
            {previews[images[lightbox].id] ? (
              <img src={previews[images[lightbox].id]} alt={images[lightbox].caption || 'صورة المشروع'} onClick={(e) => e.stopPropagation()} />
            ) : (
              <div className="lightbox-missing">الصورة غير متاحة في هذا المتصفح</div>
            )}
            {images.length > 1 && (
              <button className="lightbox-nav lightbox-next" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="التالي"><ChevronLeft size={24} /></button>
            )}
            <div className="lightbox-caption">
              {images[lightbox].caption || `صورة ${lightbox + 1} من ${images.length}`}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
