
/** @type {import('tailwindcss').Config} */
export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      fontFamily: {
        body: ['Inconsolata', 'monospace'],
        mono: ['Inconsolata', 'monospace'],
        sans: ['Hanken Grotesk', 'Helvetica Neue', 'Arial', 'sans-serif'],
        heading: ['National Park', 'Hanken Grotesk', 'Helvetica Neue', 'Arial', 'sans-serif'],
        hero: ['National Park', 'Hanken Grotesk', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        control: 'var(--shape-control)',
        media: 'var(--shape-media)',
        surface: 'var(--shape-surface)',
        overlay: 'var(--shape-overlay)',
        nest: 'var(--shape-nest)',
      },
      colors: {
        'color-bg-canvas': 'var(--color-bg-canvas)',
        'color-bg-surface': 'var(--color-bg-surface)',
        'color-bg-paper': 'var(--color-bg-paper)',
        'color-bg-subtle': 'var(--color-bg-subtle)',
        'color-bg-card': 'var(--color-bg-card)',
        'color-bg-inverse': 'var(--color-bg-inverse)',
        'color-text-primary': 'var(--color-text-primary)',
        'color-text-secondary': 'var(--color-text-secondary)',
        'color-text-body': 'var(--color-text-body)',
        'color-text-caption': 'var(--color-text-caption)',
        'color-text-on-dark': 'var(--color-text-on-dark)',
        'color-text-on-dark-muted': 'var(--color-text-on-dark-muted)',
        'color-interactive': 'var(--color-interactive)',
        'color-border-default': 'var(--color-border-default)',
        'color-accent-hero': 'var(--color-accent-hero)',
        'color-accent-hero-hover': 'var(--color-accent-hero-hover)',
        'color-status-rejected-bg': 'var(--color-status-rejected-bg)',
        'color-status-rejected-border': 'var(--color-status-rejected-border)',
        'color-status-rejected-text': 'var(--color-status-rejected-text)',
        'color-status-final-bg': 'var(--color-status-final-bg)',
        'color-status-final-border': 'var(--color-status-final-border)',
        'color-status-final-text': 'var(--color-status-final-text)',
        /* Trail homepage palette — warm neutrals (paper + mist), cool accents */
        paper: '#f4efe6',
        /* Warm near-white, lighter than paper — elevated document surfaces */
        sheet: '#fefcf8',
        cobalt: '#2f48d8',
        /* ~8% cobalt into white — light wash in the same hue family */
        'cobalt-wash': '#eef0fc',
        /* Punchy sky blue — hover outline against resting cobalt */
        'cobalt-bright': '#5BA3FF',
        navy: '#0b3b8c',
        ink: '#131b3d',
        lime: '#d7f25a',
        /* Warm mist, a step below paper so edge tracks / focus rings still read */
        mist: '#e8e2d9',
        /* Warm recessed fill (table heads) — darker than paper, same hue family */
        sand: '#efe6d8',
        snow: '#f4efe6',
      },
    },
  },
  plugins: [],
}
