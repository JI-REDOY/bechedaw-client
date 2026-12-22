'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, ImagePlus, MapPin, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import { toBanglaDigits, translateCategory, translateCondition, translateLocation } from '@/lib/i18n';
import type { Category, Listing, ListingCondition } from '@/types';

interface ListingFormProps {
  mode: 'create' | 'edit';
  initialListing?: Listing;
}

export function ListingForm({ mode, initialListing }: ListingFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [categories, setCategories] = useState<Category[]>([]);

  const [title, setTitle] = useState(initialListing?.title || '');
  const [description, setDescription] = useState(initialListing?.description || '');
  const [categoryId, setCategoryId] = useState(
    initialListing
      ? typeof initialListing.categoryId === 'object'
        ? initialListing.categoryId._id
        : initialListing.categoryId
      : '',
  );
  const [condition, setCondition] = useState<ListingCondition>(initialListing?.condition || 'like-new');
  const [price, setPrice] = useState(initialListing ? String(initialListing.price) : '');
  const [location, setLocation] = useState(initialListing?.location || '');
  const [images, setImages] = useState<string[]>(initialListing?.images || []);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => {
        setCategories(res.data || []);
        if (!categoryId && res.data?.[0]?._id) {
          setCategoryId(res.data[0]._id);
        }
      })
      .catch(() => {});
  }, [categoryId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFileToServer(file, 'bechedaw/listings');
      setImages((prev) => [...prev.slice(0, 5), url]);
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed — add an image URL instead.');
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    const u = urlInput.trim();
    if (!u || !u.startsWith('http')) {
      toast.error('Please enter a valid image URL starting with http(s)://');
      return;
    }
    if (images.length >= 6) {
      toast.error('Maximum 6 images allowed.');
      return;
    }
    setImages((prev) => [...prev, u]);
    setUrlInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      toast.error('Please add at least one product image.');
      return;
    }
    if (Number(price) <= 0) {
      toast.error('Price must be greater than 0 BDT.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        categoryId,
        condition,
        price: Number(price),
        location: location.trim(),
        images,
      };

      if (mode === 'create') {
        await apiFetch('/listings', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Listing created and submitted for admin approval!');
      } else if (initialListing) {
        const updateRes = await apiFetch<{ success: boolean; message?: string }>(
          `/listings/${initialListing._id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        );
        toast.success(updateRes?.message || 'Listing updated successfully!');
      }
      router.push('/dashboard/seller/listings');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save listing');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryName =
    categories.find((c) => c._id === categoryId)?.name || 'Category';
  const numericPrice = Number(price) || 0;

  return (
    <form
      onSubmit={handleSubmit}
      className="grid w-full grid-cols-1 gap-4 lg:h-full lg:grid-cols-[1.32fr_0.68fr] lg:items-stretch"
    >
      {/* LEFT: Full-Width Structured Form Card */}
      <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Product Title *', 'পণ্যের শিরোনাম *')}
              </label>
              <input
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr('e.g., iPhone 13 128GB Midnight — 89% Battery', 'যেমন: iPhone 13 128GB — ৮৯% ব্যাটারি')}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm font-medium text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Category *', 'ক্যাটাগরি *')}
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id} className="bg-[var(--surface)] text-[var(--ink)]">
                    {translateCategory(c.name, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Condition *', 'অবস্থা *')}
              </label>
              <select
                required
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                <option value="new">{translateCondition('new', lang)}</option>
                <option value="like-new">{translateCondition('like-new', lang)}</option>
                <option value="used">{translateCondition('used', lang)}</option>
                <option value="refurbished">{translateCondition('refurbished', lang)}</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Price (৳) *', 'দাম (৳) *')}
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="25000"
                className="font-price mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm font-bold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
              {mode === 'edit' && (
                <p className="mt-1 text-[10.5px] font-semibold text-[var(--brand-text)]">
                  {tr(
                    'Lowering price sends Wishlist Price-Drop alerts automatically!',
                    'দাম কমালে উইশলিস্টে থাকা ক্রেতাদের অ্যালার্ট পাঠানো হবে!',
                  )}
                </p>
              )}
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Location *', 'অবস্থান *')}
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={tr('e.g., Dhanmondi, Dhaka', 'যেমন: ধানমন্ডি, ঢাকা')}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr('Description *', 'বিবরণ *')}
              </label>
              <textarea
                required
                minLength={15}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={tr(
                  'Include age, accessories, wear & tear, warranty, and pickup/delivery notes...',
                  'ব্যবহারের সময়, এক্সেসরিজ, ওয়ারেন্টি ও ডেলিভারি তথ্য লিখুন...',
                )}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            {/* Multi-image upload / URL */}
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {tr(`Product Images * (${images.length}/6)`, `পণ্যের ছবি * (${num(images.length)}/৬)`)}
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={tr('Paste image URL (https://...)', 'ছবির লিংক পেস্ট করুন (https://...)')}
                  className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
                <Button type="button" variant="secondary" size="md" onClick={addImageUrl}>
                  <ImagePlus className="h-4 w-4" /> {tr('Add URL', 'লিংক যোগ')}
                </Button>
                <label className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-4 text-xs font-bold text-[var(--ink)] hover:border-[var(--brand)]">
                  <Upload className="h-4 w-4 text-[var(--brand-text)]" />
                  {uploading ? tr('Uploading...', 'আপলোড হচ্ছে...') : tr('Upload', 'আপলোড')}
                  <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${
                        i === 0 ? 'border-[var(--brand)]' : 'border-[var(--border-soft)]'
                      }`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      {i === 0 && (
                        <span className="absolute bottom-1 left-1 rounded bg-[#0A1C18]/80 px-1.5 py-[1px] text-[9px] font-bold text-[#5CE0C1]">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Remove image"
                        className="absolute right-1 top-1 rounded-full bg-black/75 p-1 text-white opacity-90 hover:bg-[#B42318] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-text)]" />
            <span>
              {mode === 'create'
                ? tr('Moderated quickly by admin before going public.', 'প্রকাশের আগে অ্যাডমিন দ্রুত যাচাই করবেন।')
                : tr('Changes sync immediately across search.', 'পরিবর্তনগুলো সাথে সাথে সার্চে আপডেট হবে।')}
            </span>
          </div>
          <Button size="lg" type="submit" disabled={submitting}>
            <Save className="h-4 w-4" />
            {submitting
              ? tr('Saving...', 'সংরক্ষণ হচ্ছে...')
              : mode === 'create'
                ? tr('Publish for Approval', 'অনুমোদনের জন্য পাঠান')
                : tr('Update Listing', 'আপডেট করুন')}
          </Button>
        </div>
      </div>

      {/* RIGHT: LIVE Marketplace Card Preview */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--brand-text)]">
            {tr('Live Card Preview', 'লাইভ কার্ড প্রিভিউ')}
          </span>
          <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-text)]">
            {tr('Marketplace View', 'মার্কেটপ্লেস ভিউ')}
          </span>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-soft)]">
            {images[0] ? (
              <img src={images[0]} alt="Preview" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1.5 text-[var(--subtle)]">
                <ImagePlus className="h-8 w-8 opacity-60" />
                <span className="text-xs font-semibold">
                  {tr('Add a photo to preview', 'প্রিভিউ দেখতে ছবি যোগ করুন')}
                </span>
              </div>
            )}
            <span className="absolute left-2.5 top-2.5 rounded-full bg-[var(--glass)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--ink)] backdrop-blur-md">
              {translateCondition(condition, lang)}
            </span>
          </div>

          <div className="p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-price text-lg font-extrabold text-[var(--ink)]">
                {numericPrice > 0 ? formatPrice(numericPrice) : formatPrice(0)}
              </span>
              <span className="truncate text-[11px] font-bold text-[var(--brand-text)]">
                {translateCategory(selectedCategoryName, lang)}
              </span>
            </div>
            <div className="mt-1 truncate text-sm font-bold text-[var(--ink)]">
              {title.trim() || tr('Your product title appears here', 'আপনার পণ্যের শিরোনাম এখানে দেখাবে')}
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
              {description.trim() ||
                tr(
                  'Write a clear honest description of condition, age, and accessories.',
                  'পণ্যের অবস্থা, বয়স ও এক্সেসরিজ সম্পর্কে পরিষ্কার তথ্য লিখুন।',
                )}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-soft)] pt-2.5 text-[11px] text-[var(--muted)]">
              <span className="flex items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-[var(--brand-text)]" />
                {location.trim() ? translateLocation(location.trim(), lang) : tr('City, Area', 'শহর, এলাকা')}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[var(--brand-text)]">
                <BadgeCheck className="h-3.5 w-3.5" /> {tr('Verified', 'ভেরিফায়েড')}
              </span>
            </div>
          </div>
        </div>

        {/* Helpful Seller Tips Panel */}
        <div className="panel-forest mt-auto rounded-2xl p-4 text-white">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#F6CA70]">
            {tr('Listing Checklist', 'লিস্টিং চেকলিস্ট')}
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-[#A9C4BC]">
            <li className={images.length > 0 ? 'font-semibold text-[#5CE0C1]' : ''}>
              {images.length > 0 ? '✓' : '○'}{' '}
              {tr(`Bright cover photo uploaded (${images.length}/6)`, `পরিষ্কার ছবি আপলোড (${num(images.length)}/৬)`)}
            </li>
            <li className={title.trim().length >= 4 ? 'font-semibold text-[#5CE0C1]' : ''}>
              {title.trim().length >= 4 ? '✓' : '○'}{' '}
              {tr('Clear title with model & specs', 'মডেল ও তথ্যসহ শিরোনাম')}
            </li>
            <li className={numericPrice > 0 ? 'font-semibold text-[#5CE0C1]' : ''}>
              {numericPrice > 0 ? '✓' : '○'}{' '}
              {tr('Realistic price set', 'সঠিক দাম নির্ধারণ')}
            </li>
            <li className={description.trim().length >= 15 ? 'font-semibold text-[#5CE0C1]' : ''}>
              {description.trim().length >= 15 ? '✓' : '○'}{' '}
              {tr('Honest condition description (15+ chars)', 'পণ্যের অবস্থা বিস্তারিত (১৫+ অক্ষর)')}
            </li>
          </ul>
          <div className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-[#A9C4BC]">
            {tr('Posting as', 'পোস্ট হচ্ছে:')} <strong className="text-white">{user?.businessName || user?.name}</strong>
          </div>
        </div>
      </div>
    </form>
  );
}
