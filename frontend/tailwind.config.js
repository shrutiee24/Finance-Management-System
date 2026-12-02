/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fintech: {
          navy: {
            900: '#070D1E',
            800: '#0B1528',
            700: '#111F38',
            600: '#1B2E52',
            500: '#2A4374'
          },
          emerald: {
            light: '#6EE7B7',
            DEFAULT: '#10B981',
            dark: '#059669',
          },
          accent: {
            cyan: '#06B6D4',
            purple: '#8B5CF6',
            amber: '#F59E0B',
            rose: '#F43F5E'
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.25)',
        'glow-blue': '0 0 25px -5px rgba(59, 130, 246, 0.25)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      }
    },
  },
  plugins: [],
}
