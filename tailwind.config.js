/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        amberOil: {
          DEFAULT: '#D4A14E',
          hover: '#E2B466',
        },
        darkBg: '#0B0D10',
        darkCard: '#13161C',
        darkBorder: '#232833',
        darkText: '#F4F5F7',
        darkMuted: '#9AA2B1',
        lightBg: '#F4F6F9',
        lightCard: '#FFFFFF',
        lightBorder: '#CBD5E1',
        lightText: '#0F172A',
        lightMuted: '#334155',
        up: '#10B981',
        down: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
