/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        'sm': '640px',     // Móviles grandes
        'md': '768px',     // Tablets
        'lg': '1024px',    // Laptops/Desktops pequeños
        'xl': '1280px',    // Desktops
        '2xl': '1536px',   // Pantallas grandes
      },
    },
  },
  plugins: [],
}