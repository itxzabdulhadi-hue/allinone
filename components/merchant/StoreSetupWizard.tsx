'use client';

import React, { useEffect, useState } from 'react';
import { Check, Globe, Loader2, Sparkles, AlertCircle, Rocket } from 'lucide-react';
import { TEMPLATES as DEFAULT_TEMPLATES } from '@/lib/templates';
import { ROOT_DOMAIN, STORE_CATEGORIES } from '@/lib/constants';
import { sanitizeSubdomain } from '@/lib/security';
import { useToast } from '@/components/ToastProvider';
import type { Product, Store, TemplateId, TemplateRecord } from '@/lib/types';

interface StoreSetupWizardProps {
  initialTemplate?: string;
  onCreated: (store: Store, products: Product[]) => void;
}

export function StoreSetupWizard({ initialTemplate, onCreated }: StoreSetupWizardProps) {
  const { toast } = useToast();
  const [availableTemplates, setAvailableTemplates] = useState<TemplateRecord[]>(DEFAULT_TEMPLATES);
  const [template, setTemplate] = useState<TemplateId>(initialTemplate || 'dijla');

  useEffect(() => {
    fetch('/api/templates', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.templates) && d.templates.length > 0) {
          setAvailableTemplates(d.templates);
          if (!initialTemplate || !d.templates.some((t: TemplateRecord) => t.id === initialTemplate)) {
            setTemplate(d.templates[0].id);
          }
        }
      })
      .catch(() => {});
  }, [initialTemplate]);
  const [storeName, setStoreName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [subdomainTouched, setSubdomainTouched] = useState(false);
  const [category, setCategory] = useState('Fashion');
  const [tagline, setTagline] = useState('');
  const [checkingSub, setCheckingSub] = useState(false);
  const [subStatus, setSubStatus] = useState<{ available: boolean; reason: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!subdomainTouched && storeName) {
      setSubdomain(sanitizeSubdomain(storeName));
    }
  }, [storeName, subdomainTouched]);

  useEffect(() => {
    const clean = sanitizeSubdomain(subdomain);
    if (!clean || clean.length < 3) {
      setSubStatus(clean ? { available: false, reason: 'Minimum 3 characters required.' } : null);
      return;
    }
    const timer = setTimeout(async () => {
      setCheckingSub(true);
      try {
        const res = await fetch(`/api/stores/check-subdomain?subdomain=${encodeURIComponent(clean)}`);
        const data = await res.json();
        setSubStatus({ available: Boolean(data.available), reason: data.reason || '' });
      } finally {
        setCheckingSub(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [subdomain]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!subStatus?.available) {
      setError(subStatus?.reason || 'Please choose an available subdomain.');
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName,
          subdomain: sanitizeSubdomain(subdomain),
          template,
          category,
          tagline,
          isLive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create store.');
        return;
      }
      toast('Your store is live! Opening the Merchant Admin Editor...', 'success');
      onCreated(data.store, data.products || []);
    } catch {
      setError('Network error while creating store.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="dz-hero-bg rounded-3xl border border-zinc-800 p-6 text-white sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400 px-3 py-1 text-[11px] font-extrabold text-black">
          <Sparkles className="h-3.5 w-3.5" /> 1 FREE STORE SLOT UNLOCKED
        </span>
        <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">Launch Your Free Devzard Store</h1>
        <p className="mt-1 text-sm text-zinc-300">
          Pick a template, name your shop, and claim your free <code className="font-mono">*.{ROOT_DOMAIN}</code>{' '}
          address. You can edit everything anytime in your private Merchant Admin Dashboard.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface space-y-7 p-6 sm:p-8">
        {/* Step 1: Template */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-dz-dim">1. Choose a Template</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {availableTemplates.map((tpl) => {
              const selected = template === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplate(tpl.id)}
                  className={`relative rounded-2xl border p-4 text-left transition ${
                    selected
                      ? 'border-sky-500 bg-dz-elevated ring-2 ring-sky-500/20'
                      : 'border-dz-border bg-dz-surface hover:border-dz-border-strong'
                  }`}
                >
                  <div className={`relative mb-3 h-16 overflow-hidden rounded-xl bg-gradient-to-br ${tpl.previewGradient}`}>
                    {tpl.previewImage && (
                      <img src={tpl.previewImage} alt="" className="h-full w-full object-cover opacity-70" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-dz-text">{tpl.name}</span>
                    {selected && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-dz-muted">{tpl.tagline}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Store Details */}
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-dz-dim">2. Store Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-dz-muted">Store Name *</label>
              <input
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g. Urban Threads"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-dz-muted">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
                {STORE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-dz-muted">Short Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Premium everyday essentials delivered fast"
              className="input-field"
            />
          </div>
        </div>

        {/* Step 3: Domain */}
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-dz-dim">
            3. Select Your Free Domain
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 overflow-hidden rounded-xl border border-dz-border-strong bg-dz-surface focus-within:border-sky-500">
              <div className="flex items-center pl-3 text-dz-dim">
                <Globe className="h-4 w-4" />
              </div>
              <input
                required
                value={subdomain}
                onChange={(e) => {
                  setSubdomainTouched(true);
                  setSubdomain(sanitizeSubdomain(e.target.value));
                }}
                placeholder="example"
                className="w-full bg-transparent px-2.5 py-2.5 font-mono text-sm text-dz-text outline-none"
              />
              <span className="flex items-center border-l border-dz-border bg-dz-elevated px-3.5 font-mono text-xs font-semibold text-dz-muted">
                .{ROOT_DOMAIN}
              </span>
            </div>
          </div>
          <div className="min-h-[1.25rem] text-xs">
            {checkingSub ? (
              <span className="inline-flex items-center gap-1 text-dz-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking availability...
              </span>
            ) : subStatus ? (
              <span className={subStatus.available ? 'font-semibold text-emerald-500' : 'font-semibold text-rose-500'}>
                {subStatus.available
                  ? `✓ ${sanitizeSubdomain(subdomain)}.${ROOT_DOMAIN} is available!`
                  : `✕ ${subStatus.reason}`}
              </span>
            ) : null}
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-500">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end border-t border-dz-border pt-5">
          <button type="submit" disabled={creating} className="btn-primary px-6 py-3">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            Create &amp; Launch Store
          </button>
        </div>
      </form>
    </div>
  );
}
