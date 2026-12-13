/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        background: "var(--background)",
        surface: "var(--surface)",
        sidebar: "var(--sidebar)",
        foreground: {
          DEFAULT: "var(--foreground)",
          secondary: "var(--foreground-secondary)",
        },
        muted: {
          DEFAULT: "var(--surface)",
          foreground: "var(--muted-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          hover: "var(--primary-hover)",
          foreground: "var(--primary-foreground)",
          light: "var(--primary-light)",
          light2: "var(--primary-light-2)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--foreground)",
          hover: "var(--card-hover)",
        },
        elevated: "var(--elevated)",
        skeleton: "var(--skeleton)",
        accent: {
          purple: "var(--purple)",
          cyan: "var(--cyan)",
          blue: "var(--blue)",
          teal: "var(--teal)",
          indigo: "var(--indigo)",
          pink: "var(--pink)",
          violet: "var(--accent-violet)",
          emerald: "var(--accent-emerald)",
        },
        tint: {
          purple: "var(--tint-purple)",
          cyan: "var(--tint-cyan)",
          emerald: "var(--tint-emerald)",
          orange: "var(--tint-orange)",
          blue: "var(--tint-blue)",
          pink: "var(--tint-pink)",
          mint: "var(--tint-mint)",
        },
        success: {
          DEFAULT: "var(--success)",
          foreground: "var(--success-foreground)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          foreground: "var(--warning-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'soft': '0 2px 10px -1px rgba(0, 0, 0, 0.05)',
        'card': '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.02)',
      }
    },
  },
  plugins: [],
}
