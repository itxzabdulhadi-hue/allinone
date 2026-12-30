# Devzard — Free Online Store Platform & Merchant Builder

Devzard is a self-hosted multi-tenant e-commerce platform built with **Next.js 14 (App Router)**, **TypeScript**, and **Tailwind CSS**. Visitors land on the **Explore Dashboard** to browse, search, like, and bookmark stores hosted on Devzard. Any user can upgrade their account to a **Merchant** to unlock **1 free store slot**, **1 free `*.devzard.online` subdomain**, and the **Bewelz E-commerce Template** with a **private split-screen Live Store Editor**. Devzard platform admins have a dedicated control panel to manage websites, add/remove stores, manage users, and publish ads across the platform and merchant storefronts.

> **Important Note on the Bewelz Template:** When building this project, the GitHub repository `https://github.com/itxzabdulhadi-hue/Bewelz-admin-1` returned `404 Not Found` (it is likely private or renamed). A full custom **Bewelz E-commerce Storefront + Private Bewelz Admin Editor** was built directly into Devzard, along with **Minimal Luxe** and **Tech Nova Grid** templates. You can easily tweak or swap any template styling inside `components/storefront/StorefrontRenderer.tsx` and `lib/templates.ts`.

---

## Features

- **Explore Dashboard (`/`)** — Browse hosted stores, search, filter by category, sort by Trending / Most Liked / Most Bookmarked / Most Viewed / Newest, Featured spotlight, like & bookmark stores, and see active Devzard ads.
- **Authentication (`/register`, `/login`)** — Email + password + repeat password registration, email + password login, scrypt password hashing with per-user random salt, secure `HttpOnly` sessions, and ready-to-use **Google Sign-In / Sign-Up** OAuth 2.0 routes.
- **Account Management (`/account`)** — Edit username, email, bio, and profile picture (upload or URL); change password; switch platform theme (**White, Silver, Black, OLED**); view bookmarked & liked stores; one-click **Become a Merchant** free upgrade.
- **Templates Gallery (`/templates`) & Template Maker Guide (`/template-maker` / [`TEMPLATE_MAKER.md`](./TEMPLATE_MAKER.md))** — Preview and launch dynamic templates (built-in **Dijla Fresh Market**, **Minimal Luxe**, and **Noir Atelier** — a dark-premium fashion & beauty storefront — plus the 10-template **Atelier family** (Velvet Rose, Sahara Sand, Pulse Tech, Bloom Market, Orbit Digital, Terra Home, Golden Hour, Wave Athletics, Mono Studio, Imperial Court), plus any admin-uploaded preset or custom HTML/CSS templates). Full developer guide with placeholders reference, downloadable starter HTML/JSON files, and security checklist.
- **Private Merchant Admin Dashboard (`/merchant`)** — Strictly restricted to the store owner (or Devzard admin):
  - **Overview Analytics**: Views, likes, bookmarks, revenue, orders count, and ad plan status.
  - **Live Split-Screen Store Editor**: Edit store name, tagline, description, template, dark/light mode, primary & accent colors, quick color palettes, font style, announcement bar, hero headline/subtitle/image, logo, currency, and contact details with instant **Desktop / Mobile live preview**.
  - **Products Manager**: Add, edit, and delete products — change product image (file upload or URL), name, price, compare-at price, stock, category, badge (`HOT`, `NEW`, `SALE`, `BESTSELLER`), and description.
  - **Orders Manager**: Customer Cash-on-Delivery orders placed from the storefront appear here with status controls (`pending`, `processing`, `shipped`, `delivered`, `cancelled`).
  - **Domain & Launch**: Real-time subdomain availability checker (`example.devzard.online`), toggle **Live / Draft**, copy shareable link, or delete store.
- **Public Storefront (`/store/[subdomain]` & wildcard `https://store.devzard.online`)** — Full shopping experience with announcement bar, search, category pills, quick-view modal, slide-out cart drawer, Cash-on-Delivery checkout, like/bookmark/share buttons, and Devzard ad placements.
- **Devzard Platform Admin Panel (`/admin`)** — Strictly restricted to `role === 'admin'`:
  - Platform-wide KPI overview (users, merchants, stores, products, orders, GMV, views, likes, bookmarks, ad clicks/impressions).
  - **Manage Websites**: View all stores, add new websites directly, toggle **Ads ON/OFF per store**, **Featured**, **Verified**, **Suspended/Active**, jump into any store's editor, or remove stores.
  - **Templates Manager**: Upload new **Preset** or **Custom HTML/CSS** templates (via form or `.json`/`.html` import), edit metadata & HTML source, **hide/show** templates from merchants without breaking existing stores, or **delete** unused/old templates (reassigning orphaned stores safely to Bewelz).
  - **Ads Manager**: Create, edit, pause/activate, and delete sponsored banners. Target **Explore only**, **Storefronts only**, **Both**, or a **specific merchant store**. Tracks impressions & clicks.
  - **Users Manager**: Search users, grant/revoke merchant status, promote/demote admins, suspend or delete users.
- **Zero External Database Required** — Stores data atomically in `./data/devzard.json` and uploaded images in `./data/uploads/` (served securely via `/api/uploads/[filename]`). Works identically locally, on a VPS, or inside Docker!

---

## 1. Quick Start (Run Locally)

**Requirements:** Node.js **18+** (20 or 22 recommended)

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env.local

# 3. Start the dev server
npm run dev
```

Open **`http://localhost:3000`** in your browser!

### Local Subdomain Testing
Next.js middleware automatically routes `*.localhost:3000` subdomains to the matching store:
- Main Explore Dashboard: `http://localhost:3000`
- Bewelz Fashion Store: `http://bewelz-fashion.localhost:3000` (or `http://localhost:3000/store/bewelz-fashion`)
- TechNova Store: `http://technova.localhost:3000` (or `http://localhost:3000/store/technova`)

### Default Seeded Accounts
On first startup, Devzard automatically seeds `./data/devzard.json` with sample stores and two accounts (customizable via `.env` before first run):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Devzard Admin** | `admin@devzard.online` | `Admin@12345` |
| **Demo Merchant** | `demo@devzard.online` | `Demo@12345` |

> **Security Tip:** Always change `ADMIN_PASSWORD` in `.env` before deploying publicly, or log in and change your password immediately under `/account` → **Password & Security**.

---

## 2. How to Host on a VPS (Ubuntu + PM2 + Nginx)

### Step A — Prepare the Server
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git nginx curl certbot python3-certbot-nginx

# Install Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 to keep Devzard running 24/7
sudo npm install -g pm2
```

### Step B — Clone, Configure & Build
```bash
git clone <your-repo-url> /var/www/devzard
cd /var/www/devzard

cp .env.example .env
nano .env
```

Set these production values inside `.env`:
```env
NEXT_PUBLIC_ROOT_DOMAIN=devzard.online
NEXT_PUBLIC_APP_URL=https://devzard.online
COOKIE_SECURE=true
AUTH_SECRET=replace-with-output-of-openssl-rand-hex-32
DATA_DIR=./data

ADMIN_EMAIL=admin@devzard.online
ADMIN_USERNAME=devzard_admin
ADMIN_PASSWORD=YourStrongAdminPasswordHere
```

Build and launch with PM2:
```bash
npm install
npm run build
pm2 start npm --name "devzard" -- start
pm2 save
pm2 startup
```

### Alternative: Run with Docker Compose
```bash
cp .env.example .env
# Edit .env with your production values
docker compose up -d --build
```
Your database and uploaded images persist inside `./data/` on the host machine.

---

## 3. How to Connect Your Domain (`devzard.online`) & Wildcard Subdomains

To give every merchant their own automatic free address like `mystore.devzard.online`, you need **two DNS records** pointing to your VPS IP address.

### Step A — Add DNS Records (Namecheap / GoDaddy / Cloudflare / Hostinger)
Log in to your domain registrar (or Cloudflare DNS dashboard) for **`devzard.online`** and add:

| Type | Host / Name | Value / Target | TTL |
| :--- | :--- | :--- | :--- |
| **`A`** | `@` | `YOUR_VPS_PUBLIC_IP` | Auto / 300 |
| **`A`** | `*` | `YOUR_VPS_PUBLIC_IP` | Auto / 300 |

- `@` routes `devzard.online` to your VPS.
- `*` (wildcard) routes **every** merchant subdomain (`bewelz-fashion.devzard.online`, `example.devzard.online`, etc.) to the **same VPS** — no manual DNS edits ever needed when a new user creates a store!

Wait 2–15 minutes for DNS propagation and verify:
```bash
ping devzard.online
ping anything.devzard.online
```
Both should resolve to `YOUR_VPS_PUBLIC_IP`.

### Step B — Issue Wildcard SSL Certificate (HTTPS for all subdomains)
A wildcard certificate (`*.devzard.online`) uses a DNS-01 challenge:

**Option 1 — Using Cloudflare (Easiest & Free):**
1. Add `devzard.online` to Cloudflare and update your registrar's nameservers to Cloudflare's.
2. Create an API Token in Cloudflare (`Zone → DNS → Edit` for `devzard.online`).
3. On your VPS:
```bash
sudo apt install -y python3-certbot-dns-cloudflare
sudo nano /root/.secrets/cloudflare.ini
# Add line: dns_cloudflare_api_token = YOUR_CLOUDFLARE_TOKEN
sudo chmod 600 /root/.secrets/cloudflare.ini

sudo certbot certonly \
  --dns-cloudflare \
  --dns-cloudflare-credentials /root/.secrets/cloudflare.ini \
  -d devzard.online \
  -d '*.devzard.online'
```

**Option 2 — Manual DNS TXT Challenge (Any Registrar):**
```bash
sudo certbot certonly --manual --preferred-challenges dns \
  -d devzard.online -d '*.devzard.online'
```
Add the `_acme-challenge` TXT record(s) Certbot shows into your DNS panel, wait 60 seconds, and press Enter.

### Step C — Enable Nginx Reverse Proxy
```bash
sudo cp /var/www/devzard/deploy/nginx.conf /etc/nginx/sites-available/devzard.online
sudo ln -s /etc/nginx/sites-available/devzard.online /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

(If you prefer **Caddy**, see `deploy/Caddyfile`.)

### How Subdomain Routing Works Inside Devzard
Look at `middleware.ts`:
- Incoming request arrives with `Host: mystore.devzard.online`.
- Nginx forwards `proxy_set_header Host $host;`.
- Devzard middleware extracts `mystore` and silently rewrites the page to `/store/mystore`.
- The merchant's storefront loads instantly at `https://mystore.devzard.online`!

> **Giving someone else (or a developer/server) access to your domain safely:**
> Never share your registrar password! Instead:
> - On **Cloudflare**: go to **Manage Account → Members → Invite** and invite them with the *DNS Editor* role, OR add only the two `A` records (`@` and `*`) yourself pointing to the VPS IP.
> - On **Namecheap / GoDaddy**: use **Sharing & Transfer → Share Access / Delegate Access** for DNS only.

---

## 4. How to Connect Google for Google Sign-In & Sign-Up

Devzard already includes the complete OAuth 2.0 backend routes:
- `GET /api/auth/google` — redirects to Google consent screen
- `GET /api/auth/google/callback` — verifies state token, exchanges code, creates or logs in user, sets session cookie

Follow these steps to turn it on:

1. Open the **[Google Cloud Console](https://console.cloud.google.com/)**.
2. Create a new project (e.g., **Devzard**).
3. Go to **APIs & Services → OAuth consent screen**:
   - Select **External** → click **Create**.
   - App name: `Devzard`
   - Support email & Developer contact email: your email.
   - Save & continue (scopes: `openid`, `email`, `profile`).
   - While in *Testing* mode, add your test Gmail addresses under **Test users** (click **Publish App** when ready for everyone).
4. Go to **APIs & Services → Credentials → + Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Name: `Devzard Web`
   - **Authorized JavaScript origins:**
     - Local: `http://localhost:3000`
     - Production: `https://devzard.online`
   - **Authorized redirect URIs:**
     - Local: `http://localhost:3000/api/auth/google/callback`
     - Production: `https://devzard.online/api/auth/google/callback`
5. Click **Create** and copy the **Client ID** and **Client Secret**.
6. Add them to your `.env` (or `.env.local`):
   ```env
   GOOGLE_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-your-secret-here
   NEXT_PUBLIC_APP_URL=https://devzard.online
   ```
7. Restart Devzard (`pm2 restart devzard` or `docker compose restart`). The **"Setup Needed"** badge disappears automatically and Google Sign-In & Sign-Up go live!

---

## 5. Backups & Maintenance

Everything Devzard stores (users, sessions, stores, products, orders, bookmarks, likes, ads, and uploaded images) lives inside the **`./data/`** folder.

- **Backup:**
  ```bash
  tar -czf devzard-backup-$(date +%F).tar.gz ./data .env
  ```
- **Restore:**
  ```bash
  tar -xzf devzard-backup-YYYY-MM-DD.tar.gz
  pm2 restart devzard
  ```
- **Reset database to fresh demo seed:** Stop the server, delete `./data/devzard.json`, and restart.

---

## 6. Project Structure

```
├── app/
│   ├── page.tsx                 # Explore Dashboard (stores, filters, ads, bookmark/like)
│   ├── login/page.tsx           # Email/Password + Google Sign-In
│   ├── register/page.tsx        # Email + Password + Repeat Password + Google Sign-Up
│   ├── account/page.tsx         # Profile pic, username, email, password, Become Merchant, Saved
│   ├── templates/page.tsx       # Bewelz & starter templates gallery
│   ├── merchant/page.tsx        # PRIVATE Merchant Admin Dashboard & Live Split-Screen Editor
│   ├── admin/page.tsx           # PRIVATE Devzard Platform Admin (Websites, Ads, Users)
│   ├── store/[subdomain]/       # Public Storefront (also served at *.devzard.online)
│   └── api/                     # All REST API routes (auth, account, stores, products, orders, ads, admin, upload)
├── components/
│   ├── storefront/StorefrontRenderer.tsx   # Bewelz, Minimal Luxe & Tech Nova Grid renderers
│   ├── merchant/StoreSetupWizard.tsx       # First-time store creation & domain picker
│   └── ...                                 # Navbar, Footer, StoreCard, AdBanner, ImageUploadInput, etc.
├── lib/                         # db.ts, auth.ts, security.ts, seed.ts, templates.ts, constants.ts, types.ts
├── deploy/                      # nginx.conf & Caddyfile for wildcard HTTPS VPS hosting
├── middleware.ts                # Automatic *.devzard.online & *.localhost subdomain routing
├── Dockerfile
└── docker-compose.yml
```

## 7. Production Security Checklist

- [ ] Set a strong random `AUTH_SECRET` (`openssl rand -hex 32`)
- [ ] Change `ADMIN_PASSWORD` before first launch (and/or inside `/account`)
- [ ] Enable HTTPS (`COOKIE_SECURE=true`) behind Nginx or Cloudflare
- [ ] Keep `.env` and `./data/` out of Git (already listed in `.gitignore`)
- [ ] Schedule automated daily backups of `./data/`
- [ ] Optional future upgrade: swap `lib/db.ts` for PostgreSQL / Supabase if you scale beyond thousands of concurrent merchants.
