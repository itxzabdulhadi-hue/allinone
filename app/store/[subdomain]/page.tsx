'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Store, ArrowLeft, Settings, Loader2 } from 'lucide-react';
import { StorefrontRenderer } from '@/components/storefront/StorefrontRenderer';
import type { Ad, Product, StoreWithMeta, TemplateRecord } from '@/lib/types';

export default function PublicStorePage({ params }: { params: { subdomain: string } }) {
  const [store, setStore] = useState<StoreWithMeta | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [templateRecord, setTemplateRecord] = useState<TemplateRecord | null>(null);
  const [isOwnerOrAdmin, setIsOwnerOrAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/store/${encodeURIComponent(params.subdomain)}`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Store not found.');
          return;
        }
        setStore(data.store);
        setProducts(data.products || []);
        setAds(data.ads || []);
        setTemplateRecord(data.templateRecord || null);
        setIsOwnerOrAdmin(Boolean(data.isOwnerOrAdmin));
      })
      .catch(() => setError('Could not load store.'))
      .finally(() => setLoading(false));
  }, [params.subdomain]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dz-bg text-dz-muted">
        <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
        <p className="mt-3 text-sm font-medium">Loading storefront...</p>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-dz-bg px-4 text-center">
        <div className="card-surface max-w-md p-8">
          <Store className="mx-auto h-12 w-12 text-dz-dim" />
          <h1 className="mt-4 text-xl font-extrabold text-dz-text">Store Unavailable</h1>
          <p className="mt-2 text-sm text-dz-muted">{error || 'We could not find a store at this address.'}</p>
          <Link href="/" className="btn-primary mt-6">
            <ArrowLeft className="h-4 w-4" /> Back to Devzard Explore
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Subtle owner/admin bar — ONLY visible to the store owner or Devzard admin! */}
      {isOwnerOrAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-black px-4 py-2 text-xs text-white">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>
              Viewing your store as <strong>Owner / Admin</strong>
              {!store.isLive && (
                <span className="ml-2 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-black">
                  DRAFT
                </span>
              )}
              {store.isSuspended && (
                <span className="ml-2 rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  SUSPENDED
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/merchant?storeId=${store.id}`}
              className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 font-bold text-black hover:bg-sky-400"
            >
              <Settings className="h-3.5 w-3.5" /> Open Private Editor
            </Link>
            <Link href="/" className="rounded-lg bg-white/10 px-2.5 py-1 font-medium text-white hover:bg-white/20">
              Devzard Home
            </Link>
          </div>
        </div>
      )}

      <StorefrontRenderer
        store={store}
        products={products}
        ads={ads}
        templateRecord={templateRecord}
        initialLiked={Boolean(store.isLiked)}
        initialBookmarked={Boolean(store.isBookmarked)}
      />
    </div>
  );
}
