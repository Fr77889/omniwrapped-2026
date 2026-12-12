"use client";

import { useEffect, useState } from "react";

export type AppTheme = "dark" | "winter";

const THEME_STORAGE_KEY = "omniwrapped_theme_v2";

export function useAppTheme() {
  const [theme, setThemeState] = useState<AppTheme>("dark");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "winter") {
        setThemeState(saved);
        document.documentElement.dataset.theme = saved;
      } else {
        document.documentElement.dataset.theme = "dark";
      }
    } catch {
      document.documentElement.dataset.theme = "dark";
    }
  }, []);

  const setTheme = (next: AppTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = next;
    }
  };

  return {
    theme,
    isWinter: theme === "winter",
    setTheme,
  };
}
