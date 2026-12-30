'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Compass,
  LayoutGrid,
  Store,
  ShieldCheck,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  BookOpen,
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useToast } from './ToastProvider';
import { DevzardLogo } from './DevzardLogo';
import { ThemeSwitcher } from './ThemeSwitcher';

export function Navbar() {
  const { user, logout, myStoreId, platformConfig } = useAuth();
  const { toast } = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast('Signed out successfully', 'info');
    setMenuOpen(false);
    router.push('/');
  };

  const navLink = (href: string, label: string, Icon: React.ComponentType<{ className?: string }>) => {
    const active = pathname === href || (href !== '/' && pathname.startsWith(href));
    return (
      <Link
        href={href}
        onClick={() => setMenuOpen(false)}
        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
          active
            ? 'bg-dz-accent text-dz-accent-fg shadow-sm'
            : 'text-dz-muted hover:bg-dz-elevated hover:text-dz-text'
        }`}
      >
        <Icon className="h-4 w-4" />
        {label}
      </Link>
    );
  };

  return (
    <header className="dz-nav sticky top-0 z-50 backdrop-blur-lg">
      {platformConfig?.globalBannerEnabled && platformConfig.globalBannerText && (
        <div className="bg-sky-500 px-4 py-1.5 text-center text-xs font-bold text-black">
          {platformConfig.globalBannerText}
        </div>
      )}
      {platformConfig?.maintenanceMode && user?.role === 'admin' && (
        <div className="bg-amber-400 px-4 py-1 text-center text-[11px] font-bold text-black">
          Maintenance Mode is currently ON (visible only to Devzard Admins)
        </div>
      )}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand with real Devzard logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <DevzardLogo variant="mark" size="md" />
          <div className="flex items-center gap-1.5 leading-none">
            <span className="text-lg font-extrabold tracking-tight text-dz-text">DEVZARD</span>
            <span className="rounded-md border border-dz-border bg-dz-elevated px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-500">
              Beta
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLink('/', 'Explore', Compass)}
          {navLink('/templates', 'Templates', LayoutGrid)}
          {user && (user.isMerchant || user.role === 'admin' || myStoreId) &&
            navLink('/merchant', 'Merchant Admin', Store)}
          {user?.role === 'admin' && navLink('/template-maker', 'Template Maker', BookOpen)}
          {user?.role === 'admin' && navLink('/admin', 'Devzard Admin', ShieldCheck)}
        </nav>

        {/* Auth Actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <Link
                href="/account"
                className="flex items-center gap-2 rounded-xl border border-dz-border-strong bg-dz-surface px-2.5 py-1.5 text-sm font-medium text-dz-text transition hover:bg-dz-elevated"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username} className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-dz-accent text-xs font-bold text-dz-accent-fg">
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="max-w-[120px] truncate">{user.username}</span>
                {user.role === 'admin' ? (
                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-500">
                    ADMIN
                  </span>
                ) : user.isMerchant ? (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-500">
                    MERCHANT
                  </span>
                ) : null}
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-xl border border-dz-border-strong bg-dz-surface p-2 text-dz-muted transition hover:bg-dz-elevated hover:text-dz-text"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary py-2 text-sm">
                Log in
              </Link>
              <Link href="/register" className="btn-primary py-2 text-sm">
                Start Free Store
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="rounded-xl border border-dz-border-strong bg-dz-surface p-2 text-dz-text md:hidden"
          aria-label="Toggle Menu"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="animate-fade-in border-t border-dz-border bg-dz-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navLink('/', 'Explore Stores', Compass)}
            {navLink('/templates', 'Templates', LayoutGrid)}
            {user && navLink('/account', 'My Account', UserIcon)}
            {user && (user.isMerchant || user.role === 'admin' || myStoreId) &&
              navLink('/merchant', 'Merchant Admin', Store)}
            {user?.role === 'admin' && navLink('/template-maker', 'Template Maker', BookOpen)}
            {user?.role === 'admin' && navLink('/admin', 'Devzard Admin', ShieldCheck)}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-dz-border pt-3">
            <span className="text-xs font-semibold text-dz-muted">Theme</span>
            <ThemeSwitcher compact />
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-dz-border pt-3">
            {user ? (
              <button onClick={handleLogout} className="btn-secondary w-full justify-center">
                <LogOut className="h-4 w-4" /> Sign out ({user.username})
              </button>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="btn-secondary w-full">
                  Log in
                </Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="btn-primary w-full">
                  Create Free Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
