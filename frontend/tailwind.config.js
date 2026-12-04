/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        erp: {
          primary: '#174A7E',
          'primary-dark': '#12385D',
          secondary: '#0F766E',
          'main-bg': '#F1F4F8',
          'content-bg': '#FFFFFF',
          'sidebar-bg': '#FFFFFF',
          'header-bg': '#FFFFFF',
          'primary-text': '#1E293B',
          'secondary-text': '#64748B',
          border: '#DCE3EA',
          success: '#16834A',
          warning: '#D97706',
          danger: '#DC2626',
          info: '#2563EB',
          muted: '#94A3B8',
          hover: '#F8FAFC',
          active: '#EDF2F7',
        },
        primary: {
          DEFAULT: '#174A7E',
          dark: '#12385D',
          light: '#235D9B',
          50: '#F0F6FC',
          100: '#E1EDF8',
          200: '#C3DCF2',
          300: '#95C1E7',
          400: '#61A0D9',
          500: '#174A7E',
          600: '#133E6A',
          700: '#12385D',
          800: '#0E2945',
          900: '#0B1F35',
        },
        secondary: {
          DEFAULT: '#0F766E',
          light: '#14B8A6',
          dark: '#0D5D57',
          50: '#F0FDFA',
          100: '#CCFBF1',
          500: '#0F766E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        erp: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'erp-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'erp-md': '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -1px rgba(0, 0, 0, 0.04)',
        'erp-lg': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -2px rgba(0, 0, 0, 0.04)',
      },
      fontSize: {
        '2xs': '0.6875rem', // 11px
      },
    },
  },
  plugins: [],
}
