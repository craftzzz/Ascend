/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ascend: {
          bg: '#0f0f0f',
          surface: '#1a1a1a',
          border: '#2a2a2a',
          purple: '#7F77DD',
          'purple-dim': '#534AB7',
          teal: '#1D9E75',
          amber: '#EF9F27',
          muted: '#888780',
          text: '#e8e8e8',
          'text-dim': '#888780',
        }
      }
    },
  },
  plugins: [],
}