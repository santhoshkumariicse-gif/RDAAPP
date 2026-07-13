/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 60-30-10 Semantic Colors
        dominant: {
          bg: '#080b10',          // 60% - base canvas background
          slab: '#0d1018',        // 60% - structural panel slab
          darker: '#06080d',      // 60% - darker backdrop
        },
        secondary: {
          panel: 'rgba(30, 0, 10, 0.55)', // 30% - card/panel backgrounds
          border: 'rgba(255, 60, 90, 0.18)', // 30% - borders
          text: '#f8eaed',        // 30% - primary body text
          muted: 'rgba(255, 200, 215, 0.65)', // 30% - muted text
          input: 'rgba(255, 255, 255, 0.13)', // 30% - inputs
        },
        accent: {
          DEFAULT: '#ff1a44',     // 10% - primary CTA/accent (crimson)
          hover: '#ff0530',       // 10% - hover states
          dark: '#a80028',        // 10% - darker accent state
          light: '#ffb3bf',       // 10% - light accent tint
          shadow: 'rgba(200, 0, 50, 0.4)', // Accent shadow (10%)
        },
        // Rustic Radiance palette
        primary: {
          50:  '#fdf2f4',
          100: '#f9d5dc',
          200: '#f0a9b5',
          300: '#e4768c',
          400: '#d44f6a',
          500: '#bf2f50',
          600: '#a01c3b',
          700: '#7E102C',  // #7E102C – crimson anchor
          800: '#5e0b20',
          900: '#3d0715',
        },
        beige: {
          50:  '#faf8f5',
          100: '#f5f0e9',
          200: '#E1D4C1',  // #E1D4C1 – warm linen
          300: '#cdbfa6',
          400: '#b8a78c',
          500: '#9e8c70',
        },
        dusty: {
          100: '#f5eaea',
          200: '#ead2d2',
          300: '#D7A9A8',  // #D7A9A8 – dusty rose
          400: '#c48584',
          500: '#ae6362',
        },
        espresso: {
          50:  '#f3f0ef',
          100: '#dcd6d5',
          200: '#b8aeac',
          300: '#948482',
          400: '#746260',
          500: '#58423F',  // #58423F – dark espresso
          600: '#47352d',
          700: '#35271f',
          800: '#231a13',
          900: '#110d09',
        },
        blush: {
          50:  '#faf7f6',
          100: '#f2ece9',
          200: '#E1D3CC',  // #E1D3CC – soft blush
          300: '#ccbab1',
          400: '#b59f96',
          500: '#9c837a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'rustic-hero': 'linear-gradient(135deg, #3d0715 0%, #7E102C 45%, #58423F 100%)',
        'rustic-card': 'linear-gradient(160deg, #fdf2f4 0%, #E1D3CC 100%)',
      },
      boxShadow: {
        'rustic': '0 4px 24px 0 rgba(94, 11, 32, 0.12)',
        'rustic-lg': '0 8px 40px 0 rgba(94, 11, 32, 0.18)',
      },
    },
  },
  plugins: [],
};
