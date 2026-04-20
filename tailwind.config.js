/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Cormorant Garamond', 'serif'],
        body: ['DM Sans', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          950: '#050810',
          900: '#080D1A',
          800: '#0D1528',
          700: '#132040',
          600: '#1A2B56',
        },
        gold: {
          300: '#F0D080',
          400: '#E8C060',
          500: '#D4A853',
          600: '#B8902A',
          700: '#9A7520',
        },
        slate: {
          850: '#1A2035',
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
        'pulse-gold': 'pulseGold 2s infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(212,168,83,0.3)' },
          '50%': { boxShadow: '0 0 0 8px rgba(212,168,83,0)' },
        }
      }
    },
  },
  plugins: [],
}
