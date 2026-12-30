'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Code2,
  Download,
  Copy,
  Check,
  ShieldCheck,
  Layers,
  Upload,
  EyeOff,
  Sparkles,
  ArrowRight,
  FileJson,
  FileCode2,
  Loader2,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { STARTER_CUSTOM_HTML } from '@/lib/templates';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

const SAMPLE_JSON_MANIFEST = JSON.stringify(
  {
    name: 'Obsidian Atelier',
    badge: 'CUSTOM',
    tagline: 'Bold monochrome storefront with electric cyan accents',
    description: 'High-contrast modern e-commerce layout tailored for fashion drops, tech accessories, and boutiques.',
    features: [
      'Responsive CSS Grid product gallery',
      'Live store colors & hero placeholders',
      'Announcement bar & footer branding',
      'Sandboxed iframe security',
    ],
    kind: 'preset',
    baseTemplate: 'dijla',
    defaultThemeMode: 'dark',
    defaultThemeColor: '#09090b',
    defaultAccentColor: '#0ea5e9',
    defaultFontStyle: 'sans',
    previewGradient: 'from-black via-zinc-900 to-sky-900',
    previewImage: '',
    author: 'Devzard Community',
    version: '1.0.0',
  },
  null,
  2
);

const STORE_TOKENS = [
  ['{{storeName}}', 'Store display name'],
  ['{{tagline}}', 'Short store tagline'],
  ['{{description}}', 'Full store bio / description'],
  ['{{category}}', 'Store category (Fashion, Tech, etc.)'],
  ['{{subdomain}}', 'Subdomain slug'],
  ['{{logoUrl}}', 'Safe store logo image URL'],
  ['{{heroImageUrl}}', 'Safe hero banner image URL'],
  ['{{heroTitle}}', 'Hero headline text'],
  ['{{heroSubtitle}}', 'Hero subheadline text'],
  ['{{announcement}}', 'Top promo / announcement text'],
  ['{{themeColor}}', 'Validated hex primary color'],
  ['{{accentColor}}', 'Validated hex accent color'],
  ['{{fontFamily}}', 'CSS font-family matching store font setting'],
  ['{{views}}', 'Total storefront views count'],
  ['{{likesCount}}', 'Total store likes count'],
  ['{{contactEmail}}', 'Merchant support email'],
  ['{{whatsapp}}', 'Merchant WhatsApp contact'],
  ['{{instagram}}', 'Merchant Instagram handle'],
  ['{{year}}', 'Current 4-digit year'],
];

const PRODUCT_TOKENS = [
  ['{{name}}', 'Product title'],
  ['{{description}}', 'Product description'],
  ['{{formattedPrice}}', 'Formatted price (e.g. Rs. 4,500)'],
  ['{{price}}', 'Raw numeric price'],
  ['{{comparePrice}}', 'Compare-at price if set'],
  ['{{category}}', 'Product category'],
  ['{{imageUrl}}', 'Safe product image URL'],
  ['{{stock}}', 'Inventory quantity'],
  ['{{badge}}', 'Badge text (NEW, SALE, etc.)'],
  ['{{currency}}', 'Currency code'],
];

const AD_TOKENS = [
  ['{{title}}', 'Ad title'],
  ['{{description}}', 'Ad description copy'],
  ['{{imageUrl}}', 'Ad background image URL'],
  ['{{linkUrl}}', 'Safe destination URL'],
  ['{{ctaText}}', 'CTA button text'],
  ['{{badgeText}}', 'Badge label (e.g. Sponsored)'],
];

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function TemplateMakerPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
              The Template Maker guide is restricted exclusively to Devzard platform administrators.
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <button onClick={() => router.push('/')} className="btn-secondary">
                Back to Explore
              </button>
              <button onClick={() => router.push('/login')} className="btn-primary">
                Admin Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast('Copied to clipboard!', 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast('Could not copy automatically.', 'error');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-dz-bg text-dz-text">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-10 sm:px-6">
        {/* Hero */}
        <section className="dz-hero-bg overflow-hidden rounded-3xl border border-zinc-800 p-8 text-white shadow-xl sm:p-10">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
              <BookOpen className="h-3.5 w-3.5" /> Official Developer Guide
            </span>
            <h1 className="text-3xl font-black tracking-tight sm:text-5xl">Template Maker</h1>
            <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
              Learn how to design, package, test, and upload custom storefront templates supported by Devzard — from
              simple JSON theme presets to full custom HTML/CSS storefronts with live merchant data.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => {
                  downloadTextFile('devzard-starter-template.html', STARTER_CUSTOM_HTML, 'text/html;charset=utf-8');
                  toast('Downloaded devzard-starter-template.html', 'success');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-sky-400"
              >
                <FileCode2 className="h-4 w-4" /> Download Starter HTML
              </button>
              <button
                onClick={() => {
                  downloadTextFile('devzard-template-manifest.json', SAMPLE_JSON_MANIFEST, 'application/json');
                  toast('Downloaded devzard-template-manifest.json', 'success');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <FileJson className="h-4 w-4" /> Download Sample JSON
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/25"
              >
                Open Admin Uploader <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Two Supported Kinds */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="card-surface space-y-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-dz-accent text-dz-accent-fg">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-extrabold text-dz-text">1. Preset Theme Templates</h2>
            <p className="text-sm text-dz-muted">
              A lightweight <code className="rounded bg-dz-elevated px-1.5 py-0.5 text-xs">.json</code> manifest built on
              top of Devzard&apos;s built-in engines (<strong>Dijla Fresh Market</strong> or <strong>Minimal Luxe</strong>). Automatically inherits the full shopping cart, product modal, likes, checkout,
              and merchant editor.
            </p>
            <ul className="space-y-1.5 text-xs text-dz-muted">
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" /> Fast to create &amp; zero HTML maintenance
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" /> Built-in Cash-on-Delivery checkout &amp; order tracking
              </li>
              <li className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-sky-500" /> Automatic Devzard Ads banner placement
              </li>
            </ul>
          </div>

          <div className="card-surface space-y-3 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 text-black">
              <Code2 className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-extrabold text-dz-text">2. Custom HTML / CSS Templates</h2>
            <p className="text-sm text-dz-muted">
              Upload any single-file responsive <code className="rounded bg-dz-elevated px-1.5 py-0.5 text-xs">.html</code>{' '}
              design (up to 200 KB). Devzard replaces <code className="rounded bg-dz-elevated px-1.5 py-0.5 text-xs">{'{{placeholders}}'}</code>{' '}
              with live store, product, and ad data and renders it inside a sandboxed iframe.
            </p>
            <ul className="space-y-1.5 text-xs text-dz-muted">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Sandboxed iframe protects user sessions &amp; cookies
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Auto HTML-escaping &amp; hex color / URL sanitization
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> 100% creative control over layout &amp; styling
              </li>
            </ul>
          </div>
        </section>

        {/* How to Upload */}
        <section className="card-surface space-y-5 p-6 sm:p-8">
          <h2 className="text-2xl font-extrabold text-dz-text">How to Publish, Hide, or Remove Templates</h2>
          <div className="grid gap-4 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Create File',
                desc: 'Build a .json preset manifest or a .html custom storefront using the starter files above.',
                icon: Download,
              },
              {
                step: '02',
                title: 'Open Admin Panel',
                desc: 'Sign in as a Devzard Admin and navigate to Admin Panel → Templates tab.',
                icon: ShieldCheck,
              },
              {
                step: '03',
                title: 'Import & Publish',
                desc: 'Click Upload Template → Import .JSON / .HTML, adjust preview image or colors, and publish.',
                icon: Upload,
              },
              {
                step: '04',
                title: 'Hide or Remove',
                desc: 'Toggle Hide to remove from merchant pickers without breaking existing stores, or Delete to reassign.',
                icon: EyeOff,
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-dz-border bg-dz-elevated p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-black text-sky-500">STEP {item.step}</span>
                  <item.icon className="h-4 w-4 text-dz-muted" />
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-dz-text">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-dz-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Placeholders Reference */}
        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold text-dz-text">Placeholder Reference</h2>
          <div className="grid gap-5 lg:grid-cols-3">
            {[
              { title: 'Store Tokens', rows: STORE_TOKENS },
              { title: 'Product Loop ({{#products}})', rows: PRODUCT_TOKENS },
              { title: 'Ads Loop ({{#ads}})', rows: AD_TOKENS },
            ].map((group) => (
              <div key={group.title} className="card-surface overflow-hidden">
                <div className="border-b border-dz-border bg-dz-elevated px-4 py-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-dz-text">{group.title}</h3>
                </div>
                <div className="divide-y divide-dz-border">
                  {group.rows.map(([token, desc]) => (
                    <div key={token} className="flex items-start justify-between gap-2 px-4 py-2 text-xs">
                      <code className="shrink-0 rounded bg-sky-500/10 px-1.5 py-0.5 font-mono font-bold text-sky-500">
                        {token}
                      </code>
                      <span className="text-right text-dz-muted">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Code Samples */}
        <section className="grid gap-5 lg:grid-cols-2">
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-dz-border bg-dz-elevated px-4 py-3">
              <span className="text-xs font-extrabold text-dz-text">Sample JSON Manifest</span>
              <button
                onClick={() => handleCopy('json', SAMPLE_JSON_MANIFEST)}
                className="inline-flex items-center gap-1 rounded-lg border border-dz-border bg-dz-surface px-2.5 py-1 text-[11px] font-bold text-dz-text hover:bg-dz-elevated"
              >
                {copiedId === 'json' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </button>
            </div>
            <pre className="max-h-96 overflow-auto bg-[#0a0a0a] p-4 font-mono text-[11px] leading-relaxed text-zinc-200">
              {SAMPLE_JSON_MANIFEST}
            </pre>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-dz-border bg-dz-elevated px-4 py-3">
              <span className="text-xs font-extrabold text-dz-text">Starter Custom HTML Template</span>
              <button
                onClick={() => handleCopy('html', STARTER_CUSTOM_HTML)}
                className="inline-flex items-center gap-1 rounded-lg border border-dz-border bg-dz-surface px-2.5 py-1 text-[11px] font-bold text-dz-text hover:bg-dz-elevated"
              >
                {copiedId === 'html' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </button>
            </div>
            <pre className="max-h-96 overflow-auto bg-[#0a0a0a] p-4 font-mono text-[11px] leading-relaxed text-zinc-200">
              {STARTER_CUSTOM_HTML}
            </pre>
          </div>
        </section>

        {/* Checklist */}
        <section className="card-surface space-y-4 p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-dz-text">Security &amp; Responsive Checklist</h2>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            {[
              'Include <meta name="viewport" content="width=device-width, initial-scale=1" /> for mobile.',
              'Use CSS Grid / Flexbox so cards stack cleanly on narrow phones.',
              'Add subtle background fills behind product & hero images in case a URL is blank.',
              'Keep custom HTML templates single-file and under 200 KB.',
              'Never point links or images to http://localhost or 127.0.0.1.',
              'Test your template with both light & dark primary store colors.',
            ].map((tip) => (
              <div key={tip} className="flex items-start gap-2.5 rounded-xl border border-dz-border bg-dz-elevated p-3 text-xs text-dz-muted">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-dz-dim">
            Full markdown documentation is also included in the repository root as{' '}
            <code className="rounded bg-dz-elevated px-1.5 py-0.5 font-mono text-dz-text">TEMPLATE_MAKER.md</code>.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
