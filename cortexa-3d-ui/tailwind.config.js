/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#060913',
        glass: 'rgba(255, 255, 255, 0.92)'
      },
      fontFamily: {
        display: [
          '"Futura"',
          '"Avenir Next Condensed"',
          '"Gill Sans"',
          '"Trebuchet MS"',
          'sans-serif'
        ],
        editorial: [
          '"Georgia"',
          '"Palatino Linotype"',
          '"Palatino"',
          '"Book Antiqua"',
          'serif'
        ],
        sans: ['"Avenir Next"', '"Optima"', '"Segoe UI"', 'Helvetica', 'sans-serif'],
        mono: ['"SF Mono"', '"Menlo"', '"Monaco"', 'ui-monospace', 'monospace']
      }
    }
  },
  plugins: []
};
