/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071324',
          900: '#0B1E36',
          800: '#132B4C',
          700: '#1D3C66',
          600: '#2E5382',
        },
        azure: {
          700: '#076382',
          600: '#0A7EA4',
          500: '#0D92BD',
          100: '#E0F2F7',
          50: '#F1F9FC',
        },
        accent: {
          700: '#9A3412',
          600: '#B84118',
          500: '#C94A1E',
          100: '#FBEEE8',
          50: '#FDF6F3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(11, 30, 54, 0.05), 0 4px 12px rgba(11, 30, 54, 0.04)',
        card: '0 1px 3px rgba(11, 30, 54, 0.06), 0 10px 28px rgba(11, 30, 54, 0.05)',
        elevated: '0 12px 40px rgba(11, 30, 54, 0.12)',
      },
    },
  },
  plugins: [],
};
