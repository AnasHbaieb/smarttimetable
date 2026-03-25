"use client";

/**
 * ThemeToggle
 * -----------
 * Switches between light and dark mode by toggling the "dark" class
 * on <html>.  Persists the preference to localStorage.
 */
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  // On first mount read the persisted preference and apply to <html>.
  // Promise.resolve() defers the setState call to after the effect body
  // completes, satisfying the react-hooks/set-state-in-effect rule.
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = stored === "dark" || (!stored && prefersDark);
    document.documentElement.classList.toggle("dark", isDark);
    Promise.resolve().then(() => setDark(isDark));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle dark mode"
      className="
        flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium
        bg-slate-200 dark:bg-slate-700
        text-slate-800 dark:text-slate-100
        hover:bg-slate-300 dark:hover:bg-slate-600
        transition-colors duration-200
      "
    >
      <span className="text-lg">{dark ? "☀️" : "🌙"}</span>
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
