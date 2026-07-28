/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0B0E13',
        panel: '#12151C',
        line: '#22262F',
        ink: '#E7E9EE',
        muted: '#8A8F98',
        accent: '#F2B84B',
        accentDim: '#5C4A26',
        good: '#5FB88F',
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        DEFAULT: '2px',
      },
    },
  },
  plugins: [],
};
