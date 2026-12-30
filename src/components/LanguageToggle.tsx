"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function LanguageToggle() {
  const { locale, toggleLocale, t } = useLocale();

  return (
    <button
      type="button"
      onClick={toggleLocale}
      aria-label={t.switchLanguageAria}
      className="min-h-11 px-2.5 rounded-xl bg-card border border-border text-xs inline-flex items-center gap-1 hover:bg-accent-soft transition shrink-0"
    >
      <span className={locale === "en" ? "font-bold text-ink" : "font-medium text-ink-muted"}>
        EN
      </span>
      <span className="text-border-strong" aria-hidden="true">
        /
      </span>
      <span className={locale === "vi" ? "font-bold text-ink" : "font-medium text-ink-muted"}>
        VI
      </span>
    </button>
  );
}
