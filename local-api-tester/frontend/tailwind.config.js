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
        // 60-30-10 Semantic Design System
        dominant: {
          light: '#f8fafc',       // bg-slate-50
          dark: '#020617',        // bg-slate-950
        },
        secondary: {
          panelLight: '#ffffff',
          panelDark: 'rgba(15, 23, 42, 0.6)', // dark panel bg (slate-900 with glass)
          borderLight: '#e2e8f0', // slate-200
          borderDark: '#1e293b',  // slate-800
          textLight: '#1e293b',   // slate-800
          textDark: '#f1f5f9',    // slate-100
          mutedLight: '#64748b',  // slate-500
          mutedDark: '#94a3b8',   // slate-400
        },
        accent: {
          DEFAULT: '#e11d48',     // rose-600
          hover: '#be123c',       // rose-700
          light: '#fecdd3',       // rose-200
          shadow: 'rgba(225, 29, 72, 0.15)',
        },
        brand: {
          50: '#fff1f2',
          100: '#ffe4e6',
          200: '#fecdd3',
          300: '#fda4af',
          400: '#fb7185',
          550: '#e11d48',
          600: '#be123c',
          700: '#9f1239',
          800: '#881337',
          900: '#4c0519',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
