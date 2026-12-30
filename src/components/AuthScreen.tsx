"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { HouseholdIcon } from "./icons/HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

interface AuthScreenProps {
  initialInviteCode?: string;
  onSuccess: (activeHouseholdId?: string | null) => Promise<void>;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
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

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const authError = url.searchParams.get("authError");
    if (!authError) return;
    if (authError === "google_not_configured") {
      setError(
        isVi
          ? "Chưa cấu hình đăng nhập Google. Hãy bật Neon Auth hoặc thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trên Vercel."
          : "Google sign-in is not configured yet. Enable Neon Auth or add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel.",
      );
    } else if (authError === "neon_domain_untrusted") {
      setError(
        isVi
          ? "Tên miền này chưa được bật trong Neon Auth. Hãy thêm https://home-shelf-psi.vercel.app vào Trusted Domains trên Neon Console rồi thử lại."
          : "This site domain is not enabled in Neon Auth yet. Add https://home-shelf-psi.vercel.app to Trusted Domains in Neon Console, then try again.",
      );
    } else if (authError === "google_cancelled") {
      setError(isVi ? "Bạn đã hủy đăng nhập Google." : "Google sign-in was cancelled.");
    } else {
      setError(
        isVi
          ? "Đăng nhập Google chưa thành công. Bạn thử lại nhé."
          : "Google sign-in failed. Please try again.",
      );
    }
    url.searchParams.delete("authError");
    window.history.replaceState({}, "", url.pathname + (url.search ? url.search : ""));
  }, [isVi]);

  function handleGoogleClick() {
    const params = new URLSearchParams({ platform: "web" });
    if (inviteCode.trim()) {
      params.set("inviteCode", inviteCode.trim().toUpperCase());
    }
    window.location.href = `/api/auth/google/start?${params.toString()}`;
  }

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
          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>

        <h1 className="mt-6 font-display text-4xl leading-tight font-semibold text-ink tracking-tight">
          {t.appName}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-ink-muted">
          {t.welcomeSubtitle}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2.5" aria-hidden="true">
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="toothpaste" className="w-9 h-9" />
            </div>
            <span className="text-[11px] font-semibold text-ink">{t.previewToothpaste}</span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="tissues" className="w-9 h-9" />
            </div>
            <span className="text-[11px] font-semibold text-ink">{t.previewTissues}</span>
          </div>
          <div className="rounded-2xl bg-card border border-border p-3 flex flex-col items-center gap-1.5">
            <div className="w-12 h-12 rounded-xl bg-icon-tile border border-border flex items-center justify-center">
              <HouseholdIcon icon="toothbrush" className="w-9 h-9" />
            </div>
            <span className="text-[11px] font-semibold text-ink">{t.previewBrushes}</span>
          </div>
        </div>
      </div>

      <section className="mt-8 rounded-3xl bg-card border border-border p-5 space-y-4">
        <button
          type="button"
          onClick={handleGoogleClick}
          className="w-full min-h-13 rounded-2xl bg-card hover:bg-canvas border border-border-strong text-ink font-semibold text-sm inline-flex items-center justify-center gap-3 transition"
        >
          <GoogleMark />
          <span>{isVi ? "Tiếp tục với Google" : "Continue with Google"}</span>
        </button>

        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs font-semibold text-ink-muted">
            {isVi ? "hoặc dùng email" : "or with email"}
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>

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
