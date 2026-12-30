'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  ShoppingBag,
  Heart,
  Bookmark,
  Share2,
  X,
  Plus,
  Minus,
  Trash2,
  Eye,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Truck,
  ShieldCheck,
  Wallet,
  PackageCheck,
  Mail,
  Phone,
  CheckCircle2,
  Gem,
} from 'lucide-react';
import type { Ad, Product, Store } from '@/lib/types';
import { formatPrice, formatStoreUrl } from '@/lib/constants';
import { SafeImage } from '@/components/SafeImage';
import { AdBanner } from '@/components/AdBanner';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

interface AtelierStorefrontProps {
  store: Store;
  products: Product[];
  ads?: Ad[];
  previewMode?: boolean;
  initialLiked?: boolean;
  initialBookmarked?: boolean;
  variantId?: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

type SortKey = 'featured' | 'price-low' | 'price-high' | 'name';
type HeroVariant = 'fullbleed' | 'split' | 'bold' | 'centered' | 'minimal';

interface AtelierConfig {
  hero: HeroVariant;
  spotlight: boolean;
  collections: boolean;
  promises: boolean;
  cardAspect: string;
  cardRadius: string;
  eyebrow: string;
}

const DEFAULT_CONFIG: AtelierConfig = {
  hero: 'split',
  spotlight: false,
  collections: true,
  promises: true,
  cardAspect: 'aspect-[3/4]',
  cardRadius: 'rounded-2xl',
  eyebrow: 'New Season',
};

const ATELIER_CONFIGS: Record<string, AtelierConfig> = {
  velvet: { hero: 'fullbleed', spotlight: true, collections: true, promises: true, cardAspect: 'aspect-[3/4]', cardRadius: 'rounded-3xl', eyebrow: 'The Velvet Edit' },
  sahara: { hero: 'split', spotlight: false, collections: true, promises: false, cardAspect: 'aspect-square', cardRadius: 'rounded-2xl', eyebrow: 'Sun-Drenched Essentials' },
  pulse: { hero: 'bold', spotlight: true, collections: false, promises: true, cardAspect: 'aspect-square', cardRadius: 'rounded-none', eyebrow: 'Next-Gen Gear' },
  bloom: { hero: 'split', spotlight: false, collections: true, promises: true, cardAspect: 'aspect-[3/4]', cardRadius: 'rounded-2xl', eyebrow: 'Picked Fresh Daily' },
  orbit: { hero: 'centered', spotlight: false, collections: false, promises: false, cardAspect: 'aspect-[16/10]', cardRadius: 'rounded-2xl', eyebrow: 'Digital Drops' },
  terra: { hero: 'split', spotlight: true, collections: true, promises: true, cardAspect: 'aspect-square', cardRadius: 'rounded-xl', eyebrow: 'Handmade for Home' },
  golden: { hero: 'centered', spotlight: true, collections: true, promises: true, cardAspect: 'aspect-[3/4]', cardRadius: 'rounded-3xl', eyebrow: 'Fine Pieces, Forever' },
  wave: { hero: 'bold', spotlight: false, collections: true, promises: true, cardAspect: 'aspect-[3/4]', cardRadius: 'rounded-xl', eyebrow: 'Move More, Live Loud' },
  mono: { hero: 'minimal', spotlight: false, collections: false, promises: false, cardAspect: 'aspect-square', cardRadius: 'rounded-none', eyebrow: 'Less, But Better' },
  imperial: { hero: 'fullbleed', spotlight: true, collections: true, promises: true, cardAspect: 'aspect-[3/4]', cardRadius: 'rounded-2xl', eyebrow: 'The Imperial Collection' },
};

function isHex6(v?: string | null): boolean {
  return !!v && /^#[0-9a-fA-F]{6}$/.test(v.trim());
}

function onAccent(hex: string): string {
  if (!isHex6(hex)) return '#111111';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#111111' : '#ffffff';
}

function discountPct(p: Product): number {
  return p.oldPrice > p.price && p.oldPrice > 0 ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
}

function productBadge(p: Product): string {
  if (p.badge && p.badge.trim()) return p.badge.trim();
  const pct = discountPct(p);
  return pct > 0 ? `-${pct}%` : '';
}

const PROMISES = [
  { icon: Wallet, title: 'Cash on Delivery', sub: 'Pay when your order arrives' },
  { icon: Truck, title: 'Fast Nationwide Shipping', sub: 'Carefully packed & tracked' },
  { icon: ShieldCheck, title: 'Authenticity Guaranteed', sub: 'Checked before dispatch' },
  { icon: PackageCheck, title: 'Easy Store Support', sub: 'Real help, every day' },
];

export function AtelierStorefront({
  store,
  products,
  ads = [],
  previewMode = false,
  initialLiked = false,
  initialBookmarked = false,
  variantId,
}: AtelierStorefrontProps) {
  const { user, refreshAuth } = useAuth();
  const { toast } = useToast();
  const config = ATELIER_CONFIGS[variantId || ''] || DEFAULT_CONFIG;

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sort, setSort] = useState<SortKey>('featured');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickQty, setQuickQty] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<'cart' | 'checkout'>('cart');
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

  const isDark = store.themeMode !== 'light';
  const accent = isHex6(store.accentColor) ? (store.accentColor as string) : '#7c3aed';
  const primary = isHex6(store.themeColor) ? (store.themeColor as string) : '#18181b';
  const accentText = onAccent(accent);
  const headingFont =
    store.fontStyle === 'mono' ? 'font-mono' : store.fontStyle === 'sans' ? 'font-sans' : 'font-serif';

  const pageBg = isDark ? 'bg-[#0b0b10] text-zinc-100' : 'bg-[#fbfaf7] text-zinc-900';
  const mutedText = isDark ? 'text-zinc-400' : 'text-zinc-600';
  const headerBg = isDark
    ? 'bg-black/85 border-white/10 text-zinc-100'
    : 'bg-[#fbfaf7]/90 border-zinc-900/10 text-zinc-900';
  const cardBg = isDark ? 'bg-zinc-900/80 border-white/10' : 'bg-white border-zinc-900/10 shadow-sm';
  const subtleBg = isDark ? 'bg-white/[0.04] border-white/10' : 'bg-black/[0.03] border-zinc-900/10';
  const inputCls = isDark
    ? 'border-white/15 bg-white/[0.04] text-zinc-100 placeholder:text-zinc-500 focus:border-white/40'
    : 'border-zinc-900/15 bg-white text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900/40';
  const panelBg = isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-white text-zinc-900';
  const borderCls = isDark ? 'border-white/10' : 'border-zinc-900/10';
  const accentBtnStyle = { backgroundColor: accent, color: accentText } as React.CSSProperties;

  const scrollToId = (id: string) => {
    if (previewMode) return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const p of products) if (p.category) set.add(p.category);
    return Array.from(set);
  }, [products]);

  const collectionCards = useMemo(() => {
    const byCat = new Map<string, { name: string; count: number; imageUrl: string }>();
    for (const p of products) {
      if (!p.category) continue;
      const existing = byCat.get(p.category);
      if (existing) existing.count += 1;
      else byCat.set(p.category, { name: p.category, count: 1, imageUrl: p.imageUrl });
    }
    return Array.from(byCat.values()).slice(0, 4);
  }, [products]);

  const spotlight = useMemo(() => {
    if (!config.spotlight || products.length === 0) return null;
    return (
      products.find((p) => p.isFeatured) ||
      products.find((p) => (p.badge || '').toUpperCase().includes('BESTSELLER')) ||
      products.find((p) => discountPct(p) >= 20) ||
      products[0]
    );
  }, [products, config.spotlight]);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((p) => {
      const catOk = selectedCategory === 'All' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
    const sorted = [...filtered];
    switch (sort) {
      case 'price-low':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        sorted.sort((a, b) => Number(b.isFeatured || false) - Number(a.isFeatured || false));
    }
    return sorted;
  }, [products, selectedCategory, search, sort]);

  const cartCount = cart.reduce((acc, i) => acc + i.quantity, 0);
  const cartTotal = cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0);

  const addToCart = (product: Product, qty = 1) => {
    if (previewMode) {
      toast(`Preview: Added "${product.name}" to your bag`, 'info');
      return;
    }
    if (product.stock <= 0) {
      toast('This item is sold out.', 'error');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(99, next[idx].quantity + qty) };
        return next;
      }
      return [...prev, { product, quantity: qty }];
    });
    setQuickViewProduct(null);
    setOrderPlaced(null);
    setCartStep('cart');
    setCartOpen(true);
    toast(`Added ${product.name} to your bag`, 'success');
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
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
    if (previewMode) {
      toast('Preview mode: checkout is disabled.', 'info');
      return;
    }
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

  const pickCategory = (cat: string) => {
    setSelectedCategory(cat);
    scrollToId('atelier-shop');
  };

  const visibleAds = store.showAds ? ads : [];
  const monogram = (store.storeName || 'A').trim().charAt(0).toUpperCase();
  const heroTitle = store.heroTitle || store.storeName;
  const heroSubtitle = store.heroSubtitle || store.tagline;
  const eyebrow = `${config.eyebrow}${store.category ? ` — ${store.category}` : ''}`;

  const statsRow = (darkHero: boolean) => (
    <div className={`flex flex-wrap gap-10 border-t pt-6 ${darkHero ? 'border-white/15' : borderCls}`}>
      <div>
        <p className={`text-2xl font-bold ${headingFont}`}>{products.length}</p>
        <p className={`mt-1 text-[10px] font-bold uppercase tracking-[0.22em] ${darkHero ? 'text-zinc-400' : mutedText}`}>Pieces</p>
      </div>
      <div>
        <p className={`text-2xl font-bold ${headingFont}`}>{likesCount.toLocaleString()}</p>
        <p className={`mt-1 text-[10px] font-bold uppercase tracking-[0.22em] ${darkHero ? 'text-zinc-400' : mutedText}`}>Likes</p>
      </div>
      <div>
        <p className={`text-2xl font-bold ${headingFont}`}>{(store.views || 0).toLocaleString()}</p>
        <p className={`mt-1 text-[10px] font-bold uppercase tracking-[0.22em] ${darkHero ? 'text-zinc-400' : mutedText}`}>Views</p>
      </div>
    </div>
  );

  const heroCtas = (darkHero: boolean) => (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => scrollToId('atelier-shop')}
        className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow-lg transition hover:brightness-110"
        style={accentBtnStyle}
      >
        {store.heroCtaText || 'Shop Now'}
        <ArrowRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => scrollToId('atelier-about')}
        className={`inline-flex items-center gap-2 rounded-full border px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition hover:opacity-75 ${
          darkHero ? 'border-white/35 text-white hover:bg-white/10' : subtleBg
        }`}
      >
        Our Story
      </button>
    </div>
  );

  const renderHero = () => {
    if (config.hero === 'fullbleed') {
      return (
        <section className="relative overflow-hidden bg-black text-white">
          {store.heroImage ? (
            <img
              src={store.heroImage}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-70"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-neutral-900 to-black" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/25" />
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ borderColor: accent, color: accent }}>
                <Sparkles className="h-3.5 w-3.5" />
                {eyebrow}
              </span>
              <h1 className={`mt-6 text-5xl leading-[1.02] sm:text-7xl ${headingFont}`}>{heroTitle}</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">{heroSubtitle}</p>
              <div className="mt-8">{heroCtas(true)}</div>
              <div className="mt-12">{statsRow(true)}</div>
            </div>
          </div>
        </section>
      );
    }

    if (config.hero === 'bold') {
      return (
        <section className="relative overflow-hidden text-white" style={{ background: `linear-gradient(120deg, ${primary} 0%, #050505 52%, ${accent} 135%)` }}>
          <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em]">
              <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} />
              {eyebrow}
            </span>
            <h1 className={`mt-6 max-w-4xl text-5xl font-extrabold uppercase leading-[0.98] sm:text-7xl ${headingFont}`}>{heroTitle}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">{heroSubtitle}</p>
            <div className="mt-8">{heroCtas(true)}</div>
            <div className="mt-12">{statsRow(true)}</div>
          </div>
        </section>
      );
    }

    if (config.hero === 'centered') {
      return (
        <section className={`border-b ${borderCls}`}>
          <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ borderColor: accent, color: accent }}>
              <Sparkles className="h-3.5 w-3.5" />
              {eyebrow}
            </span>
            <h1 className={`mx-auto mt-6 max-w-3xl text-4xl leading-[1.05] sm:text-6xl ${headingFont}`}>{heroTitle}</h1>
            <p className={`mx-auto mt-5 max-w-2xl leading-relaxed ${mutedText}`}>{heroSubtitle}</p>
            <div className="mt-8 flex justify-center">{heroCtas(isDark)}</div>
            {store.heroImage && (
              <div className="relative mx-auto mt-12 h-64 max-w-5xl overflow-hidden rounded-3xl bg-zinc-900 sm:h-96">
                <img
                  src={store.heroImage}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>
        </section>
      );
    }

    if (config.hero === 'minimal') {
      return (
        <section className={`border-b ${borderCls}`}>
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
            <p className="text-[11px] font-bold uppercase tracking-[0.3em]" style={{ color: accent }}>{eyebrow}</p>
            <h1 className={`mt-4 max-w-3xl text-4xl leading-[1.05] sm:text-6xl ${headingFont}`}>{heroTitle}</h1>
            <p className={`mt-5 max-w-xl leading-relaxed ${mutedText}`}>{heroSubtitle}</p>
            <button
              type="button"
              onClick={() => scrollToId('atelier-shop')}
              className="mt-7 inline-flex items-center gap-2 border-b-2 pb-1 text-xs font-extrabold uppercase tracking-[0.2em] transition hover:opacity-70"
              style={{ borderColor: accent, color: accent }}
            >
              {store.heroCtaText || 'Shop Now'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      );
    }

    // split (default)
    return (
      <section className={`border-b ${borderCls}`}>
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ borderColor: accent, color: accent }}>
              <Sparkles className="h-3.5 w-3.5" />
              {eyebrow}
            </span>
            <h1 className={`mt-6 text-4xl leading-[1.05] sm:text-6xl ${headingFont}`}>{heroTitle}</h1>
            <p className={`mt-5 max-w-xl leading-relaxed ${mutedText}`}>{heroSubtitle}</p>
            <div className="mt-8">{heroCtas(isDark)}</div>
            <div className="mt-10">{statsRow(isDark)}</div>
          </div>
          <div className="relative h-80 overflow-hidden rounded-3xl bg-zinc-900 lg:h-[480px]">
            <SafeImage
              src={store.heroImage || products[0]?.imageUrl}
              alt={store.storeName}
              className="absolute inset-0 h-full w-full object-cover"
              fallbackLabel={store.storeName}
              fallbackColor={primary}
            />
          </div>
        </div>
      </section>
    );
  };

  return (
    <div className={`dz-storefront-scope ${pageBg} font-sans ${previewMode ? 'min-h-[600px] overflow-hidden rounded-xl' : 'min-h-screen'}`}>
      {store.showAnnouncement && store.announcement && (
        <div className="px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.22em]" style={{ backgroundColor: accent, color: accentText }}>
          {store.announcement}
        </div>
      )}

      <header className={`${previewMode ? 'relative' : 'sticky top-0'} z-40 border-b backdrop-blur-xl ${headerBg}`}>
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {store.logoUrl ? (
              <img
                src={store.logoUrl}
                alt={store.storeName}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-2"
                style={{ ['--tw-ring-color' as string]: accent }}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-bold ${headingFont}`} style={{ backgroundColor: primary, color: onAccent(primary) }}>
                {monogram}
              </div>
            )}
            <div className="min-w-0 leading-tight">
              <p className={`truncate text-sm font-bold uppercase tracking-[0.18em] sm:text-base ${headingFont}`}>{store.storeName}</p>
              <p className={`hidden truncate text-[11px] sm:block ${mutedText}`}>{formatStoreUrl(store.subdomain)}</p>
            </div>
          </div>

          <nav className="hidden items-center gap-8 text-[11px] font-bold uppercase tracking-[0.22em] lg:flex">
            <button type="button" onClick={() => scrollToId('atelier-shop')} className="transition hover:opacity-70">Shop</button>
            {config.collections && (
              <button type="button" onClick={() => scrollToId('atelier-collections')} className="transition hover:opacity-70">Collections</button>
            )}
            <button type="button" onClick={() => scrollToId('atelier-about')} className="transition hover:opacity-70">About</button>
            <button type="button" onClick={() => scrollToId('atelier-contact')} className="transition hover:opacity-70">Contact</button>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={handleLike} aria-label="Like this store" className={`flex items-center gap-1.5 rounded-full border px-2.5 py-2 text-xs font-bold transition hover:opacity-80 ${subtleBg}`}>
              <Heart className="h-4 w-4" style={liked ? { color: accent, fill: accent } : undefined} />
              <span className="hidden md:inline">{likesCount}</span>
            </button>
            <button type="button" onClick={handleBookmark} aria-label="Bookmark this store" className={`flex items-center rounded-full border p-2 transition hover:opacity-80 ${subtleBg}`}>
              <Bookmark className="h-4 w-4" style={bookmarked ? { color: accent, fill: accent } : undefined} />
            </button>
            <button type="button" onClick={handleShare} aria-label="Share this store" className={`hidden items-center rounded-full border p-2 transition hover:opacity-80 sm:flex ${subtleBg}`}>
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCartStep('cart');
                setCartOpen(true);
              }}
              aria-label="Open your bag"
              className="relative flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold uppercase tracking-wider shadow transition hover:brightness-110"
              style={accentBtnStyle}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-black shadow">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {renderHero()}

      {config.promises && (
        <section className={`border-b ${borderCls}`}>
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-7 sm:px-6 lg:grid-cols-4">
            {PROMISES.map((promise) => (
              <div key={promise.title} className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: accent, color: accent }}>
                  <promise.icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wider">{promise.title}</span>
                  <span className={`mt-0.5 block text-xs ${mutedText}`}>{promise.sub}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {visibleAds.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
          <AdBanner ad={visibleAds[0]} />
        </div>
      )}

      {config.collections && collectionCards.length > 0 && (
        <section id="atelier-collections" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.28em]" style={{ color: accent }}>Curated For You</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <h2 className={`text-3xl sm:text-4xl ${headingFont}`}>Shop by Collection</h2>
            <p className={`text-sm ${mutedText}`}>Tap a collection to filter the shop instantly.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {collectionCards.map((card) => (
              <button key={card.name} type="button" onClick={() => pickCategory(card.name)} className={`group relative h-52 overflow-hidden text-left ${config.cardRadius}`}>
                <SafeImage
                  src={card.imageUrl}
                  alt={card.name}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  fallbackLabel={card.name}
                  fallbackColor={primary}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                  <div>
                    <p className={`text-lg ${headingFont}`}>{card.name}</p>
                    <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-300">
                      {card.count} {card.count === 1 ? 'piece' : 'pieces'}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full transition group-hover:rotate-45" style={{ backgroundColor: accent, color: accentText }}>
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {spotlight && (
        <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
          <div className={`grid overflow-hidden border lg:grid-cols-2 ${config.cardRadius} ${cardBg}`}>
            <div className="relative h-72 bg-zinc-900 lg:h-auto lg:min-h-[420px]">
              <SafeImage
                src={spotlight.imageUrl}
                alt={spotlight.name}
                className="absolute inset-0 h-full w-full object-cover"
                fallbackLabel={spotlight.name}
                fallbackColor={primary}
              />
              {productBadge(spotlight) && (
                <span className="absolute left-5 top-5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em]" style={{ backgroundColor: accent, color: accentText }}>
                  {productBadge(spotlight)}
                </span>
              )}
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-12">
              <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.28em]" style={{ color: accent }}>
                <Gem className="h-4 w-4" />
                Featured Piece
              </p>
              <h3 className={`mt-3 text-3xl leading-tight sm:text-4xl ${headingFont}`}>{spotlight.name}</h3>
              <p className={`mt-4 leading-relaxed ${mutedText}`}>{spotlight.description}</p>
              <div className="mt-6 flex flex-wrap items-baseline gap-3">
                <span className={`text-3xl font-bold ${headingFont}`} style={{ color: accent }}>
                  {formatPrice(spotlight.price, store.currency)}
                </span>
                {spotlight.oldPrice > spotlight.price && (
                  <span className={`text-base line-through ${mutedText}`}>{formatPrice(spotlight.oldPrice, store.currency)}</span>
                )}
                {spotlight.stock > 0 && spotlight.stock <= 5 && (
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-500">Only {spotlight.stock} left</span>
                )}
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={spotlight.stock <= 0}
                  onClick={() => addToCart(spotlight, 1)}
                  className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  style={accentBtnStyle}
                >
                  <ShoppingBag className="h-4 w-4" />
                  {spotlight.stock <= 0 ? 'Sold Out' : 'Add to Bag'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickViewProduct(spotlight);
                    setQuickQty(1);
                  }}
                  className={`rounded-full border px-7 py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition hover:opacity-75 ${subtleBg}`}
                >
                  Quick View
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section id="atelier-shop" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.28em]" style={{ color: accent }}>{config.eyebrow}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h2 className={`text-3xl sm:text-4xl ${headingFont}`}>Shop the Collection</h2>
          <p className={`text-sm ${mutedText}`}>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'}
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <Search className={`pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              className={`w-full rounded-full border py-3 pl-11 pr-4 text-sm outline-none transition ${inputCls}`}
            />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={`rounded-full border px-4 py-3 text-sm outline-none ${inputCls}`} aria-label="Sort products">
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${active ? '' : `${subtleBg} hover:opacity-75`}`}
                style={active ? { backgroundColor: accent, borderColor: accent, color: accentText } : undefined}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {filteredProducts.length === 0 ? (
          <div className={`mt-10 rounded-3xl border px-6 py-16 text-center ${subtleBg}`}>
            <Search className={`mx-auto h-10 w-10 ${mutedText}`} />
            <h3 className={`mt-4 text-2xl ${headingFont}`}>No items match your search</h3>
            <p className={`mx-auto mt-2 max-w-sm text-sm ${mutedText}`}>Try a different keyword or browse the full collection below.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
              }}
              className="mt-6 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110"
              style={accentBtnStyle}
            >
              View All Items
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const badge = productBadge(product);
              const soldOut = product.stock <= 0;
              return (
                <article key={product.id} className={`group flex flex-col overflow-hidden border ${config.cardRadius} ${cardBg}`}>
                  <div className={`relative ${config.cardAspect} overflow-hidden bg-zinc-900`}>
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      fallbackLabel={product.name}
                      fallbackColor={primary}
                    />
                    {badge && !soldOut && (
                      <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest" style={{ backgroundColor: accent, color: accentText }}>
                        {badge}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Quick view ${product.name}`}
                      onClick={() => {
                        setQuickViewProduct(product);
                        setQuickQty(1);
                      }}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/85 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    {soldOut && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-extrabold uppercase tracking-[0.3em] text-white">Sold Out</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.22em]" style={{ color: accent }}>
                      {product.category || store.category}
                    </p>
                    <h3 className={`mt-1.5 line-clamp-2 text-base leading-snug sm:text-lg ${headingFont}`}>{product.name}</h3>
                    <p className={`mt-1.5 hidden line-clamp-2 text-xs leading-relaxed sm:block ${mutedText}`}>{product.description}</p>
                    <div className="mt-auto pt-3">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-bold" style={{ color: accent }}>{formatPrice(product.price, store.currency)}</span>
                        {product.oldPrice > product.price && (
                          <span className={`text-xs line-through ${mutedText}`}>{formatPrice(product.oldPrice, store.currency)}</span>
                        )}
                      </div>
                      {!soldOut && product.stock <= 5 && (
                        <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-amber-500">Only {product.stock} left</p>
                      )}
                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => addToCart(product, 1)}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[11px] font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                        style={accentBtnStyle}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {soldOut ? 'Sold Out' : 'Add to Bag'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {visibleAds.length > 1 && (
        <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
          <AdBanner ad={visibleAds[1]} compact />
        </div>
      )}

      <section id="atelier-about" className={`border-y ${borderCls} ${isDark ? 'bg-zinc-950' : 'bg-white'}`}>
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div className="relative h-80 overflow-hidden rounded-3xl bg-zinc-900 lg:h-[440px]">
            <SafeImage
              src={store.heroImage || products[0]?.imageUrl}
              alt={store.storeName}
              className="absolute inset-0 h-full w-full object-cover"
              fallbackLabel={store.storeName}
              fallbackColor={primary}
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 text-white">
              <p className={`text-xl ${headingFont}`}>{store.storeName}</p>
              <p className="text-xs uppercase tracking-[0.22em] text-zinc-300">{store.tagline}</p>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.28em]" style={{ color: accent }}>About the Store</p>
            <h2 className={`mt-3 text-3xl leading-tight sm:text-4xl ${headingFont}`}>{store.tagline || `Welcome to ${store.storeName}`}</h2>
            <p className={`mt-5 leading-relaxed ${mutedText}`}>{store.description || store.tagline}</p>
            <div className="mt-7 space-y-3 text-sm">
              {store.contactEmail && (
                <p className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  <span className="break-all">{store.contactEmail}</span>
                </p>
              )}
              {store.contactPhone && (
                <p className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  <span>{store.contactPhone}</span>
                </p>
              )}
              <p className="flex items-center gap-3">
                <Wallet className="h-4 w-4 shrink-0" style={{ color: accent }} />
                <span>Cash on Delivery available — prices in {store.currency}</span>
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={handleLike} className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition hover:opacity-75 ${subtleBg}`}>
                <Heart className="h-4 w-4" style={liked ? { color: accent, fill: accent } : undefined} />
                {likesCount} Likes
              </button>
              <button type="button" onClick={handleBookmark} className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition hover:opacity-75 ${subtleBg}`}>
                <Bookmark className="h-4 w-4" style={bookmarked ? { color: accent, fill: accent } : undefined} />
                {bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>
              <button type="button" onClick={handleShare} className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition hover:opacity-75 ${subtleBg}`}>
                <Share2 className="h-4 w-4" />
                Share
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer id="atelier-contact" className="bg-black text-zinc-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
          <div>
            <p className={`text-lg font-bold uppercase tracking-[0.2em] text-white ${headingFont}`}>{store.storeName}</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-zinc-400">{store.tagline}</p>
            <p className="mt-4 font-mono text-xs" style={{ color: accent }}>{formatStoreUrl(store.subdomain)}</p>
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-white">Collections</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {categories.slice(1).map((cat) => (
                <li key={cat}>
                  <button type="button" onClick={() => pickCategory(cat)} className="transition hover:text-white">{cat}</button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-white">Get in Touch</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {store.contactEmail && (
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />
                  <span className="break-all">{store.contactEmail}</span>
                </li>
              )}
              {store.contactPhone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  <span>{store.contactPhone}</span>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <Wallet className="h-4 w-4 shrink-0" style={{ color: accent }} />
                <span>Cash on Delivery</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-zinc-500 sm:px-6">
            <p>© {new Date().getFullYear()} {store.storeName}. All rights reserved.</p>
            <p>Powered by <span className="font-bold text-zinc-300">Devzard</span></p>
          </div>
        </div>
      </footer>

      {quickViewProduct && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
          <button type="button" aria-label="Close quick view" onClick={() => setQuickViewProduct(null)} className="absolute inset-0 bg-black/75 backdrop-blur-sm" />
          <div className={`animate-fade-in relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:grid-cols-2 sm:rounded-3xl ${panelBg}`}>
            <div className="relative h-64 bg-zinc-900 sm:h-full sm:min-h-[420px]">
              <SafeImage
                src={quickViewProduct.imageUrl}
                alt={quickViewProduct.name}
                className="absolute inset-0 h-full w-full object-cover"
                fallbackLabel={quickViewProduct.name}
                fallbackColor={primary}
              />
              {productBadge(quickViewProduct) && (
                <span className="absolute left-4 top-4 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest" style={{ backgroundColor: accent, color: accentText }}>
                  {productBadge(quickViewProduct)}
                </span>
              )}
            </div>
            <div className="relative p-6 sm:p-8">
              <button type="button" aria-label="Close" onClick={() => setQuickViewProduct(null)} className={`absolute right-4 top-4 rounded-full border p-2 transition hover:opacity-75 ${subtleBg}`}>
                <X className="h-4 w-4" />
              </button>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.24em]" style={{ color: accent }}>
                {quickViewProduct.category || store.category}
              </p>
              <h3 className={`mt-2 pr-10 text-3xl leading-tight ${headingFont}`}>{quickViewProduct.name}</h3>
              <p className={`mt-4 text-sm leading-relaxed ${mutedText}`}>{quickViewProduct.description}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-2.5">
                <span className={`text-2xl font-bold ${headingFont}`} style={{ color: accent }}>
                  {formatPrice(quickViewProduct.price, store.currency)}
                </span>
                {quickViewProduct.oldPrice > quickViewProduct.price && (
                  <span className={`line-through ${mutedText}`}>{formatPrice(quickViewProduct.oldPrice, store.currency)}</span>
                )}
                {discountPct(quickViewProduct) > 0 && (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-500">Save {discountPct(quickViewProduct)}%</span>
                )}
              </div>
              <p className="mt-2 text-xs">
                {quickViewProduct.stock > 0 ? (
                  <span className={quickViewProduct.stock <= 5 ? 'font-bold text-amber-500' : mutedText}>
                    {quickViewProduct.stock <= 5 ? `Only ${quickViewProduct.stock} left in stock` : 'In stock and ready to ship'}
                  </span>
                ) : (
                  <span className="font-bold text-red-500">Sold out</span>
                )}
              </p>
              <div className="mt-6 flex items-center gap-3">
                <span className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>Qty</span>
                <div className={`flex items-center rounded-full border ${subtleBg}`}>
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQuickQty((q) => Math.max(1, q - 1))} className="p-2.5 transition hover:opacity-70">
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-8 text-center text-sm font-bold">{quickQty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQuickQty((q) => Math.min(99, q + 1))} className="p-2.5 transition hover:opacity-70">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                disabled={quickViewProduct.stock <= 0}
                onClick={() => addToCart(quickViewProduct, quickQty)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                style={accentBtnStyle}
              >
                <ShoppingBag className="h-4 w-4" />
                {quickViewProduct.stock <= 0 ? 'Sold Out' : `Add to Bag — ${formatPrice(quickViewProduct.price * quickQty, store.currency)}`}
              </button>
              <p className={`mt-4 flex items-center gap-2 text-xs ${mutedText}`}>
                <Wallet className="h-4 w-4" style={{ color: accent }} />
                Cash on Delivery available at checkout
              </p>
            </div>
          </div>
        </div>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-[80]">
          <button type="button" aria-label="Close bag" onClick={() => setCartOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <aside className={`animate-fade-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col shadow-2xl ${panelBg}`}>
            <div className={`flex items-center justify-between border-b px-5 py-4 ${borderCls}`}>
              <h3 className={`text-lg ${headingFont}`}>Your Bag ({cartCount})</h3>
              <button type="button" aria-label="Close bag" onClick={() => setCartOpen(false)} className={`rounded-full border p-2 transition hover:opacity-75 ${subtleBg}`}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {orderPlaced ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <CheckCircle2 className="h-16 w-16" style={{ color: accent }} />
                <h4 className={`mt-5 text-2xl ${headingFont}`}>Order Placed</h4>
                <p className={`mt-2 text-sm ${mutedText}`}>Thank you. {store.storeName} will contact you to confirm delivery.</p>
                <p className="mt-4 rounded-full border px-4 py-2 font-mono text-sm font-bold" style={{ borderColor: accent, color: accent }}>{orderPlaced.orderNumber}</p>
                <p className="mt-3 text-sm">
                  Total to pay on delivery:{' '}
                  <span className="font-bold" style={{ color: accent }}>{formatPrice(orderPlaced.totalAmount, store.currency)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setOrderPlaced(null);
                    setCartStep('cart');
                  }}
                  className="mt-8 rounded-full px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110"
                  style={accentBtnStyle}
                >
                  Continue Shopping
                </button>
              </div>
            ) : cartStep === 'checkout' ? (
              <form onSubmit={handleCheckout} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" htmlFor="atelier-name">Full Name *</label>
                    <input id="atelier-name" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your name" className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" htmlFor="atelier-phone">Phone Number *</label>
                    <input id="atelier-phone" required type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="+92 300 0000000" className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" htmlFor="atelier-email">Email (optional)</label>
                    <input id="atelier-email" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="you@example.com" className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" htmlFor="atelier-address">Shipping Address *</label>
                    <textarea id="atelier-address" required rows={3} value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} placeholder="House, street, area, city" className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${inputCls}`} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" htmlFor="atelier-notes">Order Notes</label>
                    <textarea id="atelier-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any delivery instructions" className={`w-full rounded-xl border px-4 py-3 text-sm outline-none ${inputCls}`} />
                  </div>
                  <div className={`rounded-2xl border p-4 ${subtleBg}`}>
                    <p className="text-xs font-bold uppercase tracking-wider">Order Summary</p>
                    <ul className="mt-3 space-y-1.5 text-sm">
                      {cart.map((item) => (
                        <li key={item.product.id} className="flex justify-between gap-3">
                          <span className="min-w-0 truncate">{item.product.name} × {item.quantity}</span>
                          <span className="shrink-0 font-semibold">{formatPrice(item.product.price * item.quantity, store.currency)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className={`mt-3 flex justify-between border-t pt-3 text-sm font-bold ${borderCls}`}>
                      <span>Total</span>
                      <span style={{ color: accent }}>{formatPrice(cartTotal, store.currency)}</span>
                    </p>
                    <p className={`mt-2 flex items-center gap-2 text-xs ${mutedText}`}>
                      <Wallet className="h-3.5 w-3.5" style={{ color: accent }} />
                      Pay Cash on Delivery when your order arrives.
                    </p>
                  </div>
                </div>
                <div className={`border-t px-5 py-4 ${borderCls}`}>
                  <button type="submit" disabled={submittingOrder || cart.length === 0} className="w-full rounded-full py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50" style={accentBtnStyle}>
                    {submittingOrder ? 'Placing Order…' : `Place Order · ${formatPrice(cartTotal, store.currency)}`}
                  </button>
                  <button type="button" onClick={() => setCartStep('cart')} className={`mt-3 w-full text-center text-xs font-bold uppercase tracking-wider transition hover:opacity-75 ${mutedText}`}>
                    Back to Bag
                  </button>
                </div>
              </form>
            ) : cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <ShoppingBag className={`h-14 w-14 ${mutedText}`} />
                <h4 className={`mt-5 text-xl ${headingFont}`}>Your bag is empty</h4>
                <p className={`mt-2 text-sm ${mutedText}`}>Discover the collection and add your first item.</p>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    scrollToId('atelier-shop');
                  }}
                  className="mt-7 rounded-full px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110"
                  style={accentBtnStyle}
                >
                  Shop Now
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 divide-y overflow-y-auto">
                  {cart.map((item) => (
                    <div key={item.product.id} className="flex gap-4 px-5 py-4">
                      <SafeImage src={item.product.imageUrl} alt={item.product.name} className="h-20 w-16 shrink-0 rounded-xl object-cover" fallbackColor={primary} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{item.product.name}</p>
                        <p className={`text-xs ${mutedText}`}>{item.product.category}</p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className={`flex items-center rounded-full border ${subtleBg}`}>
                            <button type="button" aria-label="Decrease quantity" onClick={() => updateCartQty(item.product.id, -1)} className="p-1.5 transition hover:opacity-70">
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-7 text-center text-xs font-bold">{item.quantity}</span>
                            <button type="button" aria-label="Increase quantity" onClick={() => updateCartQty(item.product.id, 1)} className="p-1.5 transition hover:opacity-70">
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold" style={{ color: accent }}>{formatPrice(item.product.price * item.quantity, store.currency)}</span>
                        </div>
                      </div>
                      <button type="button" aria-label={`Remove ${item.product.name}`} onClick={() => setCart((prev) => prev.filter((i) => i.product.id !== item.product.id))} className="self-start rounded-full p-1.5 text-red-500 transition hover:bg-red-500/10">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className={`border-t px-5 py-4 ${borderCls}`}>
                  <div className="flex items-center justify-between text-sm">
                    <span className={mutedText}>Subtotal</span>
                    <span className={`text-lg font-bold ${headingFont}`} style={{ color: accent }}>{formatPrice(cartTotal, store.currency)}</span>
                  </div>
                  <p className={`mt-1 text-xs ${mutedText}`}>Cash on Delivery available · Shipping confirmed by the store</p>
                  <button type="button" onClick={() => setCartStep('checkout')} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-extrabold uppercase tracking-[0.16em] shadow transition hover:brightness-110" style={accentBtnStyle}>
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => setCartOpen(false)} className={`mt-3 w-full text-center text-xs font-bold uppercase tracking-wider transition hover:opacity-75 ${mutedText}`}>
                    Continue Shopping
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
