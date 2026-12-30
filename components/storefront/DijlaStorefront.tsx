'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  UserRound,
  ShoppingCart,
  Menu,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  Leaf,
  Sprout,
  Truck,
  PackageCheck,
  ShieldCheck,
  Flower2,
  Eye,
  Plus,
  Minus,
  Trash2,
  X,
  Mail,
  Phone,
  Check,
  Heart,
  Bookmark,
  Share2,
  ShoppingBasket,
  Wallet,
  CheckCircle2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { Ad, Product, Store } from '@/lib/types';
import { formatPrice, formatStoreUrl } from '@/lib/constants';
import { AdBanner } from '@/components/AdBanner';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

interface DijlaStorefrontProps {
  store: Store;
  products: Product[];
  ads?: Ad[];
  previewMode?: boolean;
  initialLiked?: boolean;
  initialBookmarked?: boolean;
}

type ViewKey = 'home' | 'shop' | 'category' | 'about' | 'contact' | 'product';

type CartItem = {
  product: Product;
  quantity: number;
};

/* --- Exact SVGs from dawooddemo.vercel.app (store branch) --- */
function Botanical({ className = '' }: { className?: string }) {
  return (
    <svg className={`botanical ${className}`} viewBox="0 0 180 220" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.15" strokeLinecap="round">
        <path d="M15 215C47 164 80 106 135 11M43 170Q28 132 21 95M62 140Q93 137 132 96M81 108Q62 83 65 43M103 72Q133 70 153 42" />
        <path d="M42 169Q5 151 20 96Q51 130 42 169ZM45 164Q47 117 66 99Q73 144 45 164ZM63 139Q76 99 129 95Q111 132 63 139ZM77 116Q39 94 65 43Q84 82 77 116ZM89 96Q105 53 149 53Q129 87 89 96ZM104 72Q80 49 98 16Q114 48 104 72ZM116 48Q118 13 144 3Q143 34 116 48ZM125 54Q144 28 172 29Q156 56 125 54ZM24 197Q4 183 7 154Q28 172 24 197ZM30 187Q48 155 76 156Q62 183 30 187Z" />
      </g>
    </svg>
  );
}

function FreshSeal() {
  return (
    <svg className="fresh-seal" viewBox="0 0 110 110" aria-label="Freshly selected produce">
      <defs>
        <path id="dz-seal-top" d="M16 59a39 39 0 1 1 78 0" />
        <path id="dz-seal-bottom" d="M13 59a43 43 0 0 0 84 0" />
      </defs>
      <circle cx="55" cy="55" r="52" fill="#f7f5ec" />
      <circle cx="55" cy="55" r="48" fill="none" stroke="#9e873d" strokeWidth=".9" />
      <circle cx="55" cy="55" r="31" fill="none" stroke="#9e873d" strokeWidth=".7" />
      <g fill="#75662e" fontFamily="Inter, sans-serif" fontSize="8" letterSpacing="2">
        <text>
          <textPath href="#dz-seal-top" startOffset="50%" textAnchor="middle">
            FRESHLY SELECTED
          </textPath>
        </text>
        <text>
          <textPath href="#dz-seal-bottom" startOffset="50%" textAnchor="middle">
            FINE PRODUCE
          </textPath>
        </text>
      </g>
      <g fill="none" stroke="#8f7e38" strokeWidth="2">
        <path d="M42 68Q47 55 66 40M45 59Q35 40 64 38Q66 59 45 59ZM49 58Q61 45 72 49Q66 65 49 58Z" />
      </g>
      <g fill="#9e873d">
        <circle cx="16" cy="58" r="1.5" />
        <circle cx="94" cy="58" r="1.5" />
      </g>
    </svg>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="eyebrow">
      <span />
      {children}
    </div>
  );
}

/* Color utilities for custom merchant themes */
function isHex(v?: string | null): boolean {
  return !!v && /^#[0-9a-f]{6}$/i.test(v.trim());
}
function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)] as const;
}
function mixHex(a: string, b: string, t: number) {
  if (!isHex(a) || !isHex(b)) return a;
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r1 + (r2 - r1) * t)}${c(g1 + (g2 - g1) * t)}${c(b1 + (b2 - b1) * t)}`;
}

const DISPLAY_CURRENCIES = [
  { code: 'BASE', label: 'Store Currency', rate: 1, decimals: 0 },
  { code: 'AED', label: 'UAE Dirham', rate: 1, decimals: 2 },
  { code: 'PKR', label: 'Pakistani Rupee', rate: 1, decimals: 0 },
  { code: 'USD', label: 'US Dollar', rate: 0.0036, decimals: 2 },
  { code: 'GBP', label: 'British Pound', rate: 0.0028, decimals: 2 },
];

export function DijlaStorefront({
  store,
  products,
  ads = [],
  previewMode = false,
  initialLiked = false,
  initialBookmarked = false,
}: DijlaStorefrontProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  // Internal store SPA state
  const [view, setView] = useState<ViewKey>('home');
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [shopSearch, setShopSearch] = useState('');
  const [shopSort, setShopSort] = useState<'featured' | 'low' | 'high' | 'name'>('featured');
  const [offerOnly, setOfferOnly] = useState(false);

  // Overlays & UI state
  const [dropOpen, setDropOpen] = useState(false);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [displayCurrency, setDisplayCurrency] = useState<'BASE' | 'AED' | 'PKR' | 'USD' | 'GBP'>('BASE');
  const [overlay, setOverlay] = useState<'cart' | 'search' | 'menu' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [quickQty, setQuickQty] = useState(1);
  const [localToast, setLocalToast] = useState('');
  const [cartPulse, setCartPulse] = useState(0);

  // Cart & checkout state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutMode, setCheckoutMode] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderComplete, setOrderComplete] = useState<{ orderNumber: string; total: number } | null>(null);
  const [customer, setCustomer] = useState({
    customerName: user?.username || '',
    customerEmail: user?.email || '',
    customerPhone: '',
    shippingAddress: '',
    notes: '',
  });

  // Store newsletter state
  const [nlEmail, setNlEmail] = useState('');
  const [nlDone, setNlDone] = useState(false);

  // Social state
  const [liked, setLiked] = useState(initialLiked);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);

  // Ensure exact dawooddemo stylesheet is loaded cleanly
  useEffect(() => {
    const linkId = 'devzard-dijla-css';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = '/templates/dijla/dijla.css';
      document.head.appendChild(link);
    }
  }, []);

  const showToast = (msg: string) => {
    setLocalToast(msg);
    window.setTimeout(() => setLocalToast((prev) => (prev === msg ? '' : prev)), 2400);
  };

  // Price formatting honoring merchant base currency or quick switcher
  const money = (amount: number) => {
    if (displayCurrency === 'BASE') return formatPrice(amount, store.currency);
    const cur = DISPLAY_CURRENCIES.find((c) => c.code === displayCurrency);
    if (!cur) return formatPrice(amount, store.currency);
    if (displayCurrency === 'PKR') return `Rs ${Math.round(amount).toLocaleString('en-US')}`;
    if (displayCurrency === 'AED') return `AED ${(amount * 0.013).toFixed(2)}`;
    if (displayCurrency === 'USD') return `$ ${(amount * cur.rate).toFixed(2)}`;
    return `£ ${(amount * cur.rate).toFixed(2)}`;
  };

  // Categories derived live from store products
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    const list = Array.from(set);
    return list.length > 0 ? list : ['Fruits', 'Vegetables'];
  }, [products]);

  const catCards = useMemo(() => {
    const first = categories[0] || 'Fresh Fruits';
    const second = categories[1] || 'Fresh Vegetables';
    return [
      {
        name: first,
        tone: 'warm',
        slug: first,
        image: '/templates/dijla/images/category-fruit.webp',
        description: 'Handpicked orchard favourites bursting with natural flavour.',
      },
      {
        name: second,
        tone: 'sage',
        slug: second,
        image: '/templates/dijla/images/category-vegetables.webp',
        description: 'Crisp everyday greens and garden staples packed with care.',
      },
    ];
  }, [categories]);

  // Derived slices
  const picks = useMemo(() => {
    const feat = products.filter((p) => p.isFeatured);
    return (feat.length ? feat : products).slice(0, 4);
  }, [products]);

  const offers = useMemo(() => products.filter((p) => p.oldPrice > p.price && p.oldPrice > 0), [products]);

  const shopItems = useMemo(() => {
    return products
      .filter((p) => {
        if (activeCategory && p.category !== activeCategory) return false;
        if (offerOnly && !(p.oldPrice > p.price)) return false;
        if (shopSearch.trim()) {
          const q = shopSearch.trim().toLowerCase();
          return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (shopSort === 'low') return a.price - b.price;
        if (shopSort === 'high') return b.price - a.price;
        if (shopSort === 'name') return a.name.localeCompare(b.name);
        return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
      });
  }, [products, activeCategory, offerOnly, shopSearch, shopSort]);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);

  const addToCart = (product: Product, qty = 1) => {
    if (previewMode) {
      showToast('Preview mode — live customers can add to cart!');
      return;
    }
    if (product.stock <= 0) {
      showToast('This item is currently sold out.');
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: Math.min(product.stock, next[idx].quantity + qty) };
        return next;
      }
      return [...prev, { product, quantity: Math.min(product.stock, qty) }];
    });
    setCartPulse((p) => p + 1);
    showToast(`Added ${product.name} to cart`);
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.product.id !== id));
      return;
    }
    setCart((prev) => prev.map((i) => (i.product.id === id ? { ...i, quantity: qty } : i)));
  };

  const navigate = (nextView: ViewKey, opts?: { category?: string; product?: Product; offer?: boolean }) => {
    setView(nextView);
    setActiveCategory(opts?.category || '');
    setOfferOnly(Boolean(opts?.offer));
    if (opts?.product) setActiveProduct(opts.product);
    setDropOpen(false);
    setOverlay(null);
    if (!previewMode && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
          ...customer,
          items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not place order.', 'error');
        return;
      }
      setOrderComplete({ orderNumber: data.order.orderNumber, total: data.order.totalAmount });
      setCart([]);
      setCheckoutMode(false);
      toast(`Order ${data.order.orderNumber} placed!`, 'success');
    } catch {
      toast('Network error placing order.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const toggleLike = async () => {
    if (!user) {
      toast('Log in to like stores.', 'info');
      return;
    }
    const res = await fetch(`/api/stores/${store.id}/like`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
    }
  };

  const toggleBookmark = async () => {
    if (!user) {
      toast('Log in to bookmark stores.', 'info');
      return;
    }
    const res = await fetch(`/api/stores/${store.id}/bookmark`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(data.bookmarked);
    }
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : formatStoreUrl(store.subdomain);
    try {
      await navigator.clipboard.writeText(url);
      showToast('Store link copied!');
    } catch {
      showToast(formatStoreUrl(store.subdomain));
    }
  };

  // Compute CSS variables honoring merchant's Devzard colors & dark/light setting!
  const isDark = store.themeMode === 'dark';
  const forest = isDark ? '#e9dfc4' : isHex(store.themeColor) ? store.themeColor : '#163d2b';
  const gold = isHex(store.accentColor) ? store.accentColor : '#e9b949';
  const leaf = isDark ? '#9fbf87' : mixHex(forest, '#6f9b55', 0.45);
  const cream = isDark ? '#11170f' : '#f7f5ec';
  const textCol = isDark ? '#ece7d8' : '#252b25';
  const borderCol = isDark ? '#2b352a' : '#e8e9e1';
  const mutedCol = isDark ? '#a8b2a1' : '#6b7066';
  const glassFill = isDark ? 'rgba(30, 41, 28, 0.68)' : 'rgba(255, 255, 255, 0.62)';

  const rootStyle = {
    '--forest': forest,
    '--leaf': leaf,
    '--cream': cream,
    '--gold': gold,
    '--text': textCol,
    '--border': borderCol,
    '--muted': mutedCol,
    '--glass-fill': glassFill,
  } as React.CSSProperties;

  const storeLogo = store.logoUrl || '/templates/dijla/images/logo.webp';
  const heroImage = store.heroImage || '/templates/dijla/images/hero.webp';
  const isDefaultHero = heroImage === '/templates/dijla/images/hero.webp' || heroImage === '/templates/dijla/hero.webp';

  const heroTitleLines = (store.heroTitle || 'Freshness You Can Taste.').split(' ');
  const heroLastWord = heroTitleLines.length > 1 ? heroTitleLines.pop() : '';
  const heroFirstPart = heroTitleLines.join(' ');

  const renderProductCard = (p: Product) => {
    const discount =
      p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
    return (
      <article className="product-card" key={p.id}>
        <div className="product-photo">
          <a
            href={`#product-${p.id}`}
            onClick={(e) => {
              e.preventDefault();
              navigate('product', { product: p });
            }}
            aria-label={`View ${p.name}`}
          >
            <img loading="lazy" src={p.imageUrl || '/templates/dijla/images/category-fruit.webp'} alt={p.name} />
          </a>
          {discount > 0 ? (
            <span className="discount">Save {discount}%</span>
          ) : p.badge ? (
            <span className="discount">{p.badge}</span>
          ) : null}
          <button
            type="button"
            className="quick-view"
            onClick={() => {
              setQuickQty(1);
              setQuickView(p);
            }}
            aria-label={`Quick view ${p.name}`}
          >
            <Eye size={16} />
            <span>Quick view</span>
          </button>
        </div>
        <div className="product-info">
          <div className="product-cat">{p.category || 'Fresh produce'}</div>
          <a
            href={`#product-${p.id}`}
            onClick={(e) => {
              e.preventDefault();
              navigate('product', { product: p });
            }}
          >
            <h3>{p.name}</h3>
          </a>
          <div className="pack-size">{p.stock > 0 ? `${p.stock} in stock` : 'Sold out'}</div>
          <div className="price-row">
            <div>
              <strong>{money(p.price)}</strong>
              {discount > 0 && <del>{money(p.oldPrice)}</del>}
            </div>
            <button
              type="button"
              className="add-small"
              aria-label={`Add ${p.name} to cart`}
              disabled={p.stock <= 0 && !previewMode}
              onClick={() => addToCart(p, 1)}
            >
              <Plus size={17} />
              <span>{p.stock > 0 ? 'Add' : 'Sold out'}</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div
      className="dijla-root"
      data-theme={isDark ? 'midnight' : 'heritage'}
      data-glass="on"
      data-scheme={isDark ? 'dark' : 'light'}
      style={rootStyle}
    >
      {/* Announcement Bar */}
      {store.showAnnouncement !== false && (
        <div className="announcement">
          <Leaf size={13} />
          <span>{store.announcement || 'Freshness delivered to your doorstep'}</span>
          <i />
          <a
            href="#shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('shop');
            }}
          >
            Order Today <ArrowRight size={12} />
          </a>
        </div>
      )}

      {/* Header — exact dawooddemo glass navbar */}
      <header className="header" style={previewMode ? { position: 'relative', top: 0 } : undefined}>
        <div className="nav-inner">
          <button
            type="button"
            className="icon-btn mobile-menu"
            onClick={() => setOverlay('menu')}
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>

          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="brand"
            aria-label={`${store.storeName} home`}
          >
            <img src={storeLogo} alt={`${store.storeName} logo`} width="60" height="60" />
            <span>
              <b>{store.storeName}</b>
              <small>{(store.category || 'FRESH MARKET').toUpperCase()}</small>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Main navigation">
            <a
              href="#home"
              className={view === 'home' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
            >
              Home
            </a>
            <div className="nav-shop">
              <div className="shop-link">
                <a
                  href="#shop"
                  className={view === 'shop' ? 'active' : ''}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('shop');
                  }}
                >
                  Shop
                </a>
                <button
                  type="button"
                  aria-label="Show shop categories"
                  aria-expanded={dropOpen}
                  onClick={() => setDropOpen(!dropOpen)}
                >
                  <ChevronDown size={12} />
                </button>
              </div>
              {dropOpen && (
                <>
                  <button
                    type="button"
                    className="dropdown-outside"
                    aria-label="Close category menu"
                    onClick={() => setDropOpen(false)}
                  />
                  <div className="nav-dropdown">
                    <a
                      href="#shop"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate('shop');
                      }}
                    >
                      Shop all produce
                      <ArrowRight size={14} />
                    </a>
                    {categories.map((c) => (
                      <a
                        key={c}
                        href={`#cat-${c}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('category', { category: c });
                        }}
                      >
                        {c}
                        <ArrowRight size={14} />
                      </a>
                    ))}
                  </div>
                </>
              )}
            </div>
            {categories.slice(0, 2).map((c) => (
              <a
                key={c}
                href={`#cat-${c}`}
                className={view === 'category' && activeCategory === c ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('category', { category: c });
                }}
              >
                {c}
              </a>
            ))}
            <a
              href="#about"
              className={view === 'about' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                navigate('about');
              }}
            >
              About Us
            </a>
            <a
              href="#contact"
              className={view === 'contact' ? 'active' : ''}
              onClick={(e) => {
                e.preventDefault();
                navigate('contact');
              }}
            >
              Contact
            </a>
          </nav>

          <div className="nav-actions">
            {/* Currency switcher */}
            <div className="currency-select">
              <button
                type="button"
                className="currency-trigger"
                aria-expanded={currencyOpen}
                onClick={() => setCurrencyOpen((v) => !v)}
              >
                <span>{displayCurrency === 'BASE' ? store.currency || 'Rs.' : displayCurrency}</span>
                <ChevronRight size={13} className="currency-caret" />
              </button>
              {currencyOpen && (
                <ul className="currency-menu" role="listbox">
                  {DISPLAY_CURRENCIES.map((c) => (
                    <li key={c.code}>
                      <button
                        type="button"
                        className={displayCurrency === c.code ? 'active' : ''}
                        onClick={() => {
                          setDisplayCurrency(c.code as typeof displayCurrency);
                          setCurrencyOpen(false);
                        }}
                      >
                        <b>{c.code === 'BASE' ? store.currency || 'Rs.' : c.code}</b>
                        <span>
                          {c.label}
                          <small>Display preview</small>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              aria-label="Search products"
              onClick={() => setOverlay('search')}
            >
              <Search size={21} />
            </button>

            {!previewMode && (
              <>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Like store"
                  onClick={toggleLike}
                  title="Like Store"
                >
                  <Heart size={19} fill={liked ? '#e11d48' : 'none'} color={liked ? '#e11d48' : 'currentColor'} />
                </button>
                <button
                  type="button"
                  className="icon-btn account-icon"
                  aria-label="Bookmark store"
                  onClick={toggleBookmark}
                  title="Bookmark Store"
                >
                  <Bookmark size={19} fill={bookmarked ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  className="icon-btn account-icon"
                  aria-label="Share store"
                  onClick={handleShare}
                  title="Copy Store Link"
                >
                  <Share2 size={18} />
                </button>
              </>
            )}

            <span className="nav-separator" />
            <button
              type="button"
              className="cart-trigger"
              aria-label={`Open cart, ${cartCount} items`}
              onClick={() => {
                setOrderComplete(null);
                setOverlay('cart');
              }}
            >
              <ShoppingCart key={cartPulse} className={cartPulse ? 'cart-pulse' : ''} size={19} />
              <span>Cart</span>
              <b>{cartCount}</b>
            </button>
          </div>
        </div>
      </header>

      {/* ==================== VIEW: HOME ==================== */}
      {view === 'home' && (
        <main>
          <section className="hero">
            <div className="hero-art">
              <img
                src={heroImage}
                srcSet={
                  isDefaultHero
                    ? '/templates/dijla/images/hero-small.webp 720w, /templates/dijla/images/hero.webp 1510w'
                    : undefined
                }
                sizes="(max-width: 760px) 100vw, 58vw"
                alt={store.storeName}
              />
            </div>
            <Botanical className="hero-botanical top" />
            <Botanical className="hero-botanical bottom" />
            <div className="container hero-inner">
              <div className="hero-copy">
                <div className="hero-kicker">
                  <Sprout size={17} strokeWidth={1.6} />
                  <span>NATURE&apos;S FINEST, DELIVERED</span>
                </div>
                <h1>
                  {heroFirstPart}
                  {heroLastWord ? (
                    <>
                      <br />
                      <em>{heroLastWord}</em>
                    </>
                  ) : null}
                </h1>
                <p>
                  {store.heroSubtitle ||
                    store.tagline ||
                    "Discover nature's finest fruits and vegetables, carefully selected and delivered fresh to your doorstep."}
                </p>
                <div className="hero-actions">
                  <button type="button" className="btn" onClick={() => navigate('shop')}>
                    {store.heroCtaText || 'Shop Now'}
                    <ArrowRight size={17} />
                  </button>
                  <a className="btn btn-outline" href="#fresh-picks">
                    <Leaf size={16} />
                    Explore Fresh Picks
                  </a>
                </div>
                <div className="hero-notes">
                  <span>
                    <Sprout size={16} />
                    Freshly selected
                  </span>
                  <i />
                  <span>
                    <Truck size={17} />
                    Doorstep delivery
                  </span>
                </div>
              </div>
              <FreshSeal />
            </div>
          </section>

          {/* Optional Devzard Platform Ad */}
          {store.showAds && ads.length > 0 && (
            <div className="container" style={{ paddingTop: 28 }}>
              <AdBanner ad={ads[0]} compact />
            </div>
          )}

          <section className="container category-section">
            <div className="section-heading">
              <div>
                <Eyebrow>The fresh collections</Eyebrow>
                <h2>Shop by Category</h2>
              </div>
              <button type="button" className="text-link" onClick={() => navigate('shop')}>
                View all products
                <ArrowRight size={16} />
              </button>
            </div>
            <div className="category-grid">
              {catCards.map((c, i) => (
                <a
                  key={c.name}
                  href={`#cat-${c.slug}`}
                  className={`category-card ${c.tone}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('category', { category: c.slug });
                  }}
                >
                  <div className="category-image">
                    <img src={c.image} alt={`${c.name} collection`} loading="lazy" decoding="async" />
                  </div>
                  <div className="category-copy">
                    <span className="category-index">
                      <span />
                      COLLECTION 0{i + 1}
                    </span>
                    <h3>{c.name}</h3>
                    <p>{c.description}</p>
                    <span className="category-cta">
                      Explore Now
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          <section className="picks-section" id="fresh-picks">
            <div className="container">
              <div className="section-heading">
                <div>
                  <Eyebrow>Handpicked for your basket</Eyebrow>
                  <h2>Our Fresh Picks</h2>
                </div>
                <button type="button" className="text-link" onClick={() => navigate('shop')}>
                  Shop the collection
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="product-grid">{picks.map(renderProductCard)}</div>
            </div>
          </section>

          <section className="container promise-section">
            <div className="center-head">
              <Eyebrow>The {store.storeName} difference</Eyebrow>
              <h2>Freshness, with care.</h2>
            </div>
            <div className="promise-grid">
              {[
                [Sprout, 'Fresh selection', 'Produce chosen with flavour and freshness in mind.'],
                [ShieldCheck, 'Quality you can trust', 'Clear product details and straightforward pricing.'],
                [PackageCheck, 'Carefully packed', 'Thoughtful packing for your delicate produce.'],
                [Truck, 'Doorstep delivery', 'Your market favourites, delivered to your home.'],
              ].map(([Icon, title, body]) => {
                const Symbol = Icon as typeof Leaf;
                return (
                  <article key={String(title)}>
                    <Symbol strokeWidth={1.3} size={29} />
                    <h3>{String(title)}</h3>
                    <p>{String(body)}</p>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="container">
            <div className="promo">
              <Botanical />
              <div>
                <Eyebrow>Everyday goodness</Eyebrow>
                <h2>Good Food. Better Living.</h2>
                <p>Bring home the goodness of fresh produce from {store.storeName}.</p>
                <button type="button" className="btn btn-cream" onClick={() => navigate('shop')}>
                  Shop Fresh
                  <ArrowUpRight size={16} />
                </button>
              </div>
              <img loading="lazy" src="/templates/dijla/images/vegetables.webp" alt="A fresh selection of garden vegetables" />
            </div>
          </section>

          {offers.length > 0 && (
            <section className="container section">
              <div className="section-heading">
                <div>
                  <Eyebrow>A little extra value</Eyebrow>
                  <h2>Market Offers</h2>
                </div>
                <button type="button" className="text-link" onClick={() => navigate('shop', { offer: true })}>
                  All offers
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="product-grid">{offers.slice(0, 4).map(renderProductCard)}</div>
            </section>
          )}

          <section className="container review-section">
            <Eyebrow>From your table</Eyebrow>
            <h2>Customer Notes</h2>
            <div className="review-note">
              <Flower2 size={26} strokeWidth={1.3} />
              <div>
                <b>Real orders. Honest reviews.</b>
                <p>
                  Every order at {store.storeName} is packed fresh and delivered with care across our service areas.
                </p>
              </div>
              <button type="button" className="text-link" onClick={() => navigate('contact')}>
                Contact us
                <ArrowRight size={15} />
              </button>
            </div>
          </section>

          {/* Newsletter */}
          <section className="newsletter">
            <Botanical />
            <div className="container newsletter-inner">
              <div>
                <Eyebrow>Notes from the market</Eyebrow>
                <h2>Stay Fresh With Us</h2>
                <p>Seasonal arrivals, special offers and a little fresh inspiration.</p>
              </div>
              <div className="newsletter-form">
                {nlDone ? (
                  <div className="subscribed">
                    <Check size={19} />
                    You&apos;re on the list! Thanks for subscribing.
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!nlEmail.trim()) return;
                      setNlDone(true);
                      setNlEmail('');
                    }}
                  >
                    <Mail size={18} />
                    <input
                      type="email"
                      placeholder="Your email address"
                      value={nlEmail}
                      onChange={(e) => setNlEmail(e.target.value)}
                      required
                    />
                    <button type="submit">
                      Subscribe
                      <ArrowRight size={15} />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </section>
        </main>
      )}

      {/* ==================== VIEW: SHOP / CATEGORY ==================== */}
      {(view === 'shop' || view === 'category') && (
        <main className="shop-page">
          <section className={`collection-head ${activeCategory ? 'warm' : ''}`}>
            <Botanical />
            <div className="container">
              <div className="breadcrumbs">
                <a
                  href="#home"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('home');
                  }}
                >
                  Home
                </a>
                <span>
                  <ChevronRight size={12} />
                  {activeCategory || (offerOnly ? 'Market Offers' : 'Shop all')}
                </span>
              </div>
              <Eyebrow>{activeCategory ? 'The fresh collections' : 'Welcome to the market'}</Eyebrow>
              <h1>{activeCategory || (offerOnly ? 'Market Offers' : 'Shop All Produce')}</h1>
              <p>{store.tagline || 'From orchard favourites to garden essentials. Find your fresh.'}</p>
            </div>
          </section>
          <div className="container shop-body">
            <div className="shop-controls">
              <div className="filter-pills">
                <button
                  type="button"
                  className={!activeCategory && !offerOnly ? 'selected' : ''}
                  onClick={() => navigate('shop')}
                >
                  All produce
                </button>
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c}
                    className={activeCategory === c ? 'selected' : ''}
                    onClick={() => navigate('category', { category: c })}
                  >
                    {c}
                  </button>
                ))}
                <button
                  type="button"
                  className={offerOnly ? 'selected' : ''}
                  onClick={() => navigate('shop', { offer: true })}
                >
                  Offers
                </button>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="search-input" style={{ margin: 0, minWidth: 220 }}>
                  <Search size={16} />
                  <input
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Filter products..."
                  />
                </div>
                <select
                  value={shopSort}
                  onChange={(e) => setShopSort(e.target.value as typeof shopSort)}
                  style={{ padding: '10px 14px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--glass-fill)', color: 'var(--text)' }}
                >
                  <option value="featured">Featured</option>
                  <option value="low">Price: Low to High</option>
                  <option value="high">Price: High to Low</option>
                  <option value="name">Name: A–Z</option>
                </select>
              </div>
            </div>
            {shopItems.length === 0 ? (
              <div className="empty">
                <span className="empty-icon">
                  <ShoppingBasket size={32} strokeWidth={1.3} />
                </span>
                <h2>No matching produce</h2>
                <p>Try clearing your filter or browsing all products.</p>
                <button type="button" className="btn" onClick={() => { setShopSearch(''); navigate('shop'); }}>
                  View all products <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div className="product-grid">{shopItems.map(renderProductCard)}</div>
            )}
          </div>
        </main>
      )}

      {/* ==================== VIEW: PRODUCT DETAIL ==================== */}
      {view === 'product' && activeProduct && (
        <main className="container page">
          <div className="breadcrumbs">
            <a href="#home" onClick={(e) => { e.preventDefault(); navigate('home'); }}>Home</a>
            <span><ChevronRight size={12} /><a href="#shop" onClick={(e) => { e.preventDefault(); navigate('shop'); }}>Shop</a></span>
            <span><ChevronRight size={12} />{activeProduct.name}</span>
          </div>
          <div className="product-detail">
            <div className="detail-img">
              <img src={activeProduct.imageUrl || '/templates/dijla/images/category-fruit.webp'} alt={activeProduct.name} />
            </div>
            <div className="detail-copy">
              <Eyebrow>{activeProduct.category || 'Our fresh market'}</Eyebrow>
              <h1>{activeProduct.name}</h1>
              <span className={`stock${activeProduct.stock > 0 ? '' : ' out'}`}>
                <i />
                {activeProduct.stock > 0 ? `In stock (${activeProduct.stock} available)` : 'Currently sold out'}
              </span>
              <div className="detail-price">
                {money(activeProduct.price)}
                {activeProduct.oldPrice > activeProduct.price && <del>{money(activeProduct.oldPrice)}</del>}
              </div>
              <p>{activeProduct.description}</p>
              <div className="detail-actions">
                <div className="quantity">
                  <button type="button" onClick={() => setQuickQty((q) => Math.max(1, q - 1))}>
                    <Minus size={15} />
                  </button>
                  <span>{quickQty}</span>
                  <button type="button" onClick={() => setQuickQty((q) => Math.min(activeProduct.stock || 99, q + 1))}>
                    <Plus size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn"
                  disabled={activeProduct.stock <= 0 && !previewMode}
                  onClick={() => {
                    addToCart(activeProduct, quickQty);
                    setQuickQty(1);
                  }}
                >
                  <ShoppingBasket size={17} /> Add to Cart
                </button>
              </div>
              <div className="delivery-hint">
                <Truck size={17} />
                <span>Freshly packed &amp; delivered via Cash on Delivery.</span>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* ==================== VIEW: ABOUT / CONTACT ==================== */}
      {view === 'about' && (
        <main className="container page narrow">
          <Eyebrow>Our story</Eyebrow>
          <h1>About {store.storeName}</h1>
          <p className="page-intro">{store.description || store.tagline}</p>
          <div className="promise-grid" style={{ marginTop: 32 }}>
            <article><Sprout size={28} strokeWidth={1.3} /><h3>Curated Daily</h3><p>Handpicked selection focused on peak freshness and quality.</p></article>
            <article><ShieldCheck size={28} strokeWidth={1.3} /><h3>Honest Pricing</h3><p>Clear product details and fair market prices on every basket.</p></article>
          </div>
          <div style={{ marginTop: 36 }}>
            <button type="button" className="btn" onClick={() => navigate('shop')}>
              Browse the Market <ArrowRight size={16} />
            </button>
          </div>
        </main>
      )}

      {view === 'contact' && (
        <main className="container page narrow">
          <Eyebrow>Customer care</Eyebrow>
          <h1>Contact {store.storeName}</h1>
          <p className="page-intro">Have a question about an order, delivery time, or fresh stock? Reach out directly.</p>
          <div className="panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
            {store.contactEmail && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Mail size={18} />
                <a href={`mailto:${store.contactEmail}`}><b>{store.contactEmail}</b></a>
              </div>
            )}
            {store.contactPhone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Phone size={18} />
                <a href={`tel:${store.contactPhone}`}><b>{store.contactPhone}</b></a>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Sparkles size={18} />
              <span>Hosted on <b>Devzard</b> · {formatStoreUrl(store.subdomain)}</span>
            </div>
          </div>
        </main>
      )}

      {/* ==================== FOOTER ==================== */}
      <footer>
        <div className="container footer-grid">
          <div className="footer-brand">
            <a href="#home" className="brand brand-light" onClick={(e) => { e.preventDefault(); navigate('home'); }}>
              <img src={storeLogo} alt={store.storeName} width="60" height="60" />
              <span>
                <b>{store.storeName}</b>
                <small>{(store.category || 'FRESH MARKET').toUpperCase()}</small>
              </span>
            </a>
            <p>{store.tagline || 'Thoughtfully selected favourites, from our fresh market to your table.'}</p>
          </div>
          <div>
            <h4>The Market</h4>
            <a href="#shop" onClick={(e) => { e.preventDefault(); navigate('shop'); }}>Shop all produce</a>
            {categories.map((c) => (
              <a key={c} href={`#cat-${c}`} onClick={(e) => { e.preventDefault(); navigate('category', { category: c }); }}>{c}</a>
            ))}
            <a href="#offers" onClick={(e) => { e.preventDefault(); navigate('shop', { offer: true }); }}>Special offers</a>
          </div>
          <div>
            <h4>Customer Care</h4>
            <a href="#contact" onClick={(e) => { e.preventDefault(); navigate('contact'); }}>Contact us</a>
            <a href="#about" onClick={(e) => { e.preventDefault(); navigate('about'); }}>Our story</a>
            <button type="button" style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textAlign: 'left' }} onClick={() => setOverlay('cart')}>View cart</button>
          </div>
          <div>
            <h4>{store.storeName}</h4>
            {store.contactEmail && <a href={`mailto:${store.contactEmail}`}>{store.contactEmail}</a>}
            {store.contactPhone && <a href={`tel:${store.contactPhone}`}>{store.contactPhone}</a>}
            <a href="#contact" onClick={(e) => { e.preventDefault(); navigate('contact'); }}>
              <MessageCircle size={14} /> Customer support
            </a>
            <span className="payment-note">
              <Wallet size={15} /> Cash on delivery
            </span>
          </div>
        </div>
        <div className="footer-bottom container">
          <span>© {new Date().getFullYear()} {store.storeName}</span>
          <div>
            <Link href="/">Powered by Devzard</Link>
            <Link href="/merchant">Store admin</Link>
          </div>
        </div>
      </footer>

      {/* ==================== OVERLAYS ==================== */}
      {overlay === 'search' && (
        <div className="overlay search-dialog">
          <div className="scrim" onClick={() => setOverlay(null)} />
          <div className="overlay-panel" role="dialog" aria-modal="true" aria-label="Search products">
            <button type="button" className="icon-btn close-overlay" onClick={() => setOverlay(null)}>
              <X size={21} />
            </button>
            <Eyebrow>Discover the market</Eyebrow>
            <h2>What&apos;s on your list?</h2>
            <form
              className="search-input"
              onSubmit={(e) => {
                e.preventDefault();
                setShopSearch(searchQuery);
                navigate('shop');
              }}
            >
              <Search size={19} />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search fruits and vegetables…"
              />
              <button type="submit"><ArrowRight size={20} /></button>
            </form>
            <div className="search-list">
              {products
                .filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                .slice(0, 5)
                .map((p) => (
                  <a
                    key={p.id}
                    href={`#product-${p.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('product', { product: p });
                    }}
                  >
                    <img src={p.imageUrl || '/templates/dijla/images/category-fruit.webp'} alt="" />
                    <div>
                      <b>{p.name}</b>
                      <small>{p.category} · {money(p.price)}</small>
                    </div>
                    <ChevronRight size={16} />
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}

      {overlay === 'menu' && (
        <div className="overlay drawer menu-drawer">
          <div className="scrim" onClick={() => setOverlay(null)} />
          <div className="overlay-panel" role="dialog" aria-modal="true">
            <button type="button" className="icon-btn close-overlay" onClick={() => setOverlay(null)}>
              <X size={21} />
            </button>
            <div className="brand">
              <img src={storeLogo} alt={store.storeName} width="48" height="48" />
              <span><b>{store.storeName}</b><small>{store.category}</small></span>
            </div>
            <div className="menu-links">
              <a href="#home" onClick={(e) => { e.preventDefault(); navigate('home'); }}>Home <ArrowRight size={16} /></a>
              <a href="#shop" onClick={(e) => { e.preventDefault(); navigate('shop'); }}>Shop all produce <ArrowRight size={16} /></a>
              {categories.map((c) => (
                <a key={c} href={`#cat-${c}`} onClick={(e) => { e.preventDefault(); navigate('category', { category: c }); }}>{c} <ArrowRight size={16} /></a>
              ))}
              <a href="#about" onClick={(e) => { e.preventDefault(); navigate('about'); }}>About Us <ArrowRight size={16} /></a>
              <a href="#contact" onClick={(e) => { e.preventDefault(); navigate('contact'); }}>Contact Us <ArrowRight size={16} /></a>
            </div>
          </div>
        </div>
      )}

      {quickView && (
        <div className="overlay dialog">
          <div className="scrim" onClick={() => setQuickView(null)} />
          <div className="overlay-panel" role="dialog" aria-modal="true" style={{ maxWidth: 820 }}>
            <button type="button" className="icon-btn close-overlay" onClick={() => setQuickView(null)}>
              <X size={21} />
            </button>
            <div className="product-detail compact">
              <div className="detail-img">
                <img src={quickView.imageUrl || '/templates/dijla/images/category-fruit.webp'} alt={quickView.name} />
              </div>
              <div className="detail-copy">
                <Eyebrow>{quickView.category || 'Our fresh market'}</Eyebrow>
                <h1>{quickView.name}</h1>
                <div className="detail-price">
                  {money(quickView.price)}
                  {quickView.oldPrice > quickView.price && <del>{money(quickView.oldPrice)}</del>}
                </div>
                <p>{quickView.description}</p>
                <div className="detail-actions">
                  <div className="quantity">
                    <button type="button" onClick={() => setQuickQty((q) => Math.max(1, q - 1))}><Minus size={15} /></button>
                    <span>{quickQty}</span>
                    <button type="button" onClick={() => setQuickQty((q) => Math.min(quickView.stock || 99, q + 1))}><Plus size={15} /></button>
                  </div>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      addToCart(quickView, quickQty);
                      setQuickView(null);
                    }}
                  >
                    <ShoppingBasket size={16} /> Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {overlay === 'cart' && (
        <div className="overlay drawer cart-drawer">
          <div className="scrim" onClick={() => setOverlay(null)} />
          <div className="overlay-panel" role="dialog" aria-modal="true" aria-label="Shopping cart">
            <button type="button" className="icon-btn close-overlay" onClick={() => setOverlay(null)}>
              <X size={21} />
            </button>
            <div className="drawer-head">
              <Eyebrow>Your fresh market</Eyebrow>
              <h2>Your Cart <small>{cartCount}</small></h2>
            </div>

            {orderComplete ? (
              <div style={{ textAlign: 'center', padding: '40px 12px' }}>
                <CheckCircle2 size={48} style={{ color: '#2e7d32', margin: '0 auto 12px' }} />
                <h3>Order Confirmed!</h3>
                <p>Order <b>{orderComplete.orderNumber}</b> · {money(orderComplete.total)}</p>
                <p style={{ marginTop: 8 }}>Payment method: Cash on Delivery</p>
                <button type="button" className="btn" style={{ marginTop: 20 }} onClick={() => { setOrderComplete(null); setOverlay(null); }}>
                  Continue Shopping
                </button>
              </div>
            ) : cart.length === 0 ? (
              <div className="empty" style={{ padding: '40px 12px' }}>
                <span className="empty-icon"><ShoppingBasket size={32} strokeWidth={1.3} /></span>
                <h3>Your basket is empty</h3>
                <p>Add fresh picks to get started.</p>
                <button type="button" className="btn" onClick={() => navigate('shop')}>
                  Explore the market <ArrowRight size={16} />
                </button>
              </div>
            ) : checkoutMode ? (
              <form onSubmit={handleCheckout} style={{ display: 'grid', gap: 12 }}>
                <input required placeholder="Full Name" value={customer.customerName} onChange={(e) => setCustomer({ ...customer, customerName: e.target.value })} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', color: '#222' }} />
                <input type="email" required placeholder="Email Address" value={customer.customerEmail} onChange={(e) => setCustomer({ ...customer, customerEmail: e.target.value })} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', color: '#222' }} />
                <input required placeholder="Phone Number" value={customer.customerPhone} onChange={(e) => setCustomer({ ...customer, customerPhone: e.target.value })} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', color: '#222' }} />
                <textarea required rows={3} placeholder="Shipping Address" value={customer.shippingAddress} onChange={(e) => setCustomer({ ...customer, shippingAddress: e.target.value })} style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', background: '#fff', color: '#222' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                  <b>Total (COD)</b>
                  <b>{money(cartSubtotal)}</b>
                </div>
                <button type="submit" className="btn" disabled={submittingOrder}>
                  {submittingOrder ? 'Placing Order…' : 'Place Cash on Delivery Order'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setCheckoutMode(false)}>
                  Back to Cart
                </button>
              </form>
            ) : (
              <>
                <div className="cart-lines">
                  {cart.map((item) => (
                    <article className="cart-line" key={item.product.id}>
                      <img src={item.product.imageUrl || '/templates/dijla/images/category-fruit.webp'} alt={item.product.name} />
                      <div className="cart-line-body">
                        <h3>{item.product.name}</h3>
                        <p>{item.product.category} · {money(item.product.price)}</p>
                        <div className="quantity">
                          <button type="button" onClick={() => updateCartQty(item.product.id, item.quantity - 1)}><Minus size={14} /></button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => updateCartQty(item.product.id, item.quantity + 1)}><Plus size={14} /></button>
                        </div>
                      </div>
                      <div className="line-end">
                        <strong>{money(item.product.price * item.quantity)}</strong>
                        <button type="button" className="icon-btn" onClick={() => updateCartQty(item.product.id, 0)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="drawer-foot" style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                    <span>Subtotal</span>
                    <strong>{money(cartSubtotal)}</strong>
                  </div>
                  <button type="button" className="btn" style={{ width: '100%' }} onClick={() => setCheckoutMode(true)}>
                    Proceed to Checkout <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {localToast && (
        <div className="toast" role="status">
          <Leaf size={16} />
          {localToast}
        </div>
      )}
    </div>
  );
}
