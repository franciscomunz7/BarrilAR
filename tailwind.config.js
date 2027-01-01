/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        amberOil: {
          DEFAULT: 'var(--color-amber-oil, #D4A14E)',
          hover: 'var(--color-amber-oil-hover, #E2B466)',
        },
        darkBg: '#0B0D10',
        darkCard: '#13161C',
        darkBorder: '#232833',
        darkText: '#F4F5F7',
        darkMuted: '#9AA2B1',
        lightBg: 'var(--color-light-bg, #F4F6F9)',
        lightCard: 'var(--color-light-card, #FFFFFF)',
        lightBorder: 'var(--color-light-border, #CBD5E1)',
        lightText: 'var(--color-light-text, #0F172A)',
        lightMuted: 'var(--color-light-muted, #334155)',
        up: 'var(--color-up, #10B981)',
        down: 'var(--color-down, #EF4444)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
