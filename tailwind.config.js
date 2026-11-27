/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { 50: '#EEF3EF', 100: '#D9E5DC', 600: '#2F5A40', 700: '#264A35', 800: '#1F3D2B', 900: '#142A1D' },
        sage: { 50: '#F3F6F2', 100: '#E4EBE2', 200: '#CBD8C8', 300: '#AFC2AB', 400: '#8FA98F', 500: '#6F8C70' },
        cream: { 50: '#FEFCF8', 100: '#FAF6EC', 200: '#F1EAD8', 300: '#E5DBC1' },
        danger: '#B42318',
        accent: { 100: '#FBE6D6', 400: '#EB9358', 500: '#E07B39', 700: '#A9521F' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,42,29,.05), 0 8px 24px -12px rgba(20,42,29,.18)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        pulseLine: { '0%': { strokeDashoffset: 600 }, '100%': { strokeDashoffset: 0 } },
      },
      animation: {
        'fade-up': 'fade-up .6s ease-out both',
        'pulse-line': 'pulseLine 3.2s ease-out forwards',
      },
    },
  },
  plugins: [],
};
