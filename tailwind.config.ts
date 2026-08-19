import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#071713', cream: '#f4f1e8', mint: '#b8f3d4', coral: '#ff765f' },
      boxShadow: { card: '0 18px 50px rgba(7, 23, 19, 0.08)' },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui'], display: ['Manrope', 'Inter', 'sans-serif'] }
    }
  },
  plugins: []
} satisfies Config
