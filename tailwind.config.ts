import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        trr: {
          black:     'var(--color-black)',
          white:     'var(--color-white)',
          red:       'var(--color-red)',
          navy:      'var(--color-navy)',
          mid:       'var(--color-mid)',
          dim:       'var(--color-dim)',
          fade:      'var(--color-fade)',
          fader:     'var(--color-fader)',
          infantry:  'var(--color-infantry)',
          guards:    'var(--color-guards)',
          artillery: 'var(--color-artillery)',
          cavalry:   'var(--color-cavalry)',
          success:   'var(--color-success)',
          warning:   'var(--color-warning)',
          error:     'var(--color-error)',
        },
      },
      fontFamily: {
        bebas:  ['"Bebas Neue"', 'sans-serif'],
        mono:   ['"DM Mono"', 'monospace'],
        sans:   ['"DM Sans"', 'sans-serif'],
      },
      borderRadius: {
        lg: '0',
        md: '0',
        sm: '0',
        DEFAULT: '0',
      },
      keyframes: {
        tick: {
          '0%':   { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
        fadeR: {
          '0%':   { opacity: '0', transform: 'translateX(-6px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
      },
      animation: {
        tick:            'tick 25s linear infinite',
        shimmer:         'shimmer 2s infinite linear',
        fadeR:           'fadeR 0.3s ease forwards',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up':   'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [animate],
}

export default config
