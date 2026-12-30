"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { MoonIcon, SunIcon } from "./icons/HouseholdIcons";

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLocale();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t.switchToLightAria : t.switchToDarkAria}
      aria-pressed={isDark}
      className="min-h-11 min-w-11 rounded-xl bg-card border border-border text-ink inline-flex items-center justify-center hover:bg-accent-soft transition shrink-0"
    >
      {isDark ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
    </button>
  );
}
