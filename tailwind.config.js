/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // MPC-inspired color palette
        'mpc-dark': '#1a1a1a',
        'mpc-medium': '#2d2d2d',
        'mpc-light': '#404040',
        'mpc-accent': '#ff6b35',
        'mpc-blue': '#4fc3f7',
        'mpc-green': '#66bb6a',
        'pad-active': '#ff6b35',
        'pad-recording': '#f44336',
        'pad-idle': '#424242',
      },
      animation: {
        'pad-press': 'padPress 120ms ease-out',
        'pad-release': 'padRelease 120ms ease-out',
      },
      keyframes: {
        padPress: {
          '0%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255, 107, 53, 0.4)' },
          '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 8px rgba(255, 107, 53, 0)' },
        },
        padRelease: {
          '0%': { transform: 'scale(0.95)' },
          '100%': { transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
  ],
}