/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: '#0B0F17',
        card: '#131A26',
        raised: '#1B2536',
        hairline: 'rgba(148,163,184,0.14)',
        ink: '#E6EDF7',
        muted: '#8A97AC',
        brand: {
          50: '#ECFEFF',
          300: '#67E8F9',
          400: '#22D3EE',
          500: '#2DD4BF',
          600: '#0E9E93',
        },
        status: {
          overdue: '#F43F5E',
          due_soon: '#F59E0B',
          upcoming: '#38BDF8',
          snoozed: '#64748B',
        },
        diy: {
          diy_ok: '#34D399',
          diy_stretch: '#FBBF24',
          workshop: '#A78BFA',
        },
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 420ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 260ms ease-out both',
        'pop-in': 'pop-in 200ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
