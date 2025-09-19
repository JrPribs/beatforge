/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        'mpc': {
          'dark': '#0a0a0a',
          'darker': '#161616',
          'medium': '#2d2d2d',
          'light': '#404040',
          'lighter': '#5a5a5a',
          'accent': '#ff6b35',
          'accent-dark': '#e55520',
          'accent-light': '#ff8a60',
          'blue': '#4fc3f7',
          'green': '#66bb6a',
          'red': '#f44336',
          'yellow': '#ffca28',
        }
      },
      fontFamily: {
        'mono': ['Roboto Mono', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'mpc-soft': '0 2px 8px rgba(0, 0, 0, 0.15)',
        'mpc-medium': '0 4px 16px rgba(0, 0, 0, 0.25)',
        'mpc-strong': '0 8px 32px rgba(0, 0, 0, 0.4)',
        'mpc-glow': '0 0 20px rgba(255, 107, 53, 0.3)',
      },
      animation: {
        'pad-press': 'padPress 0.1s ease-out',
        'pad-release': 'padRelease 0.1s ease-out',
      },
      backgroundImage: {
        'mpc-pattern': 'radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.05) 1px, transparent 0)',
      },
      backgroundSize: {
        'pattern': '20px 20px',
      }
    },
  },
  plugins: [],
  darkMode: 'class',
}