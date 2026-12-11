/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#101828',
        cream: '#F5F2EA',
        gold: '#D9A86C',
        ink: '#172235',
        muted: '#667085',
        line: '#E8E5DE',
        canvas: '#FBFAF7',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        editorial: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 12px 40px rgba(16, 24, 40, 0.08)',
        card: '0 8px 26px rgba(16, 24, 40, 0.06)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
