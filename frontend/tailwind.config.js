/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: {
          light: '#F6ECF3',
          dark: '#120B17',
        },
        surface: {
          light: '#FCF7FA',
          dark: '#1C1224',
        },
        borderc: {
          light: '#E6D0DF',
          dark: '#362244',
        },
        pine: {
          50: '#F7E9F3',
          100: '#ECD1E4',
          600: '#6D3778',
          700: '#451F4F',
          800: '#311439',
        },
        orchid: {
          50: '#FDF4F9',
          100: '#F7E3F0',
          200: '#EDC4DF',
          300: '#DFA2CB',
          400: '#CD7FB4',
          600: '#9B467F',
        },
        copper: {
          50: '#FBEFF5',
          600: '#A64477',
          700: '#84315D',
        },
      },
    },
  },
  plugins: [],
};
