'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Heart,
  Bookmark,
  Eye,
  ExternalLink,
  BadgeCheck,
  Package,
  Sparkles,
} from 'lucide-react';
import type { StoreWithMeta } from '@/lib/types';
import { formatStoreUrl } from '@/lib/constants';
import { SafeImage } from './SafeImage';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';

interface StoreCardProps {
  store: StoreWithMeta;
  onMutate?: (updated: Partial<StoreWithMeta> & { id: string }) => void;
}

export function StoreCard({ store, onMutate }: StoreCardProps) {
  const { user, refreshAuth } = useAuth();
  const { toast } = useToast();
  const [liked, setLiked] = useState(Boolean(store.isLiked));
  const [likesCount, setLikesCount] = useState(store.likesCount || 0);
  const [bookmarked, setBookmarked] = useState(Boolean(store.isBookmarked));
  const [bookmarksCount, setBookmarksCount] = useState(store.bookmarksCount || 0);
  const [busyLike, setBusyLike] = useState(false);
  const [busyBookmark, setBusyBookmark] = useState(false);

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to like stores.', 'info');
      return;
    }
    if (busyLike) return;
    setBusyLike(true);
    try {
      const res = await fetch(`/api/stores/${store.id}/like`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update like', 'error');
        return;
      }
      setLiked(data.liked);
      setLikesCount(data.likesCount);
      onMutate?.({ id: store.id, isLiked: data.liked, likesCount: data.likesCount });
      refreshAuth();
    } finally {
      setBusyLike(false);
    }
  };

  const handleToggleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) {
      toast('Please log in to bookmark stores.', 'info');
      return;
    }
    if (busyBookmark) return;
    setBusyBookmark(true);
    try {
      const res = await fetch(`/api/stores/${store.id}/bookmark`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update bookmark', 'error');
        return;
      }
      setBookmarked(data.bookmarked);
      setBookmarksCount(data.bookmarksCount);
      toast(data.bookmarked ? `Bookmarked ${store.storeName}` : 'Removed bookmark', 'success');
      onMutate?.({ id: store.id, isBookmarked: data.bookmarked, bookmarksCount: data.bookmarksCount });
      refreshAuth();
    } finally {
      setBusyBookmark(false);
    }
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-dz-border bg-dz-surface shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-dz-border-strong hover:shadow-xl">
      {/* Banner */}
      <Link href={`/store/${store.subdomain}`} className="relative block h-44 overflow-hidden bg-dz-elevated">
        <SafeImage
          src={store.heroImage}
          alt={store.storeName}
          fallbackLabel={store.storeName}
          fallbackColor={store.themeColor}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

        {/* Top badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {store.isFeatured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-black shadow">
                <Sparkles className="h-3 w-3 text-sky-500" />
                Featured
              </span>
            )}
            <span className="rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur">
              {store.category}
            </span>
          </div>
          <span
            className="h-3.5 w-3.5 rounded-full border-2 border-white shadow"
            style={{ backgroundColor: store.themeColor }}
            title={`Theme color ${store.themeColor}`}
          />
        </div>

        {/* Bottom overlay with store URL */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {store.logoUrl ? (
              <img
                src={store.logoUrl}
                alt=""
                className="h-10 w-10 rounded-xl border-2 border-white bg-white object-cover shadow"
              />
            ) : (
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white text-sm font-extrabold text-white shadow"
                style={{ backgroundColor: store.themeColor }}
              >
                {store.storeName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h3 className="truncate text-base font-bold text-white drop-shadow">{store.storeName}</h3>
                {store.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" />}
              </div>
              <p className="truncate font-mono text-[11px] text-white/85">{formatStoreUrl(store.subdomain)}</p>
            </div>
          </div>
        </div>
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm text-dz-muted">
          {store.tagline || store.description || 'Explore this store hosted on Devzard.'}
        </p>

        <div className="mt-3 flex items-center justify-between text-xs text-dz-dim">
          <span className="flex items-center gap-1">
            <Package className="h-3.5 w-3.5" />
            {store.productsCount} products
          </span>
          <span className="flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {store.views.toLocaleString()} views
          </span>
          <span className="rounded-md border border-dz-border bg-dz-elevated px-2 py-0.5 font-medium capitalize text-dz-muted">
            {store.template}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center justify-between border-t border-dz-border pt-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleLike}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                liked
                  ? 'bg-rose-500/15 text-rose-500'
                  : 'bg-dz-elevated text-dz-muted hover:bg-rose-500/15 hover:text-rose-500'
              }`}
              title={liked ? 'Unlike store' : 'Like store'}
            >
              <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
              {likesCount}
            </button>
            <button
              onClick={handleToggleBookmark}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                bookmarked
                  ? 'bg-sky-500/15 text-sky-500'
                  : 'bg-dz-elevated text-dz-muted hover:bg-sky-500/15 hover:text-sky-500'
              }`}
              title={bookmarked ? 'Remove bookmark' : 'Bookmark store'}
            >
              <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              {bookmarksCount}
            </button>
          </div>

          <Link
            href={`/store/${store.subdomain}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-dz-accent px-3 py-1.5 text-xs font-semibold text-dz-accent-fg transition hover:bg-dz-accent-hover"
          >
            Visit Store
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
