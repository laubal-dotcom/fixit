/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dbe4f0',
          200: '#b7c9e0',
          300: '#8aa5cc',
          400: '#5c7fb4',
          500: '#3d639c',
          600: '#2d4d7c',
          700: '#223c63',
          800: '#16294a',
          900: '#0d1b33',
          950: '#081226',
        },
      },
    },
  },
  plugins: [],
}
