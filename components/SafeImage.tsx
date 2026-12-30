'use client';

import React, { useState } from 'react';
import { Store } from 'lucide-react';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackColor?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackColor = '#7c3aed',
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-white/90 ${className}`}
        style={{
          background: `linear-gradient(135deg, ${fallbackColor} 0%, #1e1b4b 100%)`,
        }}
      >
        <Store className="h-8 w-8 opacity-80" />
        {fallbackLabel && (
          <span className="mt-1.5 max-w-[85%] truncate px-2 text-xs font-semibold tracking-wide opacity-90">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
