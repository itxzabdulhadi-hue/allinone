import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AuthProvider } from '@/components/AuthProvider';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'Devzard — Explore Stores & Launch Your Free Online Shop',
  description:
    'Discover shops hosted on Devzard, bookmark your favorites, and launch your own e-commerce store with a free .devzard.online domain and live storefront editor.',
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('devzard_theme') || 'white';
    if (['white','silver','black','oled'].indexOf(t) === -1) t = 'white';
    document.documentElement.setAttribute('data-theme', t);
    if (t === 'black' || t === 'oled') document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="dz-themed min-h-screen bg-dz-bg text-dz-text">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
