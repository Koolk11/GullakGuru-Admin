/** @type {import('tailwindcss').Config} */
export default {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f1fbf4',
          100: '#dcf6e3',
          200: '#bceccc',
          300: '#8fddb0',
          400: '#5cc78d',
          500: '#33b372',
          600: '#27935d',
          700: '#22754d',
          800: '#1f5d3f',
          900: '#1a4d35'
        },
        surface: {
          page: '#f7faf8',
          muted: '#f3f6f4',
          card: '#ffffff'
        },
        ink: {
          900: '#0f172a',
          700: '#334155',
          500: '#64748b'
        }
      },
      boxShadow: {
        soft: '0 8px 24px rgba(16, 42, 26, 0.08)',
        card: '0 2px 10px rgba(16, 42, 26, 0.06)'
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Manrope"', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        xl: '0.75rem',
        '2xl': '0.95rem'
      },
      spacing: {
        18: '4.5rem'
      }
    }
  },
  plugins: []
};
