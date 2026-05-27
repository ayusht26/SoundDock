/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: '#0f1117',
        secondary: '#161b27',
        card: '#1e2535',
        hover: '#252d3d',
        accent: {
          DEFAULT: '#5865f2',
          hover: '#4752c4',
          secondary: '#eb459e',
        },
        success: '#57f287',
        warning: '#fee75c',
        danger: '#ed4245',
      },
      fontFamily: {
        mono: ['"DM Mono"', 'monospace'],
        sans: ['"Syne"', 'sans-serif'],
      },
      animation: {
        'wave-1': 'wave 1.2s ease-in-out infinite',
        'wave-2': 'wave 1.2s ease-in-out 0.1s infinite',
        'wave-3': 'wave 1.2s ease-in-out 0.2s infinite',
        'wave-4': 'wave 1.2s ease-in-out 0.3s infinite',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'shimmer': 'shimmer 1.5s infinite',
        'fade-in': 'fadeIn 0.3s ease',
        'slide-up': 'slideUp 0.3s ease',
      },
      keyframes: {
        wave: {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(88,101,242,0.35)',
        'glow-playing': '0 0 30px rgba(88,101,242,0.5), 0 0 60px rgba(88,101,242,0.2)',
        'glow-pink': '0 0 20px rgba(235,69,158,0.35)',
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
}
