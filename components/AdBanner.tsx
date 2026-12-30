'use client';

import React from 'react';
import { ArrowRight, Megaphone } from 'lucide-react';
import type { Ad } from '@/lib/types';

export function AdBanner({ ad, compact = false }: { ad: Ad; compact?: boolean }) {
  const handleClick = () => {
    fetch(`/api/ads/${ad.id}/click`, { method: 'POST' }).catch(() => {});
  };

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-zinc-700/60 bg-gradient-to-r from-black via-zinc-900 to-zinc-800 text-white shadow-sm ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      {ad.imageUrl && (
        <img
          src={ad.imageUrl}
          alt={ad.title}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 grayscale transition duration-500 group-hover:scale-105 group-hover:opacity-25 group-hover:grayscale-0"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      )}
      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-sky-400 backdrop-blur">
            <Megaphone className="h-3 w-3" />
            {ad.badgeText || 'Sponsored'}
          </div>
          <h3 className={`font-bold leading-snug text-white ${compact ? 'text-base' : 'text-lg sm:text-xl'}`}>
            {ad.title}
          </h3>
          {ad.description && (
            <p className={`max-w-2xl text-zinc-300 ${compact ? 'text-xs' : 'text-sm'}`}>{ad.description}</p>
          )}
        </div>
        <a
          href={ad.linkUrl || '#'}
          onClick={handleClick}
          target={ad.linkUrl?.startsWith('http') ? '_blank' : undefined}
          rel={ad.linkUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-bold text-black shadow transition hover:bg-sky-400 hover:text-black"
        >
          {ad.ctaText || 'Learn More'}
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
