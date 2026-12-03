/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // StreamLab brand colors
        brand: {
          primary: '#0D9488',
          'primary-dark': '#0F766E',
          'primary-light': '#14B8A6',
          surface: '#F0FDFA',
          'surface-dark': '#134E4A',
          border: '#99F6E4',
          'border-dark': '#115E59',
        },
        // Instagram colors
        ig: {
          primary: '#E1306C',
          secondary: '#F77737',
          gradient: ['#F58529', '#DD2A7B', '#8134AF', '#515BD4'],
          live: '#FF0000',
          verified: '#0095F6',
        },
        // Base colors
        base: {
          background: '#FAFAFA',
          surface: '#FFFFFF',
          text: '#000000',
          'text-secondary': '#8E8E8E',
          border: '#DBDBDB',
          divider: '#EFEFEF',
        },
        // Status colors
        success: '#166534',
        'success-light': '#86EFAC',
        danger: '#B91C1C',
        'danger-light': '#FCA5A5',
        warning: '#854D0E',
        'warning-light': '#FDE047',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '128': '32rem',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      fontSize: {
        'display': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'h1': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        'h2': ['1.5rem', { lineHeight: '1.3' }],
        'h3': ['1.25rem', { lineHeight: '1.4' }],
        'body': ['1rem', { lineHeight: '1.5' }],
        'small': ['0.875rem', { lineHeight: '1.5' }],
        'tiny': ['0.75rem', { lineHeight: '1.5' }],
      },
    },
  },
  plugins: [],
}