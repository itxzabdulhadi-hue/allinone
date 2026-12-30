'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, Loader2, AlertCircle } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { DevzardLogo } from '@/components/DevzardLogo';
import { useAuth } from '@/components/AuthProvider';
import { useToast } from '@/components/ToastProvider';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth, user } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const errParam = searchParams.get('error');
    if (errParam === 'google_not_configured') {
      setError('Google Sign-In is not configured yet. A Devzard admin can enable it in Admin Panel → Platform Setup.');
    } else if (errParam) {
      setError('Google Sign-In could not be completed. Please try again or log in with email.');
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) router.replace('/account');
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      await refreshAuth();
      toast(`Welcome back, ${data.user.username}!`, 'success');
      if (data.user.role === 'admin') {
        router.push('/admin');
      } else if (data.user.isMerchant) {
        router.push('/merchant');
      } else {
        router.push('/account');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-8 sm:py-10">
      <div className="card-surface p-6 sm:p-7">
        <div className="mb-5 text-center">
          <div className="mb-2.5 flex justify-center">
            <DevzardLogo variant="full" size="md" />
          </div>
          <h1 className="text-2xl font-extrabold text-dz-text">Welcome back</h1>
          <p className="mt-1 text-sm text-dz-muted">Log in to your Devzard account</p>
        </div>

        <GoogleAuthButton label="Sign in with Google" />

        <div className="my-5 flex items-center gap-3 text-xs font-medium text-dz-dim">
          <div className="h-px flex-1 bg-dz-border" />
          OR EMAIL
          <div className="h-px flex-1 bg-dz-border" />
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-dz-muted">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dz-dim" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-dz-muted">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dz-dim" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Log In
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-dz-muted">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-bold text-sky-500 hover:underline">
            Create one free
          </Link>
        </p>

        <div className="mt-6 rounded-xl border border-dz-border bg-dz-elevated p-3 text-[11px] text-dz-muted">
          <p className="font-bold text-dz-text">Demo Accounts (local starter seed):</p>
          <p className="mt-1 font-mono">Merchant: demo@devzard.online / Demo@12345</p>
          <p className="font-mono">Admin: admin@devzard.online / Admin@12345</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-dz-bg text-dz-text">
      <Navbar />
      <Suspense fallback={<div className="py-20 text-center text-sm text-dz-muted">Loading...</div>}>
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
