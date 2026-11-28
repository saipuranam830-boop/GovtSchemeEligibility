/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gov: {
          navy: '#0b2545',
          dark: '#13315c',
          blue: '#134074',
          accent: '#0066cc',
          saffron: '#f97316',
          saffronDark: '#ea580c',
          green: '#059669',
          greenDark: '#047857',
          gold: '#d97706',
          bg: '#f8fafc',
          card: '#ffffff',
          border: '#e2e8f0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'Noto Sans Telugu', 'Noto Sans Devanagari', 'sans-serif'],
      },
      boxShadow: {
        gov: '0 2px 8px -2px rgba(11, 37, 69, 0.08), 0 4px 16px -4px rgba(11, 37, 69, 0.05)',
        govHover: '0 8px 24px -4px rgba(11, 37, 69, 0.12), 0 4px 12px -2px rgba(11, 37, 69, 0.08)',
      },
    },
  },
  plugins: [],
}
