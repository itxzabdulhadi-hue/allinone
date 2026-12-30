import React from 'react';
import Link from 'next/link';
import { ROOT_DOMAIN } from '@/lib/constants';
import { DevzardLogo } from './DevzardLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-dz-border bg-dz-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <Link href="/" className="inline-block">
            <DevzardLogo variant="full" size="sm" />
          </Link>
          <p className="text-sm text-dz-muted">
            Free online store hosting, free <span className="font-mono text-xs text-dz-text">*.{ROOT_DOMAIN}</span>{' '}
            subdomains, and the live e-commerce store editor for modern merchants.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-dz-dim">Platform</h4>
          <ul className="space-y-2 text-sm text-dz-muted">
            <li>
              <Link href="/" className="hover:text-sky-500">
                Explore Stores
              </Link>
            </li>
            <li>
              <Link href="/templates" className="hover:text-sky-500">
                Templates Gallery
              </Link>
            </li>
            <li>
              <Link href="/merchant" className="hover:text-sky-500">
                Merchant Dashboard
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-dz-dim">Account</h4>
          <ul className="space-y-2 text-sm text-dz-muted">
            <li>
              <Link href="/register" className="hover:text-sky-500">
                Create Free Account
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-sky-500">
                Sign In
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-sky-500">
                Account &amp; Theme Settings
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-dz-dim">Hosting</h4>
          <p className="text-sm text-dz-muted">
            Built to run locally or on your own VPS with wildcard subdomain routing, 4 monochrome themes (White,
            Silver, Black, OLED), and optional Google OAuth.
          </p>
        </div>
      </div>
      <div className="border-t border-dz-border py-5 text-center text-xs text-dz-dim">
        © {new Date().getFullYear()} Devzard ({ROOT_DOMAIN}). All rights reserved.
      </div>
    </footer>
  );
}
