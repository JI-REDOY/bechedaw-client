'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImagePlus, Save, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import type { Category, Listing, ListingCondition } from '@/types';

interface ListingFormProps {
  mode: 'create' | 'edit';
  initialListing?: Listing;
}

export function ListingForm({ mode, initialListing }: ListingFormProps) {
  const router = useRouter();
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
      setImages((prev) => [...prev, url]);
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
        await apiFetch(`/listings/${initialListing._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast.success('Listing updated successfully!');
      }
      router.push('/dashboard/seller/listings');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-[var(--muted)]">Product Title *</label>
          <input
            required
            minLength={4}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., iPhone 13 128GB Midnight — 89% Battery"
            className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-[var(--muted)]">Category *</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-[var(--muted)]">Condition *</label>
          <select
            required
            value={condition}
            onChange={(e) => setCondition(e.target.value as ListingCondition)}
            className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
          >
            <option value="new">New</option>
            <option value="like-new">Like New</option>
            <option value="used">Used</option>
            <option value="refurbished">Refurbished</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-bold text-[var(--muted)]">Price (BDT ৳) *</label>
          <input
            type="number"
            required
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="25000"
            className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm tabular-nums focus:border-[var(--brand)] focus:outline-none"
          />
          {mode === 'edit' && (
            <p className="mt-1 text-[11px] text-[var(--brand-text)]">
              Tip: Lowering price automatically sends Wishlist Price-Drop alerts to saved buyers!
            </p>
          )}
        </div>

        <div>
          <label className="text-xs font-bold text-[var(--muted)]">Location *</label>
          <input
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., Dhanmondi, Dhaka"
            className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-[var(--muted)]">Description *</label>
          <textarea
            required
            minLength={15}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include age, accessories, wear & tear, warranty, and pickup/delivery notes..."
            className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
          />
        </div>

        {/* Multi-image upload / URL */}
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-[var(--muted)]">
            Product Images * ({images.length}/6)
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste image URL (https://...)"
              className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
            <Button type="button" variant="secondary" onClick={addImageUrl}>
              <ImagePlus className="h-4 w-4" /> Add URL
            </Button>
            <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold hover:bg-[var(--surface-soft)]">
              <Upload className="h-4 w-4 text-[var(--brand-text)]" />
              {uploading ? 'Uploading...' : 'Upload'}
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
              {images.map((img, i) => (
                <div
                  key={i}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--border)]"
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute right-1 top-1 rounded-md bg-black/70 p-1 text-white opacity-90 hover:bg-[#B42318] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Button size="lg" type="submit" disabled={submitting}>
        <Save className="h-4 w-4" />
        {submitting
          ? 'Saving...'
          : mode === 'create'
            ? 'Publish for Admin Approval'
            : 'Update Listing'}
      </Button>
    </form>
  );
}
