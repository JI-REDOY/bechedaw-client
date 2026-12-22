'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Edit, ImagePlus, Link2, Plus, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';
import type { Category } from '@/types';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AdminCategoriesPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Category[] }>('/categories?all=true');
      setCategories(res.data || []);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const applySelectedFile = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error(
        tr('Please pick a JPG, PNG, or WebP image.', 'অনুগ্রহ করে JPG, PNG বা WebP ছবি নির্বাচন করুন।'),
      );
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(tr('Image must be 5MB or smaller.', 'ছবির আকার ৫MB বা তার কম হতে হবে।'));
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setImage('');
    setShowUrlInput(false);
  };

  const clearCoverImage = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview('');
    setImage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startEdit = (cat: Category) => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setImage(cat.image || '');
    setImageFile(null);
    setImagePreview('');
    setShowUrlInput(false);
    setIsActive(cat.isActive);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    if (imagePreview && imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setEditing(null);
    setName('');
    setDescription('');
    setImage('');
    setImageFile(null);
    setImagePreview('');
    setShowUrlInput(false);
    setIsActive(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let finalImageUrl = image.trim();
      if (imageFile) {
        setUploading(true);
        try {
          finalImageUrl = await uploadFileToServer(imageFile, 'bechedaw/categories');
        } finally {
          setUploading(false);
        }
      }
      const payload = { name, description, image: finalImageUrl, isActive };
      if (editing) {
        await apiFetch(`/categories/${editing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast.success(tr('Category updated.', 'ক্যাটাগরি আপডেট হয়েছে।'));
      } else {
        await apiFetch('/categories', { method: 'POST', body: JSON.stringify(payload) });
        toast.success(tr('Category created.', 'নতুন ক্যাটাগরি তৈরি হয়েছে।'));
      }
      resetForm();
      void loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Save failed', 'সেভ করা যায়নি'));
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const displayImage = imagePreview || image.trim();

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/categories/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Category deleted.');
      setDeleteTarget(null);
      void loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cannot delete category');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Categories', 'ক্যাটাগরি পরিচালনা')}
      subtitle={tr(
        'Full category CRUD — categories with existing listings cannot be deleted',
        'নতুন ক্যাটাগরি তৈরি বা এডিট করুন — পণ্যযুক্ত ক্যাটাগরি মুছা যায় না',
      )}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_1fr]">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="h-fit space-y-3.5 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]"
        >
          <h2 className="font-display text-base font-extrabold text-[var(--ink)]">
            {editing ? tr(`Edit: ${editing.name}`, `এডিট: ${translateCategory(editing.name, lang)}`) : tr('Create Category', 'নতুন ক্যাটাগরি')}
          </h2>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Category Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Musical Instruments"
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Cover Image', 'কভার ছবি')}
              </label>
              <button
                type="button"
                onClick={() => setShowUrlInput((s) => !s)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-soft)]"
              >
                <Link2 className="h-3 w-3" />
                {showUrlInput ? tr('Hide URL', 'লিংক লুকান') : tr('or paste URL', 'বা লিংক দিন')}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => applySelectedFile(e.target.files?.[0])}
              className="hidden"
              aria-label="Upload category cover image"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                applySelectedFile(e.dataTransfer.files?.[0]);
              }}
              className={`mt-1.5 overflow-hidden rounded-2xl border-[1.5px] border-dashed transition ${
                dragActive
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)]/70'
                  : 'border-[var(--border)] bg-[var(--band)]/75 hover:border-[var(--brand)]/60'
              }`}
            >
              {displayImage ? (
                <div className="relative">
                  <img
                    src={displayImage}
                    alt="Preview"
                    className="h-32 w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 via-black/35 to-transparent p-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[10.5px] font-bold text-[#102521] shadow-xs transition hover:bg-white"
                    >
                      <Upload className="h-3 w-3 text-[#136656]" />
                      {tr('Change photo', 'ছবি পাল্টান')}
                    </button>
                    <button
                      type="button"
                      onClick={clearCoverImage}
                      aria-label="Remove cover image"
                      className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#D92D20] text-white shadow-sm transition hover:opacity-90"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 px-4 py-5 text-center transition hover:bg-[var(--brand-soft)]/35"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--brand-text)] shadow-xs ring-1 ring-[var(--border)]">
                    <ImagePlus className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold text-[var(--ink)]">
                    {tr('Upload from device', 'ডিভাইস থেকে ছবি আপলোড করুন')}
                  </span>
                  <span className="text-[10.5px] text-[var(--subtle)]">
                    {tr('Drag & drop or click · JPG, PNG, WebP (max 5MB)', 'টেনে ছাড়ুন বা ক্লিক করুন · JPG, PNG, WebP (সর্বোচ্চ ৫MB)')}
                  </span>
                </button>
              )}
            </div>

            {imageFile && (
              <p className="mt-1 truncate text-[10.5px] font-semibold text-[var(--brand-text)]">
                {imageFile.name} · {(imageFile.size / 1024).toFixed(0)} KB
              </p>
            )}

            {showUrlInput && (
              <input
                type="url"
                value={image}
                onChange={(e) => {
                  if (imagePreview && imagePreview.startsWith('blob:')) {
                    URL.revokeObjectURL(imagePreview);
                  }
                  setImageFile(null);
                  setImagePreview('');
                  setImage(e.target.value);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                placeholder="https://images.unsplash.com/..."
                className="mt-2 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            )}
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[var(--brand)]"
            />
            {tr('Active on public marketplace', 'মার্কেটপ্লেসে সক্রিয় রাখুন')}
          </label>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving} className="flex-1">
              <Plus className="h-4 w-4" />
              {uploading
                ? tr('Uploading image...', 'ছবি আপলোড হচ্ছে...')
                : saving
                  ? tr('Saving...', 'সেভ হচ্ছে...')
                  : editing
                    ? tr('Update Category', 'আপডেট করুন')
                    : tr('Add Category', 'ক্যাটাগরি যুক্ত করুন')}
            </Button>
            {editing && (
              <Button type="button" variant="secondary" onClick={resetForm}>
                {tr('Cancel', 'বাতিল')}
              </Button>
            )}
          </div>
        </form>

        {/* Table */}
        <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">Loading categories...</div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {categories.map((c) => (
                  <div key={c._id} className="flex items-center justify-between gap-3 p-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      {c.image && (
                        <img
                          src={c.image}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-xl border border-[var(--border-soft)] object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[var(--ink)]">
                          {translateCategory(c.name, lang)}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span className="font-bold text-[var(--brand-text)]">
                            {num(c.listingCount ?? 0)} {tr('items', 'টি')}
                          </span>
                          {c.isActive ? (
                            <Badge tone="success">{tr('ACTIVE', 'সক্রিয়')}</Badge>
                          ) : (
                            <Badge tone="neutral">{tr('INACTIVE', 'নিষ্ক্রিয়')}</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button variant="secondary" size="sm" onClick={() => startEdit(c)}>
                        <Edit className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="dangerOutline" size="sm" onClick={() => setDeleteTarget(c)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[540px] text-left text-sm tabular-nums">
                <thead className="border-b border-[var(--border-soft)] bg-[var(--surface-soft)] text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3">{tr('Category', 'ক্যাটাগরি')}</th>
                    <th className="px-4 py-3">{tr('Listings', 'পণ্য')}</th>
                    <th className="px-4 py-3">{tr('Status', 'অবস্থা')}</th>
                    <th className="px-4 py-3 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {categories.map((c) => (
                    <tr key={c._id} className="transition-colors hover:bg-[var(--surface-soft)]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {c.image && (
                            <img
                              src={c.image}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border-soft)] object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--ink)]">{translateCategory(c.name, lang)}</div>
                            <div className="line-clamp-1 text-xs text-[var(--muted)]">
                              {c.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-[var(--brand-text)]">
                        {num(c.listingCount ?? 0)}
                      </td>
                      <td className="px-4 py-3">
                        {c.isActive ? (
                          <Badge tone="success">{tr('ACTIVE', 'সক্রিয়')}</Badge>
                        ) : (
                          <Badge tone="neutral">{tr('INACTIVE', 'নিষ্ক্রিয়')}</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="secondary" size="sm" onClick={() => startEdit(c)}>
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Categories with attached listings are protected and cannot be deleted."
        confirmLabel="Delete Category"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
