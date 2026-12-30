'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { APP_THEMES, useTheme } from './ThemeProvider';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';
import type { AppTheme } from '@/lib/types';

export function ThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const { user, setUser } = useAuth();
  const { toast } = useToast();

  const handleSelect = async (next: AppTheme, label: string) => {
    await setTheme(next, Boolean(user));
    if (user) {
      setUser({ ...user, preferredTheme: next });
    }
    toast(`Theme switched to ${label}`, 'success');
  };

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1 rounded-xl border border-dz-border bg-dz-elevated p-1">
        {APP_THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleSelect(t.id, t.name)}
              title={`${t.name} theme`}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                active
                  ? 'bg-dz-accent text-dz-accent-fg shadow-sm'
                  : 'text-dz-muted hover:text-dz-text'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ backgroundColor: t.previewBg }}
              />
              <span className="hidden lg:inline">{t.name}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {APP_THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => handleSelect(t.id, t.name)}
            className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 text-left transition ${
              active
                ? 'border-sky-500 ring-2 ring-sky-500/25 shadow-md'
                : 'border-dz-border hover:border-dz-border-strong'
            }`}
            style={{ backgroundColor: t.previewBg }}
          >
            {/* Mini UI Preview */}
            <div className="p-3">
              <div
                className="flex items-center justify-between rounded-lg border px-2 py-1.5"
                style={{ backgroundColor: t.previewSurface, borderColor: t.previewBorder }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white border border-black/20" />
                  <span className="h-1.5 w-8 rounded-full opacity-80" style={{ backgroundColor: t.previewText }} />
                </div>
                <span className="h-2 w-4 rounded-full bg-sky-500" />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <div
                  className="h-8 rounded-lg border"
                  style={{ backgroundColor: t.previewSurface, borderColor: t.previewBorder }}
                />
                <div
                  className="h-8 rounded-lg border"
                  style={{ backgroundColor: t.previewSurface, borderColor: t.previewBorder }}
                />
              </div>
            </div>

            {/* Label Footer */}
            <div
              className="flex items-center justify-between border-t px-3.5 py-2.5"
              style={{
                borderColor: t.previewBorder,
                backgroundColor: t.previewSurface,
                color: t.previewText,
              }}
            >
              <div>
                <p className="text-sm font-extrabold">{t.name}</p>
                <p className="text-[11px] opacity-70">{t.tagline}</p>
              </div>
              {active && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500 text-white shadow">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
