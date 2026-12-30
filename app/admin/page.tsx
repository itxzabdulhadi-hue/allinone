'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  LayoutDashboard,
  Store as StoreIcon,
  Megaphone,
  Users,
  LayoutGrid,
  Plus,
  Trash2,
  ExternalLink,
  Settings,
  BadgeCheck,
  Sparkles,
  Loader2,
  X,
  Eye,
  EyeOff,
  Heart,
  Bookmark,
  MousePointerClick,
  Pencil,
  Ban,
  Upload,
  BookOpen,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { ImageUploadInput } from '@/components/ImageUploadInput';
import { AdBanner } from '@/components/AdBanner';
import { PlatformSetupTab } from '@/components/admin/PlatformSetupTab';
import { ROOT_DOMAIN, STORE_CATEGORIES, formatStoreUrl } from '@/lib/constants';
import { STARTER_CUSTOM_HTML, TEMPLATES as DEFAULT_TEMPLATES } from '@/lib/templates';
import { sanitizeSubdomain } from '@/lib/security';
import type { Ad, AdPlacement, SafeUser, Store, TemplateKind, TemplateRecord } from '@/lib/types';

type AdminTab = 'overview' | 'stores' | 'templates' | 'ads' | 'users' | 'settings';

interface AdminStoreRow extends Store {
  ownerUsername: string;
  ownerEmail: string;
  productsCount: number;
  ordersCount: number;
}

interface AdminUserRow extends SafeUser {
  storesCount: number;
}

interface AdminTemplateRow extends TemplateRecord {
  storesUsing: number;
}

interface OverviewStats {
  totalUsers: number;
  totalMerchants: number;
  totalStores: number;
  liveStores: number;
  totalProducts: number;
  totalOrders: number;
  totalViews: number;
  totalLikes: number;
  totalBookmarks: number;
  activeAds: number;
  totalAdClicks: number;
  totalAdImpressions: number;
  gmv: number;
}

const EMPTY_AD = {
  title: '',
  description: '',
  imageUrl: '',
  linkUrl: '/account',
  ctaText: 'Learn More',
  badgeText: 'Sponsored',
  placement: 'both' as AdPlacement,
  targetStoreId: '',
  isActive: true,
};

const EMPTY_TEMPLATE = {
  name: '',
  id: '',
  badge: 'CUSTOM',
  tagline: '',
  description: '',
  featuresText: 'Responsive layout\nCustom store branding\nProduct showcase',
  kind: 'preset' as TemplateKind,
  baseTemplate: 'dijla' as 'dijla' | 'minimal' | 'noir' | 'atelier',
  defaultThemeMode: 'light' as 'light' | 'dark',
  defaultThemeColor: '#18181b',
  defaultAccentColor: '#0ea5e9',
  defaultFontStyle: 'sans' as 'sans' | 'serif' | 'mono',
  previewGradient: 'from-black via-zinc-900 to-sky-900',
  previewImage: '',
  htmlContent: STARTER_CUSTOM_HTML,
  author: 'Devzard Admin',
  version: '1.0.0',
  isFlagship: false,
  isHidden: false,
};

export default function AdminPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshAuth } = useAuth();
  const { toast } = useToast();
  const fileImportRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [stores, setStores] = useState<AdminStoreRow[]>([]);
  const [templates, setTemplates] = useState<AdminTemplateRow[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');

  // Add Store Modal
  const [addStoreOpen, setAddStoreOpen] = useState(false);
  const [newStore, setNewStore] = useState({
    storeName: '',
    subdomain: '',
    category: 'Fashion',
    template: 'dijla',
    themeColor: '#163d2b',
    ownerId: '',
    isFeatured: false,
    isVerified: false,
    showAds: true,
  });
  const [creatingStore, setCreatingStore] = useState(false);

  // Template Modal
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<AdminTemplateRow | null>(null);
  const [tplForm, setTplForm] = useState(EMPTY_TEMPLATE);
  const [savingTpl, setSavingTpl] = useState(false);

  // Ad Modal
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [adForm, setAdForm] = useState(EMPTY_AD);
  const [savingAd, setSavingAd] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, stRes, tpRes, adRes, usRes] = await Promise.all([
        fetch('/api/admin/overview', { cache: 'no-store' }),
        fetch('/api/admin/stores', { cache: 'no-store' }),
        fetch('/api/admin/templates', { cache: 'no-store' }),
        fetch('/api/admin/ads', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
      ]);
      if (ovRes.ok) setStats((await ovRes.json()).stats);
      if (stRes.ok) setStores((await stRes.json()).stores || []);
      if (tpRes.ok) setTemplates((await tpRes.json()).templates || []);
      if (adRes.ok) setAds((await adRes.json()).ads || []);
      if (usRes.ok) setUsers((await usRes.json()).users || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      loadAll();
    }
  }, [authLoading, user, loadAll]);

  // --- Store actions ---
  const toggleStoreField = async (store: AdminStoreRow, field: keyof Store, value: boolean) => {
    const res = await fetch(`/api/admin/stores/${store.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Update failed', 'error');
      return;
    }
    setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, ...data.store } : s)));
    toast(`Updated ${store.storeName}`, 'success');
  };

  const handleDeleteStore = async (store: AdminStoreRow) => {
    if (!confirm(`Remove "${store.storeName}" (${formatStoreUrl(store.subdomain)}) permanently?`)) return;
    const res = await fetch(`/api/admin/stores/${store.id}`, { method: 'DELETE' });
    if (res.ok) {
      setStores((prev) => prev.filter((s) => s.id !== store.id));
      toast(`Removed ${store.storeName}`, 'info');
      loadAll();
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingStore(true);
    try {
      const res = await fetch('/api/admin/stores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newStore,
          subdomain: sanitizeSubdomain(newStore.subdomain || newStore.storeName),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not create store.', 'error');
        return;
      }
      setAddStoreOpen(false);
      setNewStore({
        storeName: '',
        subdomain: '',
        category: 'Fashion',
        template: 'dijla',
        themeColor: '#163d2b',
        ownerId: '',
        isFeatured: false,
        isVerified: false,
        showAds: true,
      });
      toast('New website launched by admin!', 'success');
      loadAll();
    } finally {
      setCreatingStore(false);
    }
  };

  // --- Template actions ---
  const openCreateTemplate = () => {
    setEditingTpl(null);
    setTplForm({ ...EMPTY_TEMPLATE });
    setTplModalOpen(true);
  };

  const openEditTemplate = (t: AdminTemplateRow) => {
    setEditingTpl(t);
    setTplForm({
      name: t.name,
      id: t.id,
      badge: t.badge,
      tagline: t.tagline,
      description: t.description,
      featuresText: (t.features || []).join('\n'),
      kind: t.kind,
      baseTemplate: t.baseTemplate || 'dijla',
      defaultThemeMode: t.defaultThemeMode || 'light',
      defaultThemeColor: t.defaultThemeColor || '#18181b',
      defaultAccentColor: t.defaultAccentColor || '#0ea5e9',
      defaultFontStyle: t.defaultFontStyle || 'sans',
      previewGradient: t.previewGradient || 'from-black via-zinc-900 to-sky-900',
      previewImage: t.previewImage || '',
      htmlContent: t.htmlContent || STARTER_CUSTOM_HTML,
      author: t.author || 'Devzard Admin',
      version: t.version || '1.0.0',
      isFlagship: Boolean(t.isFlagship),
      isHidden: Boolean(t.isHidden),
    });
    setTplModalOpen(true);
  };

  const handleImportTemplateFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const json = JSON.parse(text);
        setTplForm((prev) => ({
          ...prev,
          name: json.name || prev.name,
          id: json.id || prev.id,
          badge: json.badge || prev.badge,
          tagline: json.tagline || prev.tagline,
          description: json.description || prev.description,
          featuresText: Array.isArray(json.features) ? json.features.join('\n') : prev.featuresText,
          kind: json.kind === 'custom_html' || json.htmlContent ? 'custom_html' : 'preset',
          baseTemplate: json.baseTemplate === 'minimal' || json.baseTemplate === 'noir' || json.baseTemplate === 'atelier' ? json.baseTemplate : 'dijla',
          defaultThemeMode: json.defaultThemeMode === 'dark' ? 'dark' : 'light',
          defaultThemeColor: json.defaultThemeColor || prev.defaultThemeColor,
          defaultAccentColor: json.defaultAccentColor || prev.defaultAccentColor,
          defaultFontStyle:
            json.defaultFontStyle === 'serif' || json.defaultFontStyle === 'mono' ? json.defaultFontStyle : 'sans',
          previewImage: json.previewImage || prev.previewImage,
          previewGradient: json.previewGradient || prev.previewGradient,
          htmlContent: json.htmlContent || prev.htmlContent,
          author: json.author || prev.author,
          version: json.version || prev.version,
        }));
        toast(`Imported manifest from ${file.name}`, 'success');
      } else if (file.name.toLowerCase().endsWith('.html') || file.name.toLowerCase().endsWith('.htm')) {
        setTplForm((prev) => ({
          ...prev,
          kind: 'custom_html',
          name: prev.name || file.name.replace(/\.(html|htm)$/i, ''),
          htmlContent: text,
        }));
        toast(`Loaded HTML file: ${file.name}`, 'success');
      } else {
        toast('Please select a .json manifest or .html template file.', 'error');
      }
    } catch {
      toast('Could not parse file. Check that your JSON/HTML is valid.', 'error');
    } finally {
      if (fileImportRef.current) fileImportRef.current.value = '';
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTpl(true);
    try {
      const payload = {
        ...tplForm,
        features: tplForm.featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        htmlContent: tplForm.kind === 'custom_html' ? tplForm.htmlContent : undefined,
      };
      const url = editingTpl ? `/api/admin/templates/${editingTpl.id}` : '/api/admin/templates';
      const method = editingTpl ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save template.', 'error');
        return;
      }
      setTplModalOpen(false);
      toast(editingTpl ? 'Template updated!' : 'New template uploaded & published!', 'success');
      loadAll();
    } finally {
      setSavingTpl(false);
    }
  };

  const handleToggleTemplateHidden = async (t: AdminTemplateRow) => {
    const res = await fetch(`/api/admin/templates/${t.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isHidden: !t.isHidden }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Update failed', 'error');
      return;
    }
    setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, isHidden: !t.isHidden } : x)));
    toast(!t.isHidden ? `Hidden "${t.name}" from merchants` : `"${t.name}" is now visible`, 'info');
  };

  const handleDeleteTemplate = async (t: AdminTemplateRow) => {
    if (!confirm(`Remove template "${t.name}"? Any stores using it will switch safely to Dijla Fresh Market.`)) return;
    const res = await fetch(`/api/admin/templates/${t.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Could not delete template.', 'error');
      return;
    }
    toast(`Removed template "${t.name}"`, 'info');
    loadAll();
  };

  // --- Ad actions ---
  const openCreateAd = () => {
    setEditingAd(null);
    setAdForm({ ...EMPTY_AD });
    setAdModalOpen(true);
  };

  const openEditAd = (ad: Ad) => {
    setEditingAd(ad);
    setAdForm({
      title: ad.title,
      description: ad.description,
      imageUrl: ad.imageUrl,
      linkUrl: ad.linkUrl,
      ctaText: ad.ctaText,
      badgeText: ad.badgeText,
      placement: ad.placement,
      targetStoreId: ad.targetStoreId || '',
      isActive: ad.isActive,
    });
    setAdModalOpen(true);
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAd(true);
    try {
      const url = editingAd ? `/api/admin/ads/${editingAd.id}` : '/api/admin/ads';
      const method = editingAd ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...adForm,
          targetStoreId: adForm.targetStoreId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save ad.', 'error');
        return;
      }
      setAdModalOpen(false);
      toast(editingAd ? 'Ad updated!' : 'New ad published!', 'success');
      loadAll();
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleAd = async (ad: Ad) => {
    const res = await fetch(`/api/admin/ads/${ad.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !ad.isActive }),
    });
    if (res.ok) {
      setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, isActive: !ad.isActive } : a)));
      toast(ad.isActive ? 'Ad paused' : 'Ad activated', 'info');
    }
  };

  const handleDeleteAd = async (ad: Ad) => {
    if (!confirm(`Delete ad "${ad.title}"?`)) return;
    const res = await fetch(`/api/admin/ads/${ad.id}`, { method: 'DELETE' });
    if (res.ok) {
      setAds((prev) => prev.filter((a) => a.id !== ad.id));
      toast('Ad deleted', 'info');
    }
  };

  // --- User actions ---
  const handleUpdateUser = async (target: AdminUserRow, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/users/${target.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Failed to update user', 'error');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...data.user } : u)));
    toast(`Updated ${target.username}`, 'success');
  };

  const handleDeleteUser = async (target: AdminUserRow) => {
    if (!confirm(`Delete user "${target.username}" and ALL of their stores?`)) return;
    const res = await fetch(`/api/admin/users/${target.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Could not delete user.', 'error');
      return;
    }
    toast('User deleted', 'info');
    loadAll();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-dz-bg text-dz-text">
        <Navbar />
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-dz-bg text-dz-text">
        <Navbar />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="card-surface p-8">
            <ShieldCheck className="mx-auto h-12 w-12 text-rose-500" />
            <h1 className="mt-4 text-xl font-extrabold text-dz-text">Devzard Admin Only</h1>
            <p className="mt-2 text-sm text-dz-muted">
              This panel is strictly restricted to Devzard platform administrators.
            </p>
            <button onClick={() => router.push('/login')} className="btn-primary mt-6">
              Sign in as Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const storeTemplateOptions = templates.length > 0 ? templates : DEFAULT_TEMPLATES;

  return (
    <div className="min-h-screen bg-dz-bg text-dz-text">
      <Navbar />
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        {/* Admin Header */}
        <div className="dz-hero-bg flex flex-col gap-4 rounded-2xl border border-zinc-800 p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-[11px] font-bold text-rose-300">
              <ShieldCheck className="h-3.5 w-3.5" /> DEVZARD PLATFORM CONTROL
            </span>
            <h1 className="mt-2 text-2xl font-extrabold">Admin Dashboard</h1>
            <p className="text-xs text-zinc-300">
              Manage hosted websites, upload/hide/remove templates, publish platform ads, and control users.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setAddStoreOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-4 py-2.5 text-xs font-bold text-black transition hover:bg-sky-400"
            >
              <Plus className="h-4 w-4" /> Add Website
            </button>
            <button
              onClick={openCreateTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <Upload className="h-4 w-4" /> Upload Template
            </button>
            <button
              onClick={openCreateAd}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <Megaphone className="h-4 w-4" /> New Ad
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'stores', label: `Websites (${stores.length})`, icon: StoreIcon },
              { id: 'templates', label: `Templates (${templates.length})`, icon: LayoutGrid },
              { id: 'ads', label: `Ads Manager (${ads.length})`, icon: Megaphone },
              { id: 'users', label: `Users (${users.length})`, icon: Users },
              { id: 'settings', label: 'Platform Setup', icon: Settings },
            ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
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

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-sky-500" />
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && stats && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Stores', value: stats.totalStores, sub: `${stats.liveStores} live`, icon: StoreIcon },
                  { label: 'Templates', value: templates.length, sub: `${templates.filter((t) => !t.isHidden).length} visible`, icon: LayoutGrid },
                  { label: 'Registered Users', value: stats.totalUsers, sub: `${stats.totalMerchants} merchants`, icon: Users },
                  { label: 'Total Views', value: stats.totalViews.toLocaleString(), sub: `${stats.totalProducts} products`, icon: Eye },
                  { label: 'Active Ads', value: stats.activeAds, sub: `${stats.totalAdClicks} clicks · ${stats.totalAdImpressions} views`, icon: Megaphone },
                  { label: 'Store Likes', value: stats.totalLikes.toLocaleString(), sub: 'community engagement', icon: Heart },
                  { label: 'Store Bookmarks', value: stats.totalBookmarks.toLocaleString(), sub: 'saved by users', icon: Bookmark },
                  { label: 'Total GMV', value: `Rs. ${stats.gmv.toLocaleString()}`, sub: `${stats.totalOrders} orders`, icon: Sparkles },
                ].map((c) => (
                  <div key={c.label} className="card-surface p-5">
                    <div className="flex items-center justify-between text-dz-dim">
                      <span className="text-xs font-bold uppercase tracking-wider">{c.label}</span>
                      <c.icon className="h-4 w-4 text-sky-500" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-dz-text">{c.value}</p>
                    <p className="mt-0.5 text-xs text-dz-muted">{c.sub}</p>
                  </div>
                ))}
              </div>
            )}

            {/* WEBSITES / STORES */}
            {tab === 'stores' && (
              <div className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dz-border p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-dz-text">Manage All Hosted Websites</h2>
                    <p className="text-xs text-dz-muted">Add new websites, feature/verify shops, toggle ads per site, suspend, or remove.</p>
                  </div>
                  <button onClick={() => setAddStoreOpen(true)} className="btn-primary text-xs">
                    <Plus className="h-4 w-4" /> Add New Website
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-dz-border bg-dz-elevated font-bold uppercase text-dz-muted">
                      <tr>
                        <th className="px-4 py-3">Website</th>
                        <th className="px-4 py-3">Owner</th>
                        <th className="px-4 py-3">Stats</th>
                        <th className="px-4 py-3">Controls</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dz-border">
                      {stores.map((s) => (
                        <tr key={s.id} className="transition hover:bg-dz-elevated/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-bold text-white"
                                style={{ backgroundColor: s.themeColor }}
                              >
                                {s.storeName.charAt(0).toUpperCase()}
                              </span>
                              <div>
                                <p className="flex items-center gap-1 text-sm font-bold text-dz-text">
                                  {s.storeName}
                                  {s.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />}
                                </p>
                                <p className="font-mono text-[11px] text-dz-muted">
                                  {formatStoreUrl(s.subdomain)} · {s.template}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-dz-text">{s.ownerUsername}</p>
                            <p className="text-dz-dim">{s.ownerEmail}</p>
                          </td>
                          <td className="px-4 py-3 text-dz-muted">
                            <p>{s.views} views · {s.productsCount} items</p>
                            <p>{s.likesCount} likes · {s.ordersCount} orders</p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                onClick={() => toggleStoreField(s, 'showAds', !s.showAds)}
                                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                                  s.showAds
                                    ? 'bg-sky-500/20 text-sky-500'
                                    : 'bg-dz-elevated text-dz-dim'
                                }`}
                              >
                                {s.showAds ? 'ADS ON' : 'ADS OFF'}
                              </button>
                              <button
                                onClick={() => toggleStoreField(s, 'isFeatured', !s.isFeatured)}
                                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                                  s.isFeatured
                                    ? 'bg-amber-500/20 text-amber-500'
                                    : 'bg-dz-elevated text-dz-dim'
                                }`}
                              >
                                {s.isFeatured ? 'FEATURED' : 'Feature'}
                              </button>
                              <button
                                onClick={() => toggleStoreField(s, 'isVerified', !s.isVerified)}
                                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                                  s.isVerified
                                    ? 'bg-sky-500/20 text-sky-400'
                                    : 'bg-dz-elevated text-dz-dim'
                                }`}
                              >
                                {s.isVerified ? 'VERIFIED' : 'Verify'}
                              </button>
                              <button
                                onClick={() => toggleStoreField(s, 'isSuspended', !s.isSuspended)}
                                className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-bold transition ${
                                  s.isSuspended
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-emerald-500/20 text-emerald-500'
                                }`}
                              >
                                {s.isSuspended ? (
                                  <>
                                    <Ban className="h-3 w-3" /> SUSPENDED
                                  </>
                                ) : (
                                  'ACTIVE'
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                href={`/merchant?storeId=${s.id}`}
                                className="rounded-lg border border-dz-border-strong bg-dz-surface p-1.5 text-dz-muted hover:bg-dz-elevated hover:text-dz-text"
                                title="Edit Store"
                              >
                                <Settings className="h-3.5 w-3.5" />
                              </Link>
                              <Link
                                href={`/store/${s.subdomain}`}
                                target="_blank"
                                className="rounded-lg border border-dz-border-strong bg-dz-surface p-1.5 text-dz-muted hover:bg-dz-elevated hover:text-dz-text"
                                title="Visit Live Store"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                onClick={() => handleDeleteStore(s)}
                                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                                title="Remove Store"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TEMPLATES MANAGER */}
            {tab === 'templates' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-dz-text">Templates Manager</h2>
                    <p className="text-xs text-dz-muted">
                      Upload new HTML or Preset templates, hide them from merchants, edit metadata, or remove them.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href="/template-maker" className="btn-secondary text-xs">
                      <BookOpen className="h-4 w-4 text-sky-500" /> Template Maker Guide
                    </Link>
                    <button onClick={openCreateTemplate} className="btn-primary text-xs">
                      <Upload className="h-4 w-4" /> Upload Template
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {templates.map((t) => (
                    <div
                      key={t.id}
                      className={`card-surface flex flex-col overflow-hidden ${t.isHidden ? 'opacity-70' : ''}`}
                    >
                      <div
                        className={`relative h-32 overflow-hidden bg-gradient-to-br p-4 text-white ${
                          t.previewGradient || 'from-black via-zinc-900 to-sky-900'
                        }`}
                      >
                        {t.previewImage && (
                          <img
                            src={t.previewImage}
                            alt={t.name}
                            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold backdrop-blur">
                            {t.badge}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold uppercase">
                              {t.kind === 'custom_html' ? 'HTML' : t.kind}
                            </span>
                            {t.isHidden && (
                              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-black">
                                HIDDEN
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="relative z-10 mt-10 font-mono text-[11px] text-white/85">ID: {t.id}</p>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="truncate text-base font-extrabold text-dz-text">{t.name}</h3>
                          <span className="text-[11px] font-semibold text-dz-dim">{t.storesUsing} stores</span>
                        </div>
                        <p className="mt-1 line-clamp-2 flex-1 text-xs text-dz-muted">{t.tagline || t.description}</p>

                        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-dz-border pt-3">
                          <button
                            onClick={() => handleToggleTemplateHidden(t)}
                            className="btn-secondary flex-1 py-1.5 text-xs"
                          >
                            {t.isHidden ? (
                              <>
                                <Eye className="h-3.5 w-3.5 text-emerald-500" /> Show
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5 text-amber-500" /> Hide
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => openEditTemplate(t)}
                            className="btn-secondary flex-1 py-1.5 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteTemplate(t)}
                            disabled={t.id === 'dijla'}
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-500 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                            title={t.id === 'dijla' ? 'Core Dijla Fresh Market template can only be hidden' : 'Delete template'}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ADS MANAGER */}
            {tab === 'ads' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-dz-text">Devzard Ads Manager</h2>
                    <p className="text-xs text-dz-muted">
                      Publish sponsored banners on the Explore dashboard, all merchant websites, or a specific store.
                    </p>
                  </div>
                  <button onClick={openCreateAd} className="btn-primary text-xs">
                    <Plus className="h-4 w-4" /> Create New Ad
                  </button>
                </div>

                {ads.length === 0 ? (
                  <div className="card-surface py-16 text-center text-sm text-dz-muted">
                    No ads created yet. Click &quot;Create New Ad&quot; to place banners on websites.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {ads.map((ad) => {
                      const targetStore = ad.targetStoreId
                        ? stores.find((s) => s.id === ad.targetStoreId)?.storeName || 'Specific Store'
                        : 'All Stores';
                      return (
                        <div key={ad.id} className="card-surface space-y-4 p-4 sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                  ad.isActive ? 'bg-emerald-500/20 text-emerald-500' : 'bg-dz-elevated text-dz-dim'
                                }`}
                              >
                                {ad.isActive ? 'ACTIVE' : 'PAUSED'}
                              </span>
                              <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-sky-500">
                                {ad.placement}
                              </span>
                              <span className="text-xs text-dz-muted">
                                Target: <strong className="text-dz-text">{targetStore}</strong>
                              </span>
                              <span className="text-xs text-dz-dim">
                                · {ad.impressions} impressions · {ad.clicks} clicks
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => handleToggleAd(ad)} className="btn-secondary py-1.5 text-xs">
                                {ad.isActive ? 'Pause' : 'Activate'}
                              </button>
                              <button onClick={() => openEditAd(ad)} className="btn-secondary py-1.5 text-xs">
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </button>
                              <button
                                onClick={() => handleDeleteAd(ad)}
                                className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-500 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <AdBanner ad={ad} compact />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* USERS */}
            {tab === 'users' && (
              <div className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dz-border p-5">
                  <div>
                    <h2 className="text-lg font-extrabold text-dz-text">Manage Users</h2>
                    <p className="text-xs text-dz-muted">Promote admins, grant merchant status, or suspend accounts.</p>
                  </div>
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search username or email..."
                    className="input-field max-w-xs py-2"
                  />
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-dz-border bg-dz-elevated font-bold uppercase text-dz-muted">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Provider</th>
                        <th className="px-4 py-3">Stores</th>
                        <th className="px-4 py-3">Permissions</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dz-border">
                      {filteredUsers.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3">
                            <p className="text-sm font-bold text-dz-text">{u.username}</p>
                            <p className="text-dz-muted">{u.email}</p>
                          </td>
                          <td className="px-4 py-3 uppercase text-dz-dim">{u.authProvider}</td>
                          <td className="px-4 py-3 font-semibold text-dz-text">{u.storesCount}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                onClick={() => handleUpdateUser(u, { isMerchant: !u.isMerchant })}
                                className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                  u.isMerchant ? 'bg-emerald-500/20 text-emerald-500' : 'bg-dz-elevated text-dz-dim'
                                }`}
                              >
                                {u.isMerchant ? 'MERCHANT' : 'Make Merchant'}
                              </button>
                              {u.id !== user.id && (
                                <>
                                  <button
                                    onClick={() =>
                                      handleUpdateUser(u, { role: u.role === 'admin' ? 'user' : 'admin' })
                                    }
                                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                      u.role === 'admin' ? 'bg-rose-500/20 text-rose-500' : 'bg-dz-elevated text-dz-dim'
                                    }`}
                                  >
                                    {u.role === 'admin' ? 'ADMIN' : 'Make Admin'}
                                  </button>
                                  <button
                                    onClick={() => handleUpdateUser(u, { isSuspended: !u.isSuspended })}
                                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                                      u.isSuspended ? 'bg-rose-600 text-white' : 'bg-dz-elevated text-dz-dim'
                                    }`}
                                  >
                                    {u.isSuspended ? 'SUSPENDED' : 'Suspend'}
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {u.id !== user.id && (
                              <button
                                onClick={() => handleDeleteUser(u)}
                                className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                                title="Delete user"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {/* PLATFORM SETUP */}
            {tab === 'settings' && <PlatformSetupTab onSaved={refreshAuth} />}
          </>
        )}
      </main>

      {/* Add Store Modal */}
      {addStoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setAddStoreOpen(false)}
        >
          <div className="card-surface w-full max-w-lg p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-dz-text">Add New Website</h3>
              <button onClick={() => setAddStoreOpen(false)} className="rounded-lg p-1 text-dz-muted hover:bg-dz-elevated">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStore} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Store Name *</label>
                <input
                  required
                  value={newStore.storeName}
                  onChange={(e) =>
                    setNewStore({
                      ...newStore,
                      storeName: e.target.value,
                      subdomain: sanitizeSubdomain(e.target.value),
                    })
                  }
                  className="input-field"
                  placeholder="Nova Apparel"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Subdomain *</label>
                <div className="flex overflow-hidden rounded-xl border border-dz-border-strong bg-dz-surface">
                  <input
                    required
                    value={newStore.subdomain}
                    onChange={(e) => setNewStore({ ...newStore, subdomain: sanitizeSubdomain(e.target.value) })}
                    className="w-full bg-transparent px-3 py-2 font-mono text-sm text-dz-text outline-none"
                  />
                  <span className="flex items-center border-l border-dz-border bg-dz-elevated px-3 font-mono text-xs text-dz-muted">
                    .{ROOT_DOMAIN}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Template</label>
                  <select
                    value={newStore.template}
                    onChange={(e) => setNewStore({ ...newStore, template: e.target.value })}
                    className="input-field"
                  >
                    {storeTemplateOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Category</label>
                  <select
                    value={newStore.category}
                    onChange={(e) => setNewStore({ ...newStore, category: e.target.value })}
                    className="input-field"
                  >
                    {STORE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Assign Owner</label>
                <select
                  value={newStore.ownerId}
                  onChange={(e) => setNewStore({ ...newStore, ownerId: e.target.value })}
                  className="input-field"
                >
                  <option value="">Current Admin ({user.username})</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-dz-text">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newStore.isFeatured}
                    onChange={(e) => setNewStore({ ...newStore, isFeatured: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Featured
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newStore.isVerified}
                    onChange={(e) => setNewStore({ ...newStore, isVerified: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Verified
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newStore.showAds}
                    onChange={(e) => setNewStore({ ...newStore, showAds: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Show Platform Ads
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAddStoreOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={creatingStore} className="btn-primary">
                  {creatingStore && <Loader2 className="h-4 w-4 animate-spin" />}
                  Launch Website
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload / Edit Template Modal */}
      {tplModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setTplModalOpen(false)}
        >
          <div
            className="card-surface max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-dz-text">
                  {editingTpl ? `Edit Template: ${editingTpl.name}` : 'Upload New Template'}
                </h3>
                <p className="text-xs text-dz-muted">Import a .json manifest or .html file, or fill details manually.</p>
              </div>
              <div className="flex items-center gap-2">
                {!editingTpl && (
                  <>
                    <input
                      ref={fileImportRef}
                      type="file"
                      accept=".json,.html,.htm"
                      className="hidden"
                      onChange={(e) => handleImportTemplateFile(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      onClick={() => fileImportRef.current?.click()}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Upload className="h-3.5 w-3.5" /> Import .JSON / .HTML
                    </button>
                  </>
                )}
                <button onClick={() => setTplModalOpen(false)} className="rounded-lg p-1 text-dz-muted hover:bg-dz-elevated">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveTemplate} className="space-y-4">
              {!editingTpl && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTplForm({ ...tplForm, kind: 'preset' })}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      tplForm.kind === 'preset'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                        : 'border-dz-border bg-dz-elevated text-dz-muted'
                    }`}
                  >
                    Preset Theme (Uses Built-in Cart)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTplForm({ ...tplForm, kind: 'custom_html' })}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      tplForm.kind === 'custom_html'
                        ? 'border-sky-500 bg-sky-500/15 text-sky-500'
                        : 'border-dz-border bg-dz-elevated text-dz-muted'
                    }`}
                  >
                    Custom HTML / CSS Template
                  </button>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Template Name *</label>
                  <input
                    required
                    value={tplForm.name}
                    onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })}
                    className="input-field"
                    placeholder="Obsidian Luxe"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Badge Label</label>
                  <input
                    value={tplForm.badge}
                    onChange={(e) => setTplForm({ ...tplForm, badge: e.target.value })}
                    className="input-field"
                    placeholder="NEW / CUSTOM / PRO"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Tagline</label>
                <input
                  value={tplForm.tagline}
                  onChange={(e) => setTplForm({ ...tplForm, tagline: e.target.value })}
                  className="input-field"
                  placeholder="Sleek monochrome storefront built for modern brands"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Description</label>
                <textarea
                  rows={2}
                  value={tplForm.description}
                  onChange={(e) => setTplForm({ ...tplForm, description: e.target.value })}
                  className="input-field"
                />
              </div>

              <ImageUploadInput
                label="Preview Cover Image (optional)"
                value={tplForm.previewImage}
                onChange={(previewImage) => setTplForm({ ...tplForm, previewImage })}
                previewClassName="h-20 w-full rounded-xl object-cover"
              />

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Base Layout</label>
                  <select
                    value={tplForm.baseTemplate}
                    onChange={(e) =>
                      setTplForm({ ...tplForm, baseTemplate: e.target.value as 'dijla' | 'minimal' | 'noir' | 'atelier' })
                    }
                    className="input-field"
                  >
                    <option value="dijla">Dijla Fresh Market</option>
                    <option value="minimal">Minimal Luxe</option>
                    <option value="noir">Noir Atelier (Dark Fashion)</option>
                    <option value="atelier">Atelier Family (10 themed styles)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Primary Color</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={tplForm.defaultThemeColor}
                      onChange={(e) => setTplForm({ ...tplForm, defaultThemeColor: e.target.value })}
                      className="h-9 w-10 shrink-0 rounded border border-dz-border bg-transparent"
                    />
                    <input
                      value={tplForm.defaultThemeColor}
                      onChange={(e) => setTplForm({ ...tplForm, defaultThemeColor: e.target.value })}
                      className="input-field py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Accent Color</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={tplForm.defaultAccentColor}
                      onChange={(e) => setTplForm({ ...tplForm, defaultAccentColor: e.target.value })}
                      className="h-9 w-10 shrink-0 rounded border border-dz-border bg-transparent"
                    />
                    <input
                      value={tplForm.defaultAccentColor}
                      onChange={(e) => setTplForm({ ...tplForm, defaultAccentColor: e.target.value })}
                      className="input-field py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">
                  Features List (one per line)
                </label>
                <textarea
                  rows={3}
                  value={tplForm.featuresText}
                  onChange={(e) => setTplForm({ ...tplForm, featuresText: e.target.value })}
                  className="input-field font-mono text-xs"
                />
              </div>

              {tplForm.kind === 'custom_html' && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-dz-muted">
                      HTML Template Source (uses {'{{storeName}}'}, {'{{#products}}...{{/products}}'})
                    </label>
                    <Link href="/template-maker" target="_blank" className="text-[11px] font-bold text-sky-500 hover:underline">
                      Placeholders Guide ↗
                    </Link>
                  </div>
                  <textarea
                    rows={10}
                    value={tplForm.htmlContent}
                    onChange={(e) => setTplForm({ ...tplForm, htmlContent: e.target.value })}
                    className="input-field font-mono text-[11px] leading-relaxed"
                    spellCheck={false}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-4 text-xs font-semibold text-dz-text">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={tplForm.isFlagship}
                    onChange={(e) => setTplForm({ ...tplForm, isFlagship: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Mark as Flagship
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={tplForm.isHidden}
                    onChange={(e) => setTplForm({ ...tplForm, isHidden: e.target.checked })}
                    className="accent-sky-500"
                  />
                  Hidden from merchants
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTplModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingTpl} className="btn-primary">
                  {savingTpl && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingTpl ? 'Save Template' : 'Upload & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Ad Modal */}
      {adModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setAdModalOpen(false)}
        >
          <div
            className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-dz-text">
                {editingAd ? 'Edit Platform Ad' : 'Create New Platform Ad'}
              </h3>
              <button onClick={() => setAdModalOpen(false)} className="rounded-lg p-1 text-dz-muted hover:bg-dz-elevated">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAd} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Ad Title *</label>
                <input
                  required
                  value={adForm.title}
                  onChange={(e) => setAdForm({ ...adForm, title: e.target.value })}
                  className="input-field"
                  placeholder="Promote your shop on Devzard!"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Description</label>
                <textarea
                  rows={2}
                  value={adForm.description}
                  onChange={(e) => setAdForm({ ...adForm, description: e.target.value })}
                  className="input-field"
                />
              </div>
              <ImageUploadInput
                label="Background Image (optional)"
                value={adForm.imageUrl}
                onChange={(imageUrl) => setAdForm({ ...adForm, imageUrl })}
                previewClassName="h-20 w-full rounded-xl object-cover"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Button Text</label>
                  <input
                    value={adForm.ctaText}
                    onChange={(e) => setAdForm({ ...adForm, ctaText: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Badge Text</label>
                  <input
                    value={adForm.badgeText}
                    onChange={(e) => setAdForm({ ...adForm, badgeText: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-dz-muted">Link URL</label>
                <input
                  value={adForm.linkUrl}
                  onChange={(e) => setAdForm({ ...adForm, linkUrl: e.target.value })}
                  className="input-field"
                  placeholder="https://... or /templates"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Placement</label>
                  <select
                    value={adForm.placement}
                    onChange={(e) => setAdForm({ ...adForm, placement: e.target.value as AdPlacement })}
                    className="input-field"
                  >
                    <option value="both">Explore &amp; Storefronts</option>
                    <option value="explore">Explore Page Only</option>
                    <option value="storefront">Merchant Websites Only</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-dz-muted">Target Website</label>
                  <select
                    value={adForm.targetStoreId}
                    onChange={(e) => setAdForm({ ...adForm, targetStoreId: e.target.value })}
                    className="input-field"
                  >
                    <option value="">All Websites</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.storeName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-dz-text">
                <input
                  type="checkbox"
                  checked={adForm.isActive}
                  onChange={(e) => setAdForm({ ...adForm, isActive: e.target.checked })}
                  className="accent-sky-500"
                />
                Active immediately
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAdModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={savingAd} className="btn-primary">
                  {savingAd && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingAd ? 'Save Ad' : 'Publish Ad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
