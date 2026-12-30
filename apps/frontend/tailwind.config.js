export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f8f6',
          100: '#e0f1ed',
          200: '#c1e3dc',
          300: '#91cec2',
          400: '#4eaa9d',
          500: '#0d766e',
          600: '#0b6b64',
          700: '#075e58',
          800: '#064c48',
          900: '#043c39',
        },
        accent: {
          50:  '#fdf1f4',
          100: '#fce7ed',
          200: '#f7cbd7',
          300: '#ed9eb4',
          400: '#df668c',
          500: '#cf1751',
          600: '#b81348',
          700: '#99133e',
          800: '#80143a',
          900: '#6d1535',
        },
        slate: { 500: '#5b6a80' },
        ink: '#17343c',
        sand: '#f4f7f6',
      },
      fontFamily: {
        display: ['Inter', 'system-ui', 'sans-serif'],
        body:    ['Inter', 'system-ui', 'sans-serif'],
        sans:    ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft:  '0 20px 48px rgba(23, 52, 60, 0.09)',
        card:  '0 2px 8px rgba(23, 52, 60, 0.06)',
        'card-hover': '0 12px 28px rgba(23, 52, 60, 0.11)',
        brand: '0 8px 22px rgba(13, 118, 110, 0.20)',
      },
      borderRadius: {
        '2xl': '0.875rem',
        '3xl': '1rem',
        '4xl': '1.25rem',
        '5xl': '1.5rem',
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
      },
      keyframes: {
        'slide-down': {
          '0%':   { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-up': {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'slide-down': 'slide-down 0.2s ease forwards',
        'fade-up':    'fade-up 0.3s ease forwards',
      },
    },
  },
  plugins: [],
};
