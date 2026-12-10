/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#173B57',
          dark: '#10293D',
          50: '#EEF3F7',
          100: '#DCE6ED',
          200: '#B9CCDA',
        },
        ink: '#1B2733',
        muted: '#52606D',
        line: '#D5DBE1',
        surface: '#F5F6F8',
        success: { DEFAULT: '#1D6B3A', bg: '#E7F2EA' },
        warning: { DEFAULT: '#7A4E00', bg: '#FFF3D6' },
        danger: { DEFAULT: '#A32626', bg: '#FBE9E9' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
