/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        float: '0 8px 30px -12px rgba(15, 23, 42, 0.16), 0 2px 8px -2px rgba(15, 23, 42, 0.08)',
        'float-dark': '0 12px 36px -12px rgba(0, 0, 0, 0.65), 0 2px 8px -2px rgba(0, 0, 0, 0.45)',
        node: '0 4px 16px -4px rgba(15, 23, 42, 0.09), 0 1px 3px rgba(15, 23, 42, 0.05)',
        'node-hover': '0 12px 28px -8px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)',
        'node-dark': '0 6px 20px -6px rgba(0, 0, 0, 0.55), 0 1px 3px rgba(0, 0, 0, 0.35)',
        'node-dark-hover': '0 14px 34px -8px rgba(0, 0, 0, 0.72), 0 2px 8px rgba(0, 0, 0, 0.45)',
      },
      keyframes: {
        'node-in': {
          '0%': { opacity: '0', transform: 'scale(0.88) translateY(6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'ring-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 2px rgba(99, 102, 241, 0.65), 0 0 0 6px rgba(99, 102, 241, 0.12)' },
          '50%': { boxShadow: '0 0 0 2px rgba(99, 102, 241, 0.85), 0 0 0 9px rgba(99, 102, 241, 0.06)' },
        },
        'fade-slide-up': {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'node-in': 'node-in 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'ring-pulse': 'ring-pulse 2.2s ease-in-out infinite',
        'fade-slide-up': 'fade-slide-up 180ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
};
