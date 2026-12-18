/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        space: "var(--color-space)",
        panel: "var(--color-panel)",
        "panel-border": "var(--color-panel-border)",
        ink: "var(--color-text)",
        muted: "var(--color-muted)",
        cyan: {
          DEFAULT: "var(--color-cyan)",
          accent: "#22E1FF",
        },
        violet: {
          DEFAULT: "var(--color-violet)",
          accent: "#8B5CFF",
        },
        overdue: "var(--color-overdue)",
        soon: "var(--color-soon)",
        done: "var(--color-done)",
        later: "var(--color-later)",
      },
      fontFamily: {
        display: ['"Sora"', "system-ui", "sans-serif"],
        body: ['"Manrope"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "14px",
      },
      boxShadow: {
        glowCyan: "0 0 24px rgba(34, 225, 255, 0.25)",
        glowViolet: "0 0 24px rgba(139, 92, 255, 0.25)",
      },
    },
  },
  plugins: [],
};
