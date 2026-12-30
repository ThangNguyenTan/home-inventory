"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { HouseholdIcon } from "./icons/HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";

interface AuthScreenProps {
  initialInviteCode?: string;
  onSuccess: (activeHouseholdId?: string | null) => Promise<void>;
}

export function AuthScreen({ initialInviteCode = "", onSuccess }: AuthScreenProps) {
  const { locale, t } = useLocale();
  const isVi = locale === "vi";

  const [mode, setMode] = useState<"login" | "register">(
    initialInviteCode ? "register" : "login",
  );
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(initialInviteCode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              email,
              password,
              displayName,
              inviteCode: inviteCode.trim() || undefined,
              starterPack: true,
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as {
        activeHouseholdId?: string | null;
        error?: string;
      };
      if (!res.ok) {
        setError(
          body.error ||
            (isVi ? "Không thể tiếp tục. Bạn thử lại nhé." : "Could not continue. Please try again."),
        );
        return;
      }
      await onSuccess(body.activeHouseholdId ?? null);
    } catch {
      setError(
        isVi
          ? "Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại."
          : "Could not reach the server. Check your connection.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh max-w-lg mx-auto px-5 py-8 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-card border border-border">
            <span className="w-2.5 h-2.5 rounded-full bg-plenty-dot shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold text-ink-muted">
              {isVi ? "Đồng bộ web và điện thoại" : "Synced across web and mobile"}
            </span>
          </div>
          <LanguageToggle />
        </div>

        <h1 className="mt-6 font-display text-4xl leading-tight font-semibold text-ink tracking-tight">
          {t.appName}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
          {t.welcomeSubtitle}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2.5" aria-hidden="true">
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <HouseholdIcon icon="toothpaste" className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-ink">{t.previewToothpaste}</span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <HouseholdIcon icon="tissues" className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-ink">{t.previewTissues}</span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <HouseholdIcon icon="toothbrush" className="w-9 h-9" />
            <span className="text-[11px] font-semibold text-ink">{t.previewBrushes}</span>
          </div>
        </div>
      </div>

      <section className="mt-8 rounded-3xl bg-card border border-border p-5 space-y-4">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-canvas border border-border">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            aria-pressed={mode === "login"}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              mode === "login"
                ? "bg-card text-ink border border-border shadow-xs"
                : "text-ink-muted"
            }`}
          >
            {isVi ? "Đăng nhập" : "Sign In"}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            aria-pressed={mode === "register"}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              mode === "register"
                ? "bg-card text-ink border border-border shadow-xs"
                : "text-ink-muted"
            }`}
          >
            {isVi ? "Tạo tài khoản" : "Create Account"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-out-bg border border-out-border px-3.5 py-2.5 text-sm font-medium text-out-ink"
          >
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-ink-muted mb-1">
                {isVi ? "Tên của bạn" : "Your name"}
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isVi ? "Ví dụ: Minh" : "Your name"}
                className="w-full min-h-12 rounded-xl bg-canvas border border-border px-4 text-base text-ink"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-ink-muted mb-1">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full min-h-12 rounded-xl bg-canvas border border-border px-4 text-base text-ink"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-ink-muted mb-1">
              {isVi ? "Mật khẩu" : "Password"}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isVi ? "Tối thiểu 6 ký tự" : "At least 6 characters"}
              className="w-full min-h-12 rounded-xl bg-canvas border border-border px-4 text-base text-ink"
            />
          </div>

          {mode === "register" && (
            <div>
              <label htmlFor="auth-invite" className="block text-xs font-semibold text-ink-muted mb-1">
                {isVi ? "Mã mời (nếu được người nhà gửi)" : "Invite code (optional)"}
              </label>
              <input
                id="auth-invite"
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="ABCD-EFGH"
                className="w-full min-h-12 rounded-xl bg-canvas border border-border px-4 text-base text-ink uppercase tracking-wider"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-13 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-base transition disabled:opacity-60"
          >
            {submitting
              ? isVi
                ? "Đang xử lý..."
                : "Please wait..."
              : mode === "login"
                ? isVi
                  ? "Đăng nhập"
                  : "Sign In"
                : isVi
                  ? "Tạo tài khoản và bắt đầu"
                  : "Create Account"}
          </button>
        </form>
      </section>
    </main>
  );
}
