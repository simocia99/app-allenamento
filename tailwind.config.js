/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // hover: solo con mouse/trackpad (niente stati "appiccicati" dopo un tocco su iPhone)
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'system-ui', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      colors: {
        // blu acciaio smorzato: stati selezionati e accenti (mai arancione)
        acciaio: { 100: '#e3eaf2', 200: '#c9d6e3', 300: '#a9bccf', 400: '#7d97b3', 500: '#5b7896', 600: '#4a6580', 700: '#3b5269', 800: '#2d3f52' },
        // superfici scure delle card "foto"
        notte: { 600: '#3b4a5c', 700: '#2c3949', 800: '#1f2a37', 900: '#161e28' },
      },
      boxShadow: {
        vetro: '0 1px 1px rgba(255,255,255,0.6) inset, 0 10px 30px -12px rgba(31,42,55,0.18)',
        galleggia: '0 18px 40px -16px rgba(31,42,55,0.45), 0 2px 6px rgba(31,42,55,0.08)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
}
