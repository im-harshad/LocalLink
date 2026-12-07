/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: 'var(--ll-primary)',
          blue: 'var(--ll-secondary)',
          accent: 'var(--ll-accent)',
        },
        surface: {
          bg: 'var(--ll-bg)',
          card: 'var(--ll-card)',
          border: 'var(--ll-border)',
        },
        ink: {
          main: 'var(--ll-text)',
          muted: 'var(--ll-text-muted)',
        },
        status: {
          success: 'var(--ll-success)',
          warning: 'var(--ll-warning)',
          danger: 'var(--ll-danger)',
        },
      },
    },
  },
  plugins: [],
};
