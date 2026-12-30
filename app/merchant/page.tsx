'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LayoutDashboard,
  Palette,
  Package,
  ShoppingBag,
  Globe,
  ExternalLink,
  Save,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Eye,
  Heart,
  Bookmark,
  DollarSign,
  Copy,
  CheckCircle2,
  Monitor,
  Smartphone,
  Lock,
  Sparkles,
  Sun,
  Moon,
  X,
  Megaphone,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { StoreSetupWizard } from '@/components/merchant/StoreSetupWizard';
import { StorefrontRenderer } from '@/components/storefront/StorefrontRenderer';
import { ImageUploadInput } from '@/components/ImageUploadInput';
import { SafeImage } from '@/components/SafeImage';
import { CURRENCIES, ROOT_DOMAIN, STORE_CATEGORIES, formatPrice, formatStoreUrl } from '@/lib/constants';
import { COLOR_PALETTES, TEMPLATES as DEFAULT_TEMPLATES } from '@/lib/templates';
import { sanitizeSubdomain } from '@/lib/security';
import type { Ad, Order, OrderStatus, Product, Store, TemplateRecord } from '@/lib/types';

type MerchantTab = 'overview' | 'editor' | 'products' | 'orders' | 'domain';

const EMPTY_PRODUCT = {
  name: '',
  price: 1999,
  oldPrice: 0,
  category: 'General',
  stock: 20,
  badge: '',
  imageUrl: '',
  description: '',
};

function MerchantDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, refreshAuth } = useAuth();
  const { toast } = useToast();

  const storeIdParam = searchParams.get('storeId');
  const templateParam = searchParams.get('template') || undefined;

  const [loading, setLoading] = useState(true);
  const [store, setStore] = useState<Store | null>(null);
  const [draft, setDraft] = useState<Store | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [templateRecord, setTemplateRecord] = useState<TemplateRecord | null>(null);
  const [availableTemplates, setAvailableTemplates] = useState<TemplateRecord[]>(DEFAULT_TEMPLATES);
  const [tab, setTab] = useState<MerchantTab>('overview');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);

  // Product modal
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);

  // Domain tab
  const [domainInput, setDomainInput] = useState('');
  const [domainStatus, setDomainStatus] = useState<{ available: boolean; reason: string } | null>(null);
  const [checkingDomain, setCheckingDomain] = useState(false);
  const [savingDomain, setSavingDomain] = useState(false);

  useEffect(() => {
    fetch('/api/templates', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.templates) && d.templates.length > 0) {
          setAvailableTemplates(d.templates);
        }
      })
      .catch(() => {});
  }, []);

  const loadMine = useCallback(async () => {
    setLoading(true);
    try {
      const q = storeIdParam ? `?storeId=${encodeURIComponent(storeIdParam)}` : '';
      const res = await fetch(`/api/stores/mine${q}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not load merchant dashboard.', 'error');
        return;
      }
      setStore(data.store);
      setDraft(data.store);
      setProducts(data.products || []);
      setOrders(data.orders || []);
      setAds(data.ads || []);
      setTemplateRecord(data.templateRecord || null);
      if (data.store) setDomainInput(data.store.subdomain);
    } finally {
      setLoading(false);
    }
  }, [storeIdParam, toast]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
      return;
    }
    if (!authLoading && user && (user.isMerchant || user.role === 'admin')) {
      loadMine();
    } else if (!authLoading && user) {
      setLoading(false);
    }
  }, [authLoading, user, router, loadMine]);

  useEffect(() => {
    if (!store || !domainInput || domainInput === store.subdomain) {
      setDomainStatus(null);
      return;
    }
    const clean = sanitizeSubdomain(domainInput);
    const t = setTimeout(async () => {
      setCheckingDomain(true);
      try {
        const res = await fetch(
          `/api/stores/check-subdomain?subdomain=${encodeURIComponent(clean)}&excludeId=${encodeURIComponent(store.id)}`
        );
        const data = await res.json();
        setDomainStatus({ available: Boolean(data.available), reason: data.reason || '' });
      } finally {
        setCheckingDomain(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [domainInput, store]);

  const handleSaveStore = async (overrides?: Partial<Store>) => {
    if (!draft || !store) return;
    setSaving(true);
    try {
      const payload = { ...draft, ...overrides };
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save changes.', 'error');
        return;
      }
      setStore(data.store);
      setDraft(data.store);
      setDomainInput(data.store.subdomain);
      // Reload templateRecord if template changed
      if (data.store.template !== store.template) {
        await loadMine();
      }
      toast('Store changes saved live!', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDomain = async () => {
    if (!store) return;
    const clean = sanitizeSubdomain(domainInput);
    setSavingDomain(true);
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not update domain.', 'error');
        return;
      }
      setStore(data.store);
      setDraft(data.store);
      setDomainInput(data.store.subdomain);
      setDomainStatus(null);
      await refreshAuth();
      toast(`Domain updated to ${formatStoreUrl(data.store.subdomain)}!`, 'success');
    } finally {
      setSavingDomain(false);
    }
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductForm({ ...EMPTY_PRODUCT });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProductForm({
      name: p.name,
      price: p.price,
      oldPrice: p.oldPrice || 0,
      category: p.category || 'General',
      stock: p.stock,
      badge: p.badge || '',
      imageUrl: p.imageUrl || '',
      description: p.description || '',
    });
    setProductModalOpen(true);
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSavingProduct(true);
    try {
      const url = editingProduct
        ? `/api/stores/${store.id}/products/${editingProduct.id}`
        : `/api/stores/${store.id}/products`;
      const method = editingProduct ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save product.', 'error');
        return;
      }
      if (editingProduct) {
        setProducts((prev) => prev.map((p) => (p.id === data.product.id ? data.product : p)));
        toast('Product updated!', 'success');
      } else {
        setProducts((prev) => [data.product, ...prev]);
        toast('Product added to your store!', 'success');
      }
      setProductModalOpen(false);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!store) return;
    if (!confirm('Delete this product from your store?')) return;
    const res = await fetch(`/api/stores/${store.id}/products/${productId}`, { method: 'DELETE' });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      toast('Product deleted', 'info');
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!store) return;
    const res = await fetch(`/api/stores/${store.id}/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      toast(`Order updated to ${status}`, 'success');
    }
  };

  const handleDeleteStore = async () => {
    if (!store) return;
    if (!confirm(`Permanently delete "${store.storeName}" and all its products & orders?`)) return;
    const res = await fetch(`/api/stores/${store.id}`, { method: 'DELETE' });
    if (res.ok) {
      setStore(null);
      setDraft(null);
      setProducts([]);
      setOrders([]);
      await refreshAuth();
      toast('Store deleted.', 'info');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
      </div>
    );
  }

  if (!user) return null;

  if (!user.isMerchant && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8 sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-dz-border bg-dz-elevated text-sky-500">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-dz-text">Merchant Account Required</h1>
          <p className="mt-2 text-sm text-dz-muted">
            Upgrade your account to a <strong className="text-dz-text">Free Merchant</strong> in Account Settings to
            unlock 1 free store slot, 1 free{' '}
            <code className="rounded bg-dz-elevated px-1 py-0.5 text-xs text-dz-text">*.{ROOT_DOMAIN}</code> domain,
            and the live Merchant Admin Editor.
          </p>
          <Link href="/account" className="btn-primary mt-6">
            <Sparkles className="h-4 w-4" /> Go to Account &amp; Become a Merchant
          </Link>
        </div>
      </div>
    );
  }

  if (!store || !draft) {
    return (
      <div className="px-4 py-10 sm:px-6">
        <StoreSetupWizard
          initialTemplate={templateParam}
          onCreated={(createdStore, starterProducts) => {
            setStore(createdStore);
            setDraft(createdStore);
            setProducts(starterProducts);
            setDomainInput(createdStore.subdomain);
            setTab('editor');
            refreshAuth();
            loadMine();
          }}
        />
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  // Pick preview template object matching draft selection (when switching preset templates live)
  const activePreviewTemplate =
    templateRecord && templateRecord.id === draft.template
      ? templateRecord
      : availableTemplates.find((t) => t.id === draft.template) || null;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
      {/* Private Dashboard Header */}
      <div className="dz-hero-bg flex flex-col gap-4 rounded-2xl border border-zinc-800 p-5 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 text-lg font-extrabold text-white shadow"
            style={{ backgroundColor: draft.themeColor }}
          >
            {draft.storeName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-extrabold">{draft.storeName} — Admin Dashboard</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                <Lock className="h-3 w-3" /> PRIVATE
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  store.isLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {store.isLive ? 'LIVE' : 'DRAFT'}
              </span>
            </div>
            <p className="truncate font-mono text-xs text-zinc-400">{formatStoreUrl(store.subdomain)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/store/${store.subdomain}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ExternalLink className="h-3.5 w-3.5" /> View Live Store
          </Link>
          <button
            onClick={() => handleSaveStore()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-black shadow transition hover:bg-sky-400 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard },
            { id: 'editor', label: 'Live Store Editor', icon: Palette },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
            { id: 'domain', label: 'Domain & Launch', icon: Globe },
          ] as { id: MerchantTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-dz-accent text-dz-accent-fg shadow-sm'
                : 'border border-dz-border bg-dz-surface text-dz-muted hover:bg-dz-elevated hover:text-dz-text'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Store Views', value: store.views.toLocaleString(), icon: Eye, color: 'text-sky-500 bg-sky-500/15' },
              { label: 'Likes', value: store.likesCount.toLocaleString(), icon: Heart, color: 'text-rose-500 bg-rose-500/15' },
              {
                label: 'Bookmarks',
                value: store.bookmarksCount.toLocaleString(),
                icon: Bookmark,
                color: 'text-amber-500 bg-amber-500/15',
              },
              {
                label: 'Order Revenue',
                value: formatPrice(totalRevenue, store.currency),
                icon: DollarSign,
                color: 'text-emerald-500 bg-emerald-500/15',
              },
            ].map((kpi) => (
              <div key={kpi.label} className="card-surface flex items-center gap-4 p-5">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${kpi.color}`}>
                  <kpi.icon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-dz-muted">{kpi.label}</p>
                  <p className="truncate text-2xl font-extrabold text-dz-text">{kpi.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="card-surface space-y-4 p-6 lg:col-span-2">
              <h2 className="text-base font-extrabold text-dz-text">Quick Store Actions</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <button
                  onClick={() => setTab('editor')}
                  className="rounded-xl border border-dz-border bg-dz-elevated p-4 text-left transition hover:border-sky-500"
                >
                  <Palette className="h-5 w-5 text-sky-500" />
                  <p className="mt-2 text-sm font-bold text-dz-text">Customize Theme</p>
                  <p className="text-xs text-dz-muted">Edit name, colors, hero &amp; template</p>
                </button>
                <button
                  onClick={() => {
                    setTab('products');
                    openAddProduct();
                  }}
                  className="rounded-xl border border-dz-border bg-dz-elevated p-4 text-left transition hover:border-emerald-500"
                >
                  <Plus className="h-5 w-5 text-emerald-500" />
                  <p className="mt-2 text-sm font-bold text-dz-text">Add Product</p>
                  <p className="text-xs text-dz-muted">Upload image, price &amp; stock</p>
                </button>
                <button
                  onClick={() => setTab('domain')}
                  className="rounded-xl border border-dz-border bg-dz-elevated p-4 text-left transition hover:border-dz-border-strong"
                >
                  <Globe className="h-5 w-5 text-sky-500" />
                  <p className="mt-2 text-sm font-bold text-dz-text">Manage Domain</p>
                  <p className="text-xs text-dz-muted">Update your .{ROOT_DOMAIN} link</p>
                </button>
              </div>
            </div>

            <div className="card-surface space-y-3 p-6">
              <div className="flex items-center gap-2 text-sm font-extrabold text-dz-text">
                <Megaphone className="h-4 w-4 text-sky-500" />
                Free Hosting Plan Status
              </div>
              <p className="text-xs leading-relaxed text-dz-muted">
                Your store is hosted free on Devzard.{' '}
                {store.showAds
                  ? 'Platform ads from Devzard admins are currently enabled on your storefront.'
                  : 'Ads are currently turned off for your store by Devzard Admin.'}
              </p>
              <div className="rounded-xl border border-dz-border bg-dz-elevated p-3 text-xs text-dz-muted">
                <p>
                  <strong className="text-dz-text">Template:</strong>{' '}
                  <span className="capitalize">{store.template}</span>
                </p>
                <p className="mt-1">
                  <strong className="text-dz-text">Products:</strong> {products.length} items
                </p>
                <p className="mt-1">
                  <strong className="text-dz-text">Orders:</strong> {orders.length} received
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE SPLIT-SCREEN EDITOR TAB */}
      {tab === 'editor' && (
        <div className="grid items-start gap-6 xl:grid-cols-12">
          {/* Left Editor Panel */}
          <div className="card-surface space-y-6 p-5 xl:col-span-4 xl:max-h-[82vh] xl:overflow-y-auto">
            <div>
              <h2 className="text-base font-extrabold text-dz-text">Live Store Editor</h2>
              <p className="text-xs text-dz-muted">Changes preview instantly on the right. Click Save when done.</p>
            </div>

            {/* Template Switcher (Dynamic!) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-dz-dim">Template</label>
              <div className="grid grid-cols-2 gap-2">
                {availableTemplates.map((t) => {
                  const active = draft.template === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          template: t.id,
                          fontStyle: t.defaultFontStyle || draft.fontStyle,
                        })
                      }
                      className={`truncate rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                          : 'border-dz-border bg-dz-elevated text-dz-muted hover:text-dz-text'
                      }`}
                      title={t.name}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-dz-dim">
                Note: After switching to a newly uploaded Custom HTML template, click <strong>Save Changes</strong> to
                load its live iframe preview.
              </p>
            </div>

            {/* Brand Info */}
            <div className="space-y-3 border-t border-dz-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-dz-dim">Store Identity</h3>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Store Name</label>
                <input
                  value={draft.storeName}
                  onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Tagline</label>
                <input
                  value={draft.tagline}
                  onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Category</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="input-field"
                  >
                    {STORE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Currency</label>
                  <select
                    value={draft.currency}
                    onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                    className="input-field"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <ImageUploadInput
                label="Store Logo"
                value={draft.logoUrl}
                onChange={(logoUrl) => setDraft({ ...draft, logoUrl })}
                previewClassName="h-14 w-14 rounded-xl object-cover"
              />
            </div>

            {/* Theme Controls */}
            <div className="space-y-3 border-t border-dz-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-dz-dim">Store Theme &amp; Colors</h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, themeMode: 'light' })}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    draft.themeMode === 'light'
                      ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                      : 'border-dz-border bg-dz-elevated text-dz-muted'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" /> Light
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, themeMode: 'dark' })}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                    draft.themeMode === 'dark'
                      ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                      : 'border-dz-border bg-dz-elevated text-dz-muted'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" /> Dark
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Primary Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.themeColor}
                      onChange={(e) => setDraft({ ...draft, themeColor: e.target.value })}
                      className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-dz-border bg-transparent"
                    />
                    <input
                      value={draft.themeColor}
                      onChange={(e) => setDraft({ ...draft, themeColor: e.target.value })}
                      className="input-field py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.accentColor}
                      onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                      className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-dz-border bg-transparent"
                    />
                    <input
                      value={draft.accentColor}
                      onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                      className="input-field py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold text-dz-dim">Quick Color Palettes</p>
                <div className="flex flex-wrap gap-1.5">
                  {COLOR_PALETTES.map((pal) => (
                    <button
                      key={pal.name}
                      type="button"
                      onClick={() => setDraft({ ...draft, themeColor: pal.primary, accentColor: pal.accent })}
                      className="flex items-center gap-1 rounded-lg border border-dz-border bg-dz-elevated px-2 py-1 text-[10px] font-semibold text-dz-muted hover:border-sky-500"
                      title={pal.name}
                    >
                      <span className="h-3 w-3 rounded-full border border-black/15" style={{ backgroundColor: pal.primary }} />
                      <span className="h-3 w-3 rounded-full border border-black/15" style={{ backgroundColor: pal.accent }} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Font Style</label>
                <select
                  value={draft.fontStyle}
                  onChange={(e) => setDraft({ ...draft, fontStyle: e.target.value as 'sans' | 'serif' | 'mono' })}
                  className="input-field"
                >
                  <option value="sans">Modern Sans (Inter)</option>
                  <option value="serif">Editorial Serif (Playfair)</option>
                  <option value="mono">Tech Mono (JetBrains)</option>
                </select>
              </div>
            </div>

            {/* Hero & Announcement */}
            <div className="space-y-3 border-t border-dz-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-dz-dim">Hero &amp; Announcement</h3>
              <label className="flex items-center gap-2 text-xs font-semibold text-dz-text">
                <input
                  type="checkbox"
                  checked={draft.showAnnouncement}
                  onChange={(e) => setDraft({ ...draft, showAnnouncement: e.target.checked })}
                  className="h-4 w-4 rounded border-dz-border-strong accent-sky-500"
                />
                Show top announcement bar
              </label>
              <input
                value={draft.announcement}
                onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
                placeholder="Free delivery over Rs. 2,500!"
                className="input-field"
              />
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Hero Headline</label>
                <input
                  value={draft.heroTitle}
                  onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Hero Subtitle</label>
                <textarea
                  rows={2}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="input-field"
                />
              </div>
              <ImageUploadInput
                label="Hero Banner Image"
                value={draft.heroImage}
                onChange={(heroImage) => setDraft({ ...draft, heroImage })}
                previewClassName="h-24 w-full rounded-xl object-cover"
              />
            </div>

            {/* About & Contact */}
            <div className="space-y-3 border-t border-dz-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-dz-dim">About &amp; Contact</h3>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Tell customers about your shop..."
                className="input-field"
              />
              <input
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                placeholder="Contact email"
                className="input-field"
              />
              <input
                value={draft.contactPhone}
                onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                placeholder="Contact phone / WhatsApp"
                className="input-field"
              />
            </div>

            <button onClick={() => handleSaveStore()} disabled={saving} className="btn-primary w-full py-3">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save &amp; Publish Changes
            </button>
          </div>

          {/* Right Live Preview Panel */}
          <div className="card-surface flex flex-col overflow-hidden xl:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dz-border bg-dz-elevated px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
                <span className="ml-2 truncate rounded-md border border-dz-border bg-dz-surface px-2.5 py-0.5 font-mono text-[11px] text-dz-muted">
                  https://{formatStoreUrl(draft.subdomain)}
                </span>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-dz-border bg-dz-surface p-0.5">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`rounded-md p-1.5 transition ${
                    previewDevice === 'desktop' ? 'bg-dz-accent text-dz-accent-fg' : 'text-dz-muted hover:text-dz-text'
                  }`}
                  title="Desktop preview"
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`rounded-md p-1.5 transition ${
                    previewDevice === 'mobile' ? 'bg-dz-accent text-dz-accent-fg' : 'text-dz-muted hover:text-dz-text'
                  }`}
                  title="Mobile preview"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex max-h-[78vh] justify-center overflow-y-auto bg-dz-subtle p-3">
              <div
                className={`w-full transition-all duration-300 ${
                  previewDevice === 'mobile' ? 'max-w-[390px] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/20' : ''
                }`}
              >
                <StorefrontRenderer
                  store={draft}
                  products={products}
                  ads={ads}
                  templateRecord={activePreviewTemplate}
                  previewMode
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-dz-text">Store Products</h2>
              <p className="text-xs text-dz-muted">Change product names, prices, stock, badges, and upload new images.</p>
            </div>
            <button onClick={openAddProduct} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add New Product
            </button>
          </div>

          {products.length === 0 ? (
            <div className="card-surface py-16 text-center">
              <Package className="mx-auto h-10 w-10 text-dz-dim" />
              <p className="mt-3 font-bold text-dz-text">No products yet</p>
              <p className="mt-1 text-sm text-dz-muted">Add your first product to start receiving orders.</p>
              <button onClick={openAddProduct} className="btn-primary mt-4">
                <Plus className="h-4 w-4" /> Add Product
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <div key={p.id} className="card-surface flex flex-col overflow-hidden">
                  <div className="relative aspect-square bg-dz-elevated">
                    <SafeImage
                      src={p.imageUrl}
                      alt={p.name}
                      fallbackLabel={p.name}
                      fallbackColor={draft.themeColor}
                      className="h-full w-full object-cover"
                    />
                    {p.badge && (
                      <span className="absolute left-2 top-2 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-black shadow">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-dz-dim">{p.category}</span>
                    <h3 className="mt-0.5 line-clamp-1 text-sm font-bold text-dz-text">{p.name}</h3>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-sky-500">
                        {formatPrice(p.price, draft.currency)}
                      </span>
                      {p.oldPrice > p.price && (
                        <span className="text-xs text-dz-dim line-through">
                          {formatPrice(p.oldPrice, draft.currency)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-dz-muted">Stock: {p.stock}</p>
                    <div className="mt-auto flex gap-2 pt-3">
                      <button onClick={() => openEditProduct(p)} className="btn-secondary flex-1 py-1.5 text-xs">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-rose-500 hover:bg-rose-500/20"
                        title="Delete product"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-dz-border p-5">
            <h2 className="text-lg font-extrabold text-dz-text">Customer Orders</h2>
            <p className="text-xs text-dz-muted">Orders placed directly on your storefront appear here.</p>
          </div>
          {orders.length === 0 ? (
            <div className="py-16 text-center text-sm text-dz-muted">
              No orders yet. Share your store link to get your first order!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-dz-border bg-dz-elevated text-xs font-bold uppercase text-dz-muted">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dz-border">
                  {orders.map((o) => (
                    <tr key={o.id} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold text-dz-text">{o.orderNumber}</p>
                        <p className="text-[11px] text-dz-dim">{new Date(o.createdAt).toLocaleDateString()}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-bold text-dz-text">{o.customerName}</p>
                        <p className="text-dz-muted">{o.customerPhone}</p>
                        <p className="max-w-xs text-dz-muted">{o.shippingAddress}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-dz-muted">
                        {o.items.map((it, idx) => (
                          <div key={idx}>
                            {it.quantity}× {it.name}
                          </div>
                        ))}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-dz-text">
                        {formatPrice(o.totalAmount, o.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                          className="rounded-lg border border-dz-border-strong bg-dz-elevated px-2.5 py-1.5 text-xs font-semibold capitalize text-dz-text outline-none"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DOMAIN & LAUNCH TAB */}
      {tab === 'domain' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface space-y-5 p-6">
            <div>
              <h2 className="text-lg font-extrabold text-dz-text">Free Devzard Domain</h2>
              <p className="text-xs text-dz-muted">Choose your unique store address like example.{ROOT_DOMAIN}</p>
            </div>

            <div className="flex overflow-hidden rounded-xl border border-dz-border-strong bg-dz-surface focus-within:border-sky-500">
              <input
                value={domainInput}
                onChange={(e) => setDomainInput(sanitizeSubdomain(e.target.value))}
                className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-dz-text outline-none"
              />
              <span className="flex items-center border-l border-dz-border bg-dz-elevated px-3.5 font-mono text-xs font-bold text-dz-muted">
                .{ROOT_DOMAIN}
              </span>
            </div>

            {checkingDomain ? (
              <p className="text-xs text-dz-muted">Checking availability...</p>
            ) : domainStatus ? (
              <p className={`text-xs font-semibold ${domainStatus.available ? 'text-emerald-500' : 'text-rose-500'}`}>
                {domainStatus.available ? '✓ Available!' : `✕ ${domainStatus.reason}`}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleSaveDomain}
                disabled={savingDomain || domainInput === store.subdomain || (domainStatus !== null && !domainStatus.available)}
                className="btn-primary text-xs"
              >
                {savingDomain && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save New Domain
              </button>
              <button
                onClick={() => {
                  const full = `${window.location.origin}/store/${store.subdomain}`;
                  navigator.clipboard?.writeText(full).catch(() => {});
                  toast('Shareable store link copied!', 'success');
                }}
                className="btn-secondary text-xs"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Store Link
              </button>
            </div>
          </div>

          <div className="card-surface space-y-5 p-6">
            <div>
              <h2 className="text-lg font-extrabold text-dz-text">Launch Status</h2>
              <p className="text-xs text-dz-muted">Control whether visitors can discover and shop your store.</p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-dz-border bg-dz-elevated p-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className={`h-6 w-6 ${store.isLive ? 'text-emerald-500' : 'text-dz-dim'}`} />
                <div>
                  <p className="text-sm font-bold text-dz-text">{store.isLive ? 'Store is LIVE' : 'Store is in DRAFT'}</p>
                  <p className="text-xs text-dz-muted">
                    {store.isLive ? 'Visible in Devzard Explore & open for orders.' : 'Hidden from public visitors.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleSaveStore({ isLive: !store.isLive })}
                disabled={saving}
                className={store.isLive ? 'btn-secondary text-xs' : 'btn-primary text-xs'}
              >
                {store.isLive ? 'Set Draft' : 'Launch Live'}
              </button>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-500">Danger Zone</h3>
              <p className="mt-1 text-xs text-dz-muted">
                Deleting your store frees your slot, but permanently removes all products and orders.
              </p>
              <button onClick={handleDeleteStore} className="btn-danger mt-3 py-2 text-xs">
                <Trash2 className="h-3.5 w-3.5" /> Delete Store
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-dz-text">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setProductModalOpen(false)}
                className="rounded-lg p-1 text-dz-muted hover:bg-dz-elevated hover:text-dz-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="space-y-4">
              <ImageUploadInput
                label="Product Image (Upload or paste URL)"
                value={productForm.imageUrl}
                onChange={(imageUrl) => setProductForm({ ...productForm, imageUrl })}
                previewClassName="h-28 w-28 rounded-xl object-cover"
              />

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Product Name *</label>
                <input
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="input-field"
                  placeholder="Oversized Hoodie — Charcoal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Price ({draft.currency}) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Old / Compare Price</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={productForm.oldPrice}
                    onChange={(e) => setProductForm({ ...productForm, oldPrice: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Category</label>
                  <input
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Badge</label>
                  <input
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                    placeholder="HOT, NEW..."
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Description</label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="input-field"
                  placeholder="Describe your product..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setProductModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingProduct} className="btn-primary">
                  {savingProduct && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingProduct ? 'Save Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MerchantPage() {
  return (
    <div className="min-h-screen bg-dz-bg text-dz-text">
      <Navbar />
      <Suspense fallback={<div className="py-20 text-center text-sm text-dz-muted">Loading merchant dashboard...</div>}>
        <MerchantDashboardInner />
      </Suspense>
    </div>
  );
}
