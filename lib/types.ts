export type UserRole = 'user' | 'admin';

export type AppTheme = 'white' | 'silver' | 'black' | 'oled';

export type TemplateId = string;

export type TemplateKind = 'builtin' | 'preset' | 'custom_html';

export interface TemplateRecord {
  id: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  features: string[];
  kind: TemplateKind;
  baseTemplate: 'dijla' | 'minimal' | 'noir' | 'atelier';
  defaultThemeMode: ThemeMode;
  defaultThemeColor: string;
  defaultAccentColor: string;
  defaultFontStyle: 'sans' | 'serif' | 'mono';
  previewGradient: string;
  previewImage?: string;
  htmlContent?: string;
  isFlagship?: boolean;
  isBuiltIn?: boolean;
  isHidden?: boolean;
  author?: string;
  version?: string;
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark';

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export type AdPlacement = 'explore' | 'storefront' | 'both';

export interface User {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  authProvider: 'local' | 'google';
  googleId?: string;
  avatarUrl: string;
  bio: string;
  role: UserRole;
  isMerchant: boolean;
  isSuspended?: boolean;
  preferredTheme?: AppTheme;
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
  id: string;
  username: string;
  email: string;
  authProvider: 'local' | 'google';
  avatarUrl: string;
  bio: string;
  role: UserRole;
  isMerchant: boolean;
  isSuspended?: boolean;
  preferredTheme?: AppTheme;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface Store {
  id: string;
  ownerId: string;
  storeName: string;
  subdomain: string;
  tagline: string;
  description: string;
  template: TemplateId;
  themeMode: ThemeMode;
  themeColor: string;
  accentColor: string;
  fontStyle: 'sans' | 'serif' | 'mono';
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroImage: string;
  logoUrl: string;
  announcement: string;
  showAnnouncement: boolean;
  contactEmail: string;
  contactPhone: string;
  currency: string;
  category: string;
  isLive: boolean;
  isSuspended: boolean;
  isFeatured: boolean;
  isVerified: boolean;
  showAds: boolean;
  views: number;
  likesCount: number;
  bookmarksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StoreWithMeta extends Store {
  ownerUsername: string;
  ownerAvatarUrl: string;
  productsCount: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  price: number;
  oldPrice: number;
  imageUrl: string;
  description: string;
  category: string;
  stock: number;
  badge: string;
  isFeatured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  storeId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  notes: string;
  items: OrderItem[];
  totalAmount: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Ad {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  ctaText: string;
  badgeText: string;
  placement: AdPlacement;
  targetStoreId: string | null; // null = all stores
  isActive: boolean;
  impressions: number;
  clicks: number;
  createdAt: string;
  updatedAt: string;
}

export interface Relation {
  userId: string;
  storeId: string;
  createdAt: string;
}

export interface PlatformSettings {
  // General & Domain
  siteName: string;
  rootDomain: string;
  publicAppUrl: string;
  defaultCurrency: string;
  supportEmail: string;
  // Platform Controls
  registrationEnabled: boolean;
  allowMerchants: boolean;
  defaultAdsOnNewStores: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  // Global Announcement Banner
  globalBannerEnabled: boolean;
  globalBannerText: string;
  // Google OAuth 2.0
  googleOAuthEnabled: boolean;
  googleClientId: string;
  googleClientSecret: string;
  // Optional SMTP Email Setup
  smtpEnabled: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPassword: string;
  smtpFromEmail: string;
  smtpFromName: string;
  updatedAt?: string;
}

export interface DatabaseSchema {
  version: number;
  users: User[];
  sessions: Session[];
  stores: Store[];
  products: Product[];
  orders: Order[];
  bookmarks: Relation[];
  likes: Relation[];
  ads: Ad[];
  templates: TemplateRecord[];
  settings?: PlatformSettings;
}
