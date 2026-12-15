/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        areia: {
          linho: '#F6F3ED',
          suave: '#EDE7DC',
          borda: '#DDD5C7',
        },
        grafite: {
          noturno: '#1F2421',
          suave: '#4B524D',
        },
        esmeralda: {
          DEFAULT: '#1E7A56',
          hover: '#166143',
          claro: '#E6F2EC',
        },
        madeira: {
          DEFAULT: '#9C7A54',
          claro: '#F3ECE3',
        },
        oliva: {
          DEFAULT: '#5E6B52',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
