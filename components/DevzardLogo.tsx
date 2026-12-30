'use client';

import React from 'react';

interface DevzardLogoProps {
  variant?: 'mark' | 'full';
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function DevzardLogo({ variant = 'mark', className = '', size = 'md' }: DevzardLogoProps) {
  if (variant === 'full') {
    const heightCls =
      size === 'sm' ? 'h-12' : size === 'lg' ? 'h-24' : size === 'xl' ? 'h-28' : 'h-16';
    return (
    <div
      className={`dz-logo-plate inline-flex items-center justify-center rounded-2xl border border-dz-border p-2.5 shadow-sm ${className}`}
    >
        <img
          src="/images/devzard-logo-full.png"
          alt="Devzard"
          className={`${heightCls} w-auto object-contain`}
        />
      </div>
    );
  }

  const dim =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : size === 'xl' ? 'h-14 w-14' : 'h-9 w-9';

  return (
    <div
      className={`dz-logo-plate inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 p-0.5 shadow-sm ${dim} ${className}`}
    >
      <img
        src="/images/devzard-mark.png"
        alt="Devzard Logo"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
