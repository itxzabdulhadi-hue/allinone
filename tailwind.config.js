/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Monochrome obsidian & silver brand scale paired with subtle electric cyan accent from the DZ logo
        brand: {
          50: '#f4f4f5',
          100: '#e4e4e7',
          200: '#d4d4d8',
          300: '#a1a1aa',
          400: '#71717a',
          500: '#52525b',
          600: '#18181b',
          700: '#09090b',
          800: '#09090b',
          900: '#000000',
        },
        cyanbolt: {
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
        },
        // Theme-aware semantic tokens
        dz: {
          bg: 'var(--dz-bg)',
          subtle: 'var(--dz-bg-subtle)',
          surface: 'var(--dz-surface)',
          elevated: 'var(--dz-surface-elevated)',
          border: 'var(--dz-border)',
          'border-strong': 'var(--dz-border-strong)',
          text: 'var(--dz-text)',
          muted: 'var(--dz-text-muted)',
          dim: 'var(--dz-text-subtle)',
          accent: 'var(--dz-accent)',
          'accent-fg': 'var(--dz-accent-fg)',
          'accent-hover': 'var(--dz-accent-hover)',
          cyan: 'var(--dz-cyan)',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
