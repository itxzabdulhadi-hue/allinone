export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'devzard.online';

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const SESSION_COOKIE_NAME = 'devzard_session';

export const RESERVED_SUBDOMAINS = new Set([
  'www',
  'api',
  'app',
  'admin',
  'mail',
  'smtp',
  'ftp',
  'devzard',
  'dashboard',
  'merchant',
  'account',
  'login',
  'register',
  'signup',
  'signin',
  'auth',
  'store',
  'stores',
  'shop',
  'templates',
  'explore',
  'docs',
  'help',
  'support',
  'status',
  'billing',
  'pricing',
  'blog',
  'static',
  'assets',
  'cdn',
  'ns1',
  'ns2',
  'root',
  'localhost',
]);

export const STORE_CATEGORIES = [
  'All',
  'Fashion',
  'Electronics',
  'Food & Drink',
  'Fitness',
  'Home & Living',
  'Beauty',
  'Books',
  'Digital Goods',
  'Handmade',
  'General',
];

export const CURRENCIES = [
  { code: 'Rs.', label: 'PKR (Rs.)' },
  { code: '$', label: 'USD ($)' },
  { code: '€', label: 'EUR (€)' },
  { code: '£', label: 'GBP (£)' },
  { code: '₹', label: 'INR (₹)' },
  { code: 'AED ', label: 'AED' },
];

export function formatStoreUrl(subdomain: string): string {
  return `${subdomain}.${ROOT_DOMAIN}`;
}

export function formatPrice(amount: number, currency = 'Rs.'): string {
  const num = Number(amount) || 0;
  return `${currency}${currency.endsWith(' ') || currency.length > 2 ? ' ' : ''}${num.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })}`.replace(/\s+/g, ' ');
}

export function getGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
