/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'vscode': {
          'bg': '#1e1e1e',
          'sidebar': '#252526',
          'activity': '#333333',
          'tab': '#2d2d2d',
          'active': '#1e1e1e',
          'text': '#cccccc',
          'accent': '#0078d4',
          'border': '#3c3c3c'
        }
      }
    },
  },
  plugins: [],
}
