'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Search,
  Heart,
  Bookmark,
  Share2,
  X,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  BadgeCheck,
  Sparkles,
  ArrowRight,
  Mail,
  Phone,
  ShoppingCart,
  Leaf,
  Sprout,
  Truck,
  PackageCheck,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import type { Ad, Product, Store, TemplateRecord } from '@/lib/types';
import { formatPrice, formatStoreUrl } from '@/lib/constants';
import { renderCustomTemplateHtml } from '@/lib/templates';
import { SafeImage } from '@/components/SafeImage';
import { AdBanner } from '@/components/AdBanner';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';
import { DijlaStorefront } from './DijlaStorefront';
import { NoirStorefront } from './NoirStorefront';
import { AtelierStorefront } from './AtelierStorefront';

interface StorefrontRendererProps {
  store: Store;
  products: Product[];
  ads?: Ad[];
  templateRecord?: TemplateRecord | null;
  previewMode?: boolean;
  initialLiked?: boolean;
  initialBookmarked?: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export function StorefrontRenderer({
  store,
  products,
  ads = [],
  templateRecord = null,
  previewMode = false,
  initialLiked = false,
  initialBookmarked = false,
}: StorefrontRendererProps) {
  // Custom uploaded HTML template — rendered safely inside a sandboxed iframe!
  const customHtmlDoc = useMemo(() => {
    if (templateRecord?.kind === 'custom_html' && templateRecord.htmlContent) {
      return renderCustomTemplateHtml(templateRecord.htmlContent, store, products, ads);
    }
    return null;
  }, [templateRecord, store, products, ads]);

  const effectiveLayout = templateRecord?.baseTemplate || store.template;
  const { user, refreshAuth } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(store.likesCount || 0);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [orderPlaced, setOrderPlaced] = useState<{ orderNumber: string; totalAmount: number } | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');

  const isDark = store.themeMode === 'dark';
  const primary = store.themeColor || '#7c3aed';
  const accent = store.accentColor || '#f59e0b';
  const fontClass =
    store.fontStyle === 'serif' ? 'font-editorial' : store.fontStyle === 'mono' ? 'font-tech' : 'font-sans';

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, search, selectedCategory]);

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const cartTotal = cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0);

  const addToCart = (product: Product) => {
    if (previewMode) {
      toast(`Preview: Added "${product.name}" to cart`, 'info');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(99, next[idx].quantity + 1) };
        return next;
      }
      return [...prev, { product, quantity: 1 }];
    });
    toast(`Added ${product.name} to cart`, 'success');
    setCartOpen(true);
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleLike = async () => {
    if (previewMode) return;
    if (!user) {
      toast('Log in to like this store.', 'info');
      return;
    }
    const res = await fetch(`/api/stores/${store.id}/like`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setLiked(data.liked);
      setLikesCount(data.likesCount);
      refreshAuth();
    }
  };

  const handleBookmark = async () => {
    if (previewMode) return;
    if (!user) {
      toast('Log in to bookmark this store.', 'info');
      return;
    }
    const res = await fetch(`/api/stores/${store.id}/bookmark`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setBookmarked(data.bookmarked);
      toast(data.bookmarked ? 'Store bookmarked!' : 'Removed from bookmarks', 'success');
      refreshAuth();
    }
  };

  const handleShare = () => {
    if (previewMode) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
      toast('Store link copied to clipboard!', 'success');
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmittingOrder(true);
    try {
      const res = await fetch(`/api/stores/${store.id}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress,
          notes,
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not place order', 'error');
        return;
      }
      setOrderPlaced({ orderNumber: data.order.orderNumber, totalAmount: data.order.totalAmount });
      setCart([]);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setShippingAddress('');
      setNotes('');
      toast(`Order ${data.order.orderNumber} placed!`, 'success');
    } catch {
      toast('Order failed. Please try again.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const isDijla = effectiveLayout === 'dijla';
  const surface = isDark
    ? 'bg-slate-950 text-slate-100'
    : isDijla
      ? 'bg-[#f7f5ec] text-[#252b25]'
      : 'bg-slate-50 text-slate-900';
  const cardBg = isDark
    ? 'bg-slate-900 border-slate-800'
    : isDijla
      ? 'bg-white/90 border-[#e8e9e1] backdrop-blur-sm'
      : 'bg-white border-slate-200/80';
  const navBg = isDark
    ? 'bg-slate-950/90 border-slate-800'
    : isDijla
      ? 'bg-[#f7f5ec]/88 border-[#e8e9e1]'
      : 'bg-white/90 border-slate-200/80';
  const mutedText = isDark ? 'text-slate-400' : isDijla ? 'text-[#6b7066]' : 'text-slate-500';

  if (customHtmlDoc) {
    return (
      <div className="w-full overflow-hidden rounded-xl bg-white">
        <iframe
          title={`${store.storeName} Storefront`}
          srcDoc={customHtmlDoc}
          sandbox="allow-scripts allow-popups"
          className={`w-full border-0 ${previewMode ? 'h-[680px]' : 'min-h-screen h-[100vh]'}`}
        />
      </div>
    );
  }

  // Render the dark-luxe Noir Atelier storefront for fashion & beauty labels!
  if (effectiveLayout === 'noir') {
    return (
      <NoirStorefront
        store={store}
        products={products}
        ads={ads}
        previewMode={previewMode}
        initialLiked={initialLiked}
        initialBookmarked={initialBookmarked}
      />
    );
  }

  // Render an Atelier-family themed storefront (Velvet, Pulse, Bloom, Terra, ...)
  if (effectiveLayout === 'atelier') {
    return (
      <AtelierStorefront
        store={store}
        products={products}
        ads={ads}
        previewMode={previewMode}
        initialLiked={initialLiked}
        initialBookmarked={initialBookmarked}
        variantId={templateRecord?.id || store.template}
      />
    );
  }

  // Render the exact full dawooddemo.vercel.app (store branch) website for the Dijla template!
  if (isDijla) {
    return (
      <DijlaStorefront
        store={store}
        products={products}
        ads={ads}
        previewMode={previewMode}
        initialLiked={initialLiked}
        initialBookmarked={initialBookmarked}
      />
    );
  }

  return (
    <div className={`dz-storefront-scope ${surface} ${fontClass} ${previewMode ? 'min-h-[600px] rounded-xl overflow-hidden' : 'min-h-screen'}`}>
      {/* Announcement Bar */}
      {store.showAnnouncement && store.announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-semibold tracking-wide text-white"
          style={{ backgroundColor: primary }}
        >
          {store.announcement}
        </div>
      )}

      {/* Store Navbar */}
      <header className={`${previewMode ? 'relative' : 'sticky top-0'} z-30 border-b backdrop-blur-lg ${navBg}`}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {store.logoUrl ? (
              <img
                src={store.logoUrl}
                alt={store.storeName}
                className="h-9 w-9 shrink-0 rounded-xl border border-black/10 object-cover"
              />
            ) : (
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow"
                style={{ backgroundColor: primary }}
              >
                {store.storeName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1">
                <span className="truncate text-base font-extrabold">{store.storeName}</span>
                {store.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-sky-500" />}
              </div>
              <p className={`truncate font-mono text-[10px] ${mutedText}`}>{formatStoreUrl(store.subdomain)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!previewMode && (
              <>
                <button
                  onClick={handleLike}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    liked
                      ? 'border-rose-300 bg-rose-50 text-rose-600'
                      : isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                  <span className="hidden sm:inline">{likesCount}</span>
                </button>
                <button
                  onClick={handleBookmark}
                  className={`rounded-xl border p-2 transition ${
                    bookmarked
                      ? 'border-amber-300 bg-amber-50 text-amber-600'
                      : isDark
                        ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Bookmark Store"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                </button>
                <button
                  onClick={handleShare}
                  className={`rounded-xl border p-2 transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Share Store"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            <button
              onClick={() => !previewMode && setCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow transition hover:opacity-90"
              style={{ backgroundColor: primary }}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="ml-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/25 px-1 text-[11px]">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section — adapts to template */}
      {effectiveLayout === 'minimal' ? (
        <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div className="space-y-5">
            <span
              className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white"
              style={{ backgroundColor: accent }}
            >
              {store.category} Collection
            </span>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">
              {store.heroTitle || store.storeName}
            </h1>
            <p className={`max-w-lg text-base ${mutedText}`}>
              {store.heroSubtitle || store.tagline}
            </p>
            <a
              href="#products"
              className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow transition hover:opacity-90"
              style={{ backgroundColor: primary }}
            >
              {store.heroCtaText || 'Explore Collection'}
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className="overflow-hidden rounded-3xl border border-black/10 shadow-xl">
            <SafeImage
              src={store.heroImage}
              alt={store.storeName}
              fallbackLabel={store.storeName}
              fallbackColor={primary}
              className="h-72 w-full object-cover sm:h-96"
            />
          </div>
        </section>
      ) : (
        <>
          {/* Dijla Fresh Market Hero (ported from store branch) */}
          <section
            className="relative overflow-hidden border-b border-black/5"
            style={
              isDark
                ? {
                    background: `radial-gradient(900px 520px at 12% -8%, ${accent}22, transparent 62%), radial-gradient(800px 480px at 90% 10%, ${primary}44, transparent 60%), #0a0f0c`,
                  }
                : {
                    background: `radial-gradient(1000px 560px at 12% -8%, ${accent}26, transparent 62%), radial-gradient(900px 500px at 92% 4%, #6f9b5524, transparent 58%), #f7f5ec`,
                  }
            }
          >
            <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
              <div className="space-y-5 lg:col-span-6">
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-widest"
                  style={{
                    borderColor: isDark ? `${accent}55` : `${primary}25`,
                    backgroundColor: isDark ? `${accent}18` : 'rgba(255,255,255,0.68)',
                    color: isDark ? accent : primary,
                  }}
                >
                  <Sprout className="h-3.5 w-3.5" />
                  <span>NATURE&apos;S FINEST, DELIVERED</span>
                </div>
                <h1
                  className="font-editorial text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl"
                  style={{ color: isDark ? '#f7f5ec' : primary }}
                >
                  {store.heroTitle || 'Freshness You Can Taste.'}
                </h1>
                <p className={`max-w-lg text-sm leading-relaxed sm:text-base ${mutedText}`}>
                  {store.heroSubtitle ||
                    store.tagline ||
                    "Discover nature's finest selections, carefully curated and delivered fresh to your doorstep."}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#products"
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-90"
                    style={{ backgroundColor: primary }}
                  >
                    {store.heroCtaText || 'Shop Now'}
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#products"
                    className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition hover:opacity-80"
                    style={{
                      borderColor: isDark ? 'rgba(255,255,255,0.22)' : `${primary}35`,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.65)',
                      color: isDark ? '#f7f5ec' : primary,
                    }}
                  >
                    <Leaf className="h-4 w-4" />
                    Explore Fresh Picks
                  </a>
                </div>
                <div className={`flex flex-wrap items-center gap-4 pt-2 text-xs font-medium ${mutedText}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <Sprout className="h-4 w-4" style={{ color: '#6f9b55' }} /> Freshly selected
                  </span>
                  <span className="h-1 w-1 rounded-full bg-current opacity-40" />
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-4 w-4" style={{ color: '#6f9b55' }} /> Doorstep delivery
                  </span>
                </div>
              </div>

              <div className="relative lg:col-span-6">
                <div className="overflow-hidden rounded-[28px] border border-black/10 shadow-2xl">
                  <SafeImage
                    src={store.heroImage || '/templates/dijla/hero.webp'}
                    alt={store.storeName}
                    fallbackLabel={store.storeName}
                    fallbackColor={primary}
                    className="h-72 w-full object-cover sm:h-[410px]"
                  />
                </div>
                <img
                  src="/templates/dijla/brand-seal.webp"
                  alt="Fresh quality seal"
                  className="pointer-events-none absolute -bottom-4 -left-4 hidden h-24 w-24 rounded-full bg-white/95 p-1.5 shadow-xl sm:block"
                />
              </div>
            </div>
          </section>

          {/* Category Showcase Cards (Dijla Collection 01 & 02) */}
          {!previewMode && (
            <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#6f9b55' }}>
                    The fresh collections
                  </p>
                  <h2
                    className="font-editorial mt-1 text-3xl font-medium tracking-tight"
                    style={{ color: isDark ? '#f7f5ec' : primary }}
                  >
                    Shop by Category
                  </h2>
                </div>
                <a href="#products" className="inline-flex items-center gap-1 text-xs font-semibold hover:underline" style={{ color: isDark ? accent : primary }}>
                  View all products <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                {[
                  {
                    idx: 'COLLECTION 01',
                    title: categories[1] || 'Fresh Fruits',
                    desc: 'Handpicked seasonal favourites bursting with natural flavour.',
                    img: '/templates/dijla/category-fruit.webp',
                    bg: isDark ? '#1a221d' : '#f1ede0',
                  },
                  {
                    idx: 'COLLECTION 02',
                    title: categories[2] || 'Garden Vegetables',
                    desc: 'Crisp everyday greens and staples packed with care.',
                    img: '/templates/dijla/category-vegetables.webp',
                    bg: isDark ? '#16201a' : '#e6ede3',
                  },
                ].map((c) => (
                  <button
                    key={c.idx}
                    type="button"
                    onClick={() => {
                      if (categories.includes(c.title)) setSelectedCategory(c.title);
                      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group grid grid-cols-12 items-center gap-4 overflow-hidden rounded-3xl border border-black/5 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg sm:p-5"
                    style={{ backgroundColor: c.bg }}
                  >
                    <div className="col-span-5 overflow-hidden rounded-2xl">
                      <img
                        src={c.img}
                        alt={c.title}
                        className="h-32 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-40"
                      />
                    </div>
                    <div className="col-span-7 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: '#6f9b55' }}>
                        {c.idx}
                      </span>
                      <h3 className="font-editorial text-2xl font-medium" style={{ color: isDark ? '#f7f5ec' : primary }}>
                        {c.title}
                      </h3>
                      <p className={`text-xs leading-relaxed ${mutedText}`}>{c.desc}</p>
                      <span
                        className="inline-flex items-center gap-1 pt-1 text-xs font-bold"
                        style={{ color: isDark ? accent : primary }}
                      >
                        Explore Now <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Main Content */}
      <main id="products" className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
        {/* Devzard Admin Ads (when active & enabled for this store) */}
        {store.showAds && ads.length > 0 && (
          <div className="space-y-3">
            {ads.slice(0, 1).map((ad) => (
              <AdBanner key={ad.id} ad={ad} compact />
            ))}
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">Our Products</h2>
            <p className={`text-sm ${mutedText}`}>{store.tagline || store.description}</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className={`w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm outline-none transition ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder-slate-500 focus:border-sky-500'
                  : 'border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-sky-500'
              }`}
            />
          </div>
        </div>

        {/* Category Pills */}
        {categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'text-white shadow-sm'
                      : isDark
                        ? 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
                        : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                  style={active ? { backgroundColor: primary } : undefined}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className={`rounded-2xl border border-dashed py-16 text-center ${cardBg}`}>
            <ShoppingCart className={`mx-auto h-10 w-10 ${mutedText}`} />
            <p className="mt-3 font-semibold">No products found</p>
            <p className={`mt-1 text-sm ${mutedText}`}>
              {products.length === 0
                ? 'Add products from your Merchant Admin Editor to start selling!'
                : 'Try clearing your search or selecting another category.'}
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              previewMode ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {filteredProducts.map((product) => {
              const discountPct =
                product.oldPrice > product.price && product.oldPrice > 0
                  ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
                  : 0;
              return (
                <div
                  key={product.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${cardBg}`}
                >
                  <button
                    type="button"
                    onClick={() => !previewMode && setQuickViewProduct(product)}
                    className="relative block aspect-square overflow-hidden bg-slate-100 text-left"
                  >
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackLabel={product.name}
                      fallbackColor={primary}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                      {product.badge && (
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow"
                          style={{ backgroundColor: accent }}
                        >
                          {product.badge}
                        </span>
                      )}
                      {discountPct > 0 && !product.badge?.includes('%') && (
                        <span className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-1 flex-col p-4">
                    <span className={`text-[11px] font-semibold uppercase tracking-wide ${mutedText}`}>
                      {product.category}
                    </span>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug">{product.name}</h3>
                    <p className={`mt-1 line-clamp-2 flex-1 text-xs ${mutedText}`}>{product.description}</p>

                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="text-base font-extrabold" style={{ color: isDark ? accent : primary }}>
                        {formatPrice(product.price, store.currency)}
                      </span>
                      {product.oldPrice > product.price && (
                        <span className={`text-xs line-through ${mutedText}`}>
                          {formatPrice(product.oldPrice, store.currency)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-medium ${
                          product.stock > 0 ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                      </span>
                      <button
                        type="button"
                        disabled={product.stock <= 0 && !previewMode}
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-40"
                        style={{ backgroundColor: primary }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Dijla Brand Promise & Promo Banner */}
        {isDijla && !previewMode && (
          <>
            <section className="pt-4">
              <div className="mb-6 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: '#6f9b55' }}>
                  The {store.storeName} difference
                </p>
                <h2
                  className="font-editorial mt-1 text-3xl font-medium tracking-tight"
                  style={{ color: isDark ? '#f7f5ec' : primary }}
                >
                  Freshness, with care.
                </h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { icon: Sprout, title: 'Fresh selection', body: 'Handpicked items chosen with flavour and freshness in mind.' },
                  { icon: ShieldCheck, title: 'Quality you can trust', body: 'Clear product details and straightforward pricing.' },
                  { icon: PackageCheck, title: 'Carefully packed', body: 'Thoughtful packing for every order delivered to you.' },
                  { icon: Truck, title: 'Doorstep delivery', body: 'Your favourites, delivered straight to your home.' },
                ].map((item) => (
                  <article key={item.title} className={`rounded-2xl border p-5 ${cardBg}`}>
                    <item.icon className="h-7 w-7" style={{ color: isDark ? accent : primary }} strokeWidth={1.4} />
                    <h3 className="font-editorial mt-3 text-xl font-medium" style={{ color: isDark ? '#f7f5ec' : primary }}>
                      {item.title}
                    </h3>
                    <p className={`mt-1 text-xs leading-relaxed ${mutedText}`}>{item.body}</p>
                  </article>
                ))}
              </div>
            </section>

            <section
              className="grid items-center gap-6 overflow-hidden rounded-[28px] p-6 text-white shadow-xl md:grid-cols-12 md:p-10"
              style={{ background: `linear-gradient(135deg, ${primary} 0%, #0f291d 100%)` }}
            >
              <div className="space-y-3 md:col-span-7">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
                  Everyday goodness
                </p>
                <h2 className="font-editorial text-3xl font-medium leading-tight sm:text-4xl">
                  Good Food. Better Living.
                </h2>
                <p className="max-w-lg text-sm text-white/80">
                  Bring home the goodness of carefully selected favourites from {store.storeName}.
                </p>
                <a
                  href="#products"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f7f5ec] px-5 py-2.5 text-xs font-bold text-[#163d2b] shadow transition hover:opacity-90"
                >
                  Shop Fresh <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
              <div className="overflow-hidden rounded-2xl md:col-span-5">
                <img
                  src="/templates/dijla/vegetables.webp"
                  alt="Fresh seasonal showcase"
                  className="h-52 w-full object-cover md:h-64"
                />
              </div>
            </section>
          </>
        )}

        {/* Store About */}
        <section className={`grid gap-6 rounded-2xl border p-6 md:grid-cols-3 ${cardBg}`}>
          <div className="md:col-span-2">
            <h3 className="text-lg font-bold">About {store.storeName}</h3>
            <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>{store.description || store.tagline}</p>
          </div>
          <div className="space-y-2 text-sm">
            <h4 className="font-bold">Contact Store</h4>
            {store.contactEmail && (
              <p className={`flex items-center gap-2 text-xs ${mutedText}`}>
                <Mail className="h-3.5 w-3.5" /> {store.contactEmail}
              </p>
            )}
            {store.contactPhone && (
              <p className={`flex items-center gap-2 text-xs ${mutedText}`}>
                <Phone className="h-3.5 w-3.5" /> {store.contactPhone}
              </p>
            )}
            {!store.contactEmail && !store.contactPhone && (
              <p className={`text-xs ${mutedText}`}>Hosted on Devzard · {formatStoreUrl(store.subdomain)}</p>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={`mt-8 border-t py-6 text-center text-xs ${isDark ? 'border-slate-800' : 'border-slate-200'} ${mutedText}`}>
        <p>
          © {new Date().getFullYear()} <strong className={isDark ? 'text-white' : 'text-slate-800'}>{store.storeName}</strong>
          {' · '}
          Powered by{' '}
          <Link href="/" className="font-bold underline hover:opacity-80" style={{ color: primary }}>
            Devzard
          </Link>
          {' — Launch your own free store!'}
        </p>
      </footer>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            className={`relative grid w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl sm:grid-cols-2 ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setQuickViewProduct(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-slate-700 shadow hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="aspect-square bg-slate-100">
              <SafeImage
                src={quickViewProduct.imageUrl}
                alt={quickViewProduct.name}
                fallbackLabel={quickViewProduct.name}
                fallbackColor={primary}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6">
              <div>
                <span className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>
                  {quickViewProduct.category}
                </span>
                <h3 className="mt-1 text-xl font-extrabold">{quickViewProduct.name}</h3>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold" style={{ color: isDark ? accent : primary }}>
                    {formatPrice(quickViewProduct.price, store.currency)}
                  </span>
                  {quickViewProduct.oldPrice > quickViewProduct.price && (
                    <span className={`text-sm line-through ${mutedText}`}>
                      {formatPrice(quickViewProduct.oldPrice, store.currency)}
                    </span>
                  )}
                </div>
                <p className={`mt-4 text-sm leading-relaxed ${mutedText}`}>{quickViewProduct.description}</p>
              </div>
              <button
                onClick={() => {
                  addToCart(quickViewProduct);
                  setQuickViewProduct(null);
                }}
                disabled={quickViewProduct.stock <= 0}
                className="mt-6 w-full rounded-xl py-3 text-sm font-bold text-white shadow transition hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: primary }}
              >
                {quickViewProduct.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm" onClick={() => setCartOpen(false)}>
          <div
            className={`flex h-full w-full max-w-md flex-col border-l shadow-2xl ${cardBg}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between border-b px-5 py-4 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <h3 className="flex items-center gap-2 text-base font-bold">
                <ShoppingBag className="h-5 w-5" style={{ color: primary }} />
                Your Cart ({cartCount})
              </h3>
              <button onClick={() => setCartOpen(false)} className="rounded-lg p-1 hover:bg-slate-100 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className={`mx-auto h-10 w-10 ${mutedText}`} />
                  <p className="mt-3 font-semibold">Your cart is empty</p>
                  <p className={`mt-1 text-xs ${mutedText}`}>Add some products to place an order.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className={`flex gap-3 rounded-xl border p-3 ${isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'}`}
                    >
                      <SafeImage
                        src={product.imageUrl}
                        alt={product.name}
                        fallbackColor={primary}
                        className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{product.name}</p>
                        <p className="text-xs font-semibold" style={{ color: isDark ? accent : primary }}>
                          {formatPrice(product.price, store.currency)}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            onClick={() => updateCartQty(product.id, -1)}
                            className="rounded border border-slate-300 p-1 hover:bg-slate-200 hover:text-slate-900"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold">{quantity}</span>
                          <button
                            onClick={() => updateCartQty(product.id, 1)}
                            className="rounded border border-slate-300 p-1 hover:bg-slate-200 hover:text-slate-900"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => removeFromCart(product.id)}
                            className="ml-auto text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className={`border-t p-5 ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="mb-3 flex items-center justify-between text-base font-extrabold">
                  <span>Subtotal</span>
                  <span>{formatPrice(cartTotal, store.currency)}</span>
                </div>
                <button
                  onClick={() => {
                    setCartOpen(false);
                    setOrderPlaced(null);
                    setCheckoutOpen(true);
                  }}
                  className="w-full rounded-xl py-3 text-sm font-bold text-white shadow transition hover:opacity-90"
                  style={{ backgroundColor: primary }}
                >
                  Proceed to Checkout (Cash on Delivery)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setCheckoutOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {orderPlaced ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
                <h3 className="mt-3 text-xl font-extrabold">Order Confirmed!</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Order <span className="font-mono font-bold text-slate-900">{orderPlaced.orderNumber}</span> for{' '}
                  <strong>{formatPrice(orderPlaced.totalAmount, store.currency)}</strong> has been sent to {store.storeName}.
                </p>
                <button
                  onClick={() => setCheckoutOpen(false)}
                  className="mt-6 rounded-xl px-6 py-2.5 text-sm font-bold text-white"
                  style={{ backgroundColor: primary }}
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-extrabold">Checkout — {store.storeName}</h3>
                    <p className="text-xs text-slate-500">Payment Method: Cash on Delivery</p>
                  </div>
                  <button type="button" onClick={() => setCheckoutOpen(false)} className="rounded-lg p-1 hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="input-field"
                      placeholder="Ali Raza"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Phone Number *</label>
                    <input
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="input-field"
                      placeholder="+92 300 1234567"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email (optional)</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="input-field"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Shipping Address *</label>
                  <textarea
                    required
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="input-field"
                    placeholder="House, Street, Area, City"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Order Notes (optional)</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="input-field"
                    placeholder="Preferred delivery time, size note..."
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm font-bold">
                  <span>Order Total ({cartCount} items)</span>
                  <span>{formatPrice(cartTotal, store.currency)}</span>
                </div>

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="w-full rounded-xl py-3 text-sm font-bold text-white shadow transition hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: primary }}
                >
                  {submittingOrder ? 'Placing Order...' : 'Place Order Now'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
