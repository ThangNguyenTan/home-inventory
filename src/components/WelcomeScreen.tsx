"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredActiveToken } from "@/lib/client/useHousehold";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { HouseholdIcon } from "./icons/HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

function extractToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  try {
    if (trimmed.includes("/h/")) {
      const part = trimmed.split("/h/")[1] ?? "";
      return part.split(/[?#/\s]/)[0] ?? "";
    }
  } catch {
    // Fall through to plain token.
  }
  return trimmed;
}

export function WelcomeScreen() {
  const router = useRouter();
  const { t } = useLocale();
  const [checkingSaved, setCheckingSaved] = useState(true);
  const [creating, setCreating] = useState<"starter" | "blank" | null>(null);
  const [showJoin, setShowJoin] = useState(false);
  const [joinInput, setJoinInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = getStoredActiveToken();
    if (savedToken) {
      router.replace(`/h/${encodeURIComponent(savedToken)}`);
      return;
    }
    setCheckingSaved(false);
  }, [router]);

  async function handleCreate(starterPack: boolean) {
    setError(null);
    setCreating(starterPack ? "starter" : "blank");
    try {
      const res = await fetch("/api/households", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ starterPack, name: "Our Home" }),
      });
      if (!res.ok) {
        throw new Error(t.createError);
      }
      const created = (await res.json()) as { token: string };
      localStorage.setItem("homeshelf:activeToken", created.token);
      localStorage.setItem(`homeshelf:cache:${created.token}`, JSON.stringify(created));
      router.push(`/h/${encodeURIComponent(created.token)}`);
    } catch {
      setError(t.createError);
      setCreating(null);
    }
  }

  function handleJoinSubmit(event: React.FormEvent) {
    event.preventDefault();
    const token = extractToken(joinInput);
    if (!token || token.length < 8) {
      setError(t.joinErrorInvalid);
      return;
    }
    setError(null);
    router.push(`/h/${encodeURIComponent(token)}`);
  }

  if (checkingSaved) {
    return (
      <main className="min-h-dvh max-w-lg mx-auto px-5 flex flex-col justify-center items-center">
        <div className="w-12 h-12 rounded-2xl bg-accent-soft border border-border flex items-center justify-center">
          <HouseholdIcon icon="toothpaste" className="w-7 h-7" />
        </div>
        <p className="mt-4 text-sm text-ink-muted">{t.openingSaved}</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh max-w-lg mx-auto px-5 py-8 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-card border border-border">
            <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-ink-muted">
              {t.sharedBadge}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>

        <h1 className="mt-6 font-display text-4xl leading-tight font-semibold text-ink tracking-tight">
          {t.appName}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-ink-muted max-w-sm">
          {t.welcomeSubtitle}
        </p>

        <div className="mt-8 grid grid-cols-3 gap-3" aria-hidden="true">
          <div className="rounded-2xl bg-card border border-border p-3.5 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="toothpaste" className="w-10 h-10" />
            </div>
            <span className="text-xs font-semibold text-ink text-center leading-tight">
              {t.previewToothpaste}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-low-bg text-low-ink border border-low-border whitespace-nowrap">
              {t.statusLow}
            </span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3.5 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="tissues" className="w-10 h-10" />
            </div>
            <span className="text-xs font-semibold text-ink text-center leading-tight">
              {t.previewTissues}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-plenty-bg text-plenty-ink border border-plenty-border whitespace-nowrap">
              {t.statusPlenty}
            </span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3.5 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="toothbrush" className="w-10 h-10" />
            </div>
            <span className="text-xs font-semibold text-ink text-center leading-tight">
              {t.previewBrushes}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-out-bg text-out-ink border border-out-border whitespace-nowrap">
              {t.statusOut}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-10 space-y-3">
        {error && (
          <div
            role="alert"
            className="rounded-2xl bg-out-bg border border-out-border px-4 py-3 text-sm font-medium text-out-ink"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleCreate(true)}
          disabled={creating !== null}
          className="w-full min-h-14 rounded-2xl bg-accent hover:bg-accent-hover active:scale-[0.99] transition text-white font-semibold text-base px-5 shadow-sm disabled:opacity-60"
        >
          {creating === "starter" ? t.startingStarter : t.startStarter}
        </button>

        <button
          type="button"
          onClick={() => void handleCreate(false)}
          disabled={creating !== null}
          className="w-full min-h-12 rounded-2xl bg-card hover:bg-accent-soft border border-border text-ink font-semibold text-sm px-5 transition disabled:opacity-60"
        >
          {creating === "blank" ? t.startingBlank : t.startBlank}
        </button>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowJoin((prev) => !prev)}
            aria-expanded={showJoin}
            className="w-full min-h-11 text-sm font-semibold text-ink-muted hover:text-ink underline underline-offset-4"
          >
            {showJoin ? t.hideJoin : t.showJoin}
          </button>

          {showJoin && (
            <form onSubmit={handleJoinSubmit} className="mt-3 flex gap-2">
              <label htmlFor="join-link" className="sr-only">
                {t.joinLabel}
              </label>
              <input
                id="join-link"
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder={t.joinPlaceholder}
                className="flex-1 min-h-12 rounded-2xl bg-card border border-border px-4 text-sm text-ink placeholder:text-ink-muted/70"
              />
              <button
                type="submit"
                className="min-h-12 px-5 rounded-2xl bg-ink text-ink-inverse font-semibold text-sm hover:opacity-90"
              >
                {t.joinOpen}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
