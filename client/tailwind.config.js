/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        teal: { DEFAULT: '#08796D', dark: '#065E57', light: '#DCF6EF' },
        sky: { DEFAULT: '#90C2E7', light: '#E8F2FA' },
        mist: { 50: '#F5F8FA', 100: '#EEF1F5', DEFAULT: '#DEE6EB', 300: '#C7D3DB' },
        // Darker shades derived from the palette, for text (the palette has no dark colour)
        ink: { DEFAULT: '#122B39', soft: '#2B4954' },
        steel: { DEFAULT: '#5A6B79', dark: '#3E4F5C' },
        // Status colours (scanner needs clear green / amber / red)
        ok: { DEFAULT: '#2F7D4F', light: '#DCEFE3' },
        warn: { DEFAULT: '#E0A21F', light: '#F8EBC9' },
        bad: { DEFAULT: '#B03A2E', light: '#F5DCD8' },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['DM Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
