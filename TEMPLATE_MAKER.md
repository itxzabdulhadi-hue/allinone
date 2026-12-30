# Devzard Template Maker Guide

Welcome to the official **Template Maker** guide for **Devzard**.  
This guide explains how to build, package, preview, and upload website templates supported by Devzard.

Devzard supports **two kinds of templates**:

1. **Preset Theme Templates (`preset`)** — JSON manifests that configure colors, fonts, gradients, and metadata on top of one of Devzard's built-in e-commerce engines (`dijla`, `minimal`, the dark fashion/beauty engine `noir` — **Noir Atelier** — or the themed `atelier` engine behind Velvet Rose, Pulse Tech, Bloom Market and 7 more), complete with the full shopping cart, product detail modal, checkout, likes, and live merchant editor.
2. **Custom HTML / CSS Templates (`custom_html`)** — Standalone responsive HTML/CSS/JS templates rendered safely inside a sandboxed iframe (`sandbox="allow-scripts allow-popups"`). Devzard automatically replaces store, product, and ad placeholders at render time.

---

## Quick Comparison

| Feature | Preset Theme (`preset`) | Custom HTML (`custom_html`) |
| --- | --- | --- |
| Built-in cart & COD checkout | Yes (automatic) | Custom UI or link to contact/store actions |
| Merchant live color/logo/hero editing | Yes | Yes (via `{{placeholders}}`) |
| Custom layout & animations | Inherits `dijla` / `minimal` / `noir` / `atelier` | 100% custom HTML/CSS |
| Devzard platform ads support | Automatic | Via `{{#ads}}...{{/ads}}` loop |
| Upload format | `.json` manifest or Admin form | `.html` file, `.json` manifest, or Admin form |
| Max HTML size | N/A | 200 KB (`200,000` chars) |

---

## Step 1: Choose a Template Kind

### Option A — Preset Theme Manifest (`.json`)

Save a file like `my-preset.json`:

```json
{
  "name": "Velvet Atelier",
  "badge": "EDITORIAL",
  "tagline": "Warm monochrome luxury lookbook",
  "description": "High-contrast serif editorial storefront crafted for boutiques, jewelry, and leather goods.",
  "features": [
    "Serif display typography",
    "Curated editorial hero section",
    "Built-in cart & COD checkout",
    "Dark & Light storefront friendly"
  ],
  "kind": "preset",
  "baseTemplate": "minimal",
  "defaultThemeMode": "dark",
  "defaultThemeColor": "#18181b",
  "defaultAccentColor": "#0ea5e9",
  "defaultFontStyle": "serif",
  "previewGradient": "from-black via-zinc-900 to-sky-950",
  "previewImage": "",
  "author": "Your Name",
  "version": "1.0.0"
}
```

### Option B — Custom HTML Template (`.html`)

Devzard uses a simple Mustache-style placeholder engine (`lib/templates.ts` -> `renderCustomTemplateHtml`).

#### Available Store Placeholders

| Placeholder | Value |
| --- | --- |
| `{{storeName}}` | Store display name |
| `{{tagline}}` | Store tagline |
| `{{description}}` | Full store bio/description |
| `{{category}}` | Store category (e.g. `Fashion`, `Electronics`) |
| `{{subdomain}}` | Store subdomain slug |
| `{{logoUrl}}` | Store logo URL (validated safe URL) |
| `{{heroImageUrl}}` | Hero banner image URL |
| `{{heroTitle}}` | Hero headline |
| `{{heroSubtitle}}` | Hero subheadline |
| `{{announcement}}` | Top announcement bar message |
| `{{themeColor}}` | Merchant primary hex color (validated `#RRGGBB`) |
| `{{accentColor}}` | Merchant accent hex color (validated `#RRGGBB`) |
| `{{themeMode}}` | `light` or `dark` |
| `{{fontFamily}}` | CSS font-family stack matching store font style |
| `{{views}}` | Total store views count |
| `{{likesCount}}` | Total likes count |
| `{{contactEmail}}` | Merchant support email |
| `{{whatsapp}}` | Merchant WhatsApp number |
| `{{instagram}}` | Merchant Instagram handle |
| `{{year}}` | Current 4-digit year |

#### Product Loop (`{{#products}}...{{/products}}`)

Inside `{{#products}} ... {{/products}}`:

| Placeholder | Value |
| --- | --- |
| `{{name}}` | Product name |
| `{{description}}` | Product description |
| `{{price}}` | Numeric price |
| `{{comparePrice}}` | Compare-at price (or empty) |
| `{{formattedPrice}}` | Formatted price string (e.g. `Rs. 4,500`) |
| `{{category}}` | Product category |
| `{{imageUrl}}` | Product image URL |
| `{{stock}}` | Available inventory |
| `{{badge}}` | Optional badge text (`NEW`, `SALE`, etc.) |
| `{{currency}}` | Store currency code |

#### Optional Platform Ads Loop (`{{#ads}}...{{/ads}}`)

If the store has `showAds` enabled and Devzard has active ads targeted at it, Devzard populates `{{#ads}} ... {{/ads}}`:

| Placeholder | Value |
| --- | --- |
| `{{title}}` | Ad headline |
| `{{description}}` | Ad body copy |
| `{{imageUrl}}` | Ad image URL |
| `{{linkUrl}}` | Safe destination URL |
| `{{ctaText}}` | Call-to-action button label |
| `{{badgeText}}` | Label badge (e.g. `Sponsored`) |

---

## Step 2: Minimal Working Custom HTML Example

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{{storeName}}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: {{fontFamily}};
      background: #0a0a0a;
      color: #f4f4f5;
      line-height: 1.5;
    }
    .bar {
      background: {{accentColor}};
      color: #000;
      text-align: center;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 800;
    }
    header {
      padding: 64px 24px;
      text-align: center;
      background: radial-gradient(circle at top, rgba(14,165,233,0.2), transparent 60%);
      border-bottom: 1px solid #27272a;
    }
    h1 { font-size: clamp(32px, 6vw, 56px); font-weight: 900; letter-spacing: -0.03em; }
    .sub { color: #a1a1aa; margin-top: 12px; max-width: 600px; margin-inline: auto; }
    .grid {
      max-width: 1120px;
      margin: 40px auto;
      padding: 0 20px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 20px;
    }
    .card {
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 16px;
      overflow: hidden;
    }
    .card img { width: 100%; height: 220px; object-fit: cover; display: block; }
    .card-body { padding: 14px; }
    .price { color: {{accentColor}}; font-weight: 800; margin-top: 6px; }
    footer {
      text-align: center;
      padding: 36px 20px;
      border-top: 1px solid #27272a;
      color: #71717a;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="bar">{{announcement}}</div>
  <header>
    <h1>{{storeName}}</h1>
    <p class="sub">{{heroSubtitle}}</p>
  </header>
  <section class="grid">
    {{#products}}
    <article class="card">
      <img src="{{imageUrl}}" alt="{{name}}" />
      <div class="card-body">
        <h3>{{name}}</h3>
        <p class="price">{{formattedPrice}}</p>
      </div>
    </article>
    {{/products}}
  </section>
  <footer>© {{year}} {{storeName}} · Powered by Devzard</footer>
</body>
</html>
```

---

## Step 3: Upload Your Template to Devzard

1. Sign in with a **Devzard Admin** account.
2. Go to **Admin Panel** (`/admin`) -> **Templates** tab.
3. Click **Upload Template**.
4. Either:
   - Click **Import .JSON / .HTML** to auto-fill everything from your file, OR
   - Fill out the form and paste your HTML directly.
5. Click **Upload & Publish**.
6. Your template immediately appears on:
   - `/templates` (public template gallery)
   - Merchant setup wizard (new stores)
   - Merchant Live Store Editor (`/merchant`) -> Design & Theme tab

### Hide or Remove Templates

In **Admin Panel -> Templates**:
- **Hide / Show** toggles `isHidden`. Hidden templates are removed from `/templates` and merchant pickers, while existing stores using them keep rendering safely.
- **Delete** permanently removes a template and safely reassigns any store using it to the flagship **Bewelz** template. (The core `bewelz` template cannot be deleted, only hidden.)

---

## Step 4: Security & Quality Checklist

Before publishing a template:

- **Escape-safe design:** Devzard automatically HTML-escapes all injected text placeholders and validates hex colors and URLs (`http:`, `https:`, `/`, or `data:image/`).
- **Sandboxed execution:** Custom HTML runs inside `<iframe sandbox="allow-scripts allow-popups">`, isolating cookies, localStorage, and parent DOM from template scripts.
- **No external localhost URLs:** Always use `https://` URLs or inline SVG/CSS. Never hardcode `http://localhost:...`.
- **Responsive design:** Include `<meta name="viewport" content="width=device-width, initial-scale=1" />` and test both desktop (`1280px`) and mobile (`375px`).
- **Missing image resilience:** Set a subtle `background` color on image containers in case a merchant has not uploaded an image yet.
- **Clear contrast:** Respect `{{themeColor}}` and `{{accentColor}}` without creating unreadable text contrast.

---

## API Reference (For Automated Pipelines)

| Method & Endpoint | Auth | Description |
| --- | --- | --- |
| `GET /api/templates` | Public | Lists visible (`!isHidden`) templates |
| `GET /api/admin/templates` | Admin | Lists all templates with `storesUsing` count |
| `POST /api/admin/templates` | Admin | Creates a new `preset` or `custom_html` template |
| `PATCH /api/admin/templates/:id` | Admin | Updates template metadata, HTML, or `isHidden` |
| `DELETE /api/admin/templates/:id` | Admin | Deletes a template (reassigns orphaned stores to `bewelz`) |

Happy building with **Devzard Template Maker**!
