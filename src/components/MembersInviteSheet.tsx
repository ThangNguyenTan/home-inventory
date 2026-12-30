"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import type {
  HouseholdMemberInfo,
  HouseholdSummary,
  InvitationInfo,
  MemberRole,
  UserPublic,
} from "@/lib/auth/types";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { CheckIcon, CloseIcon, CopyIcon, TrashIcon } from "./icons/HouseholdIcons";

interface MembersInviteSheetProps {
  open: boolean;
  user: UserPublic;
  role: MemberRole;
  activeHomeId: string;
  homeName: string;
  households: HouseholdSummary[];
  members: HouseholdMemberInfo[];
  invitations: InvitationInfo[];
  onClose: () => void;
  onCreateInvite: (email: string, role: MemberRole) => Promise<InvitationInfo>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onAcceptInvite: (code: string) => Promise<void>;
  onUpdateMemberRole: (userId: string, role: MemberRole) => Promise<void>;
  onRemoveMember: (userId: string) => Promise<void>;
  onSelectHome: (homeId: string) => Promise<void>;
  onCreateHome: (name: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function MembersInviteSheet({
  open,
  user,
  role,
  activeHomeId,
  homeName,
  households,
  members,
  invitations,
  onClose,
  onCreateInvite,
  onRevokeInvite,
  onAcceptInvite,
  onUpdateMemberRole,
  onRemoveMember,
  onSelectHome,
  onCreateHome,
  onLogout,
}: MembersInviteSheetProps) {
  const { locale, t } = useLocale();
  const isVi = locale === "vi";

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [latestInvite, setLatestInvite] = useState<InvitationInfo | null>(null);
  const [qrSvg, setQrSvg] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const [joinCode, setJoinCode] = useState("");
  const [newHomeName, setNewHomeName] = useState("");
  const [showNewHome, setShowNewHome] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  const activeInvite = latestInvite ?? invitations[0] ?? null;
  const inviteUrl =
    activeInvite && typeof window !== "undefined"
      ? `${window.location.origin}/invite/${activeInvite.code}`
      : "";

  useEffect(() => {
    if (!open || !inviteUrl) {
      setQrSvg("");
      return;
    }
    let cancelled = false;
    QRCode.toString(inviteUrl, {
      type: "svg",
      margin: 1,
      width: 172,
      color: { dark: "#231F1C", light: "#FFFFFF" },
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [inviteUrl, open]);

  if (!open) return null;

  async function handleCreateInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const created = await onCreateInvite(inviteEmail, inviteRole);
      setLatestInvite(created);
      setInviteEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create invite.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      setError("Could not copy automatically.");
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onAcceptInvite(joinCode);
      setJoinCode("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid invite code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleNewHome(e: React.FormEvent) {
    e.preventDefault();
    if (!newHomeName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onCreateHome(newHomeName);
      setNewHomeName("");
      setShowNewHome(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create home.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="sheet-enter w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-canvas border-t border-x border-border px-5 pt-4 pb-8 space-y-5"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              {isVi ? "Người nhà & Mời thêm" : "People & Invites"}
            </h2>
            <p className="text-xs text-ink-muted">
              {user.displayName} ({user.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center text-ink"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-out-bg border border-out-border px-3.5 py-2.5 text-sm font-medium text-out-ink">
            {error}
          </div>
        )}

        <section className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-ink">
              {homeName} ({members.length})
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-soft text-accent">
              {role === "owner" ? (isVi ? "Chủ nhà" : "Owner") : (isVi ? "Thành viên" : "Member")}
            </span>
          </div>

          <ul className="space-y-2">
            {members.map((m) => (
              <li
                key={m.userId}
                className="flex items-center justify-between gap-2 rounded-xl bg-canvas border border-border px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {m.displayName}
                    {m.userId === user.id ? (isVi ? " (bạn)" : " (you)") : ""}
                  </p>
                  <p className="text-xs text-ink-muted truncate">{m.email}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {role === "owner" && m.userId !== user.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          void onUpdateMemberRole(
                            m.userId,
                            m.role === "owner" ? "member" : "owner",
                          ).catch((err) =>
                            setError(err instanceof Error ? err.message : "Could not update role."),
                          );
                        }}
                        className="min-h-9 px-2.5 rounded-lg border border-border bg-card text-xs font-semibold text-ink"
                      >
                        {m.role === "owner"
                          ? isVi ? "Chủ nhà" : "Owner"
                          : isVi ? "Thành viên" : "Member"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${m.displayName}`}
                        onClick={() => {
                          setError(null);
                          void onRemoveMember(m.userId).catch((err) =>
                            setError(err instanceof Error ? err.message : "Could not remove member."),
                          );
                        }}
                        className="w-9 h-9 rounded-lg border border-border bg-card flex items-center justify-center text-out-ink"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-semibold text-ink-muted">
                      {m.role === "owner" ? (isVi ? "Chủ nhà" : "Owner") : (isVi ? "Thành viên" : "Member")}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {role === "owner" && (
          <section className="rounded-2xl bg-card border border-border p-4 space-y-3">
            <h3 className="text-sm font-bold text-ink">
              {isVi ? "Mời tài khoản khác" : "Invite another account"}
            </h3>
            <form onSubmit={(e) => void handleCreateInvite(e)} className="space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder={isVi ? "Email người nhận (tùy chọn)" : "Partner email (optional)"}
                  className="flex-1 min-h-11 rounded-xl bg-canvas border border-border px-3 text-sm text-ink"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                  className="min-h-11 rounded-xl bg-canvas border border-border px-2.5 text-sm font-semibold text-ink"
                >
                  <option value="member">{isVi ? "Thành viên" : "Member"}</option>
                  <option value="owner">{isVi ? "Chủ nhà" : "Owner"}</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-11 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm disabled:opacity-60"
              >
                {isVi ? "Tạo mã mời" : "Create Invite Code"}
              </button>
            </form>

            {activeInvite && (
              <div className="pt-2 border-t border-border flex flex-col items-center gap-2.5 text-center">
                {qrSvg && (
                  <div
                    className="p-2.5 rounded-xl bg-white border border-border w-44 h-44 [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                )}
                <p className="text-lg font-bold tracking-widest text-ink select-all">
                  {activeInvite.code}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyInvite()}
                  className="w-full min-h-11 rounded-xl bg-ink text-ink-inverse text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  {copiedCode ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
                  <span>
                    {copiedCode
                      ? isVi ? "Đã chép link mời" : "Invite Link Copied"
                      : isVi ? "Chép link mời" : "Copy Invite Link"}
                  </span>
                </button>
              </div>
            )}

            {invitations.length > 0 && (
              <ul className="space-y-1.5 pt-2 border-t border-border">
                {invitations.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">
                      <strong className="text-ink">{inv.code}</strong>
                      {inv.invitedEmail ? ` (${inv.invitedEmail})` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        void onRevokeInvite(inv.id).catch((err) =>
                          setError(err instanceof Error ? err.message : "Could not revoke invite."),
                        );
                      }}
                      className="text-out-ink font-semibold px-2 py-1"
                    >
                      {isVi ? "Hủy" : "Revoke"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <h3 className="text-sm font-bold text-ink">
            {isVi ? "Tham gia bằng mã mời" : "Join with invite code"}
          </h3>
          <form onSubmit={(e) => void handleJoin(e)} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ABCD-EFGH"
              className="flex-1 min-h-11 rounded-xl bg-canvas border border-border px-3 text-sm text-ink uppercase tracking-wider"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 px-4 rounded-xl bg-ink text-ink-inverse text-sm font-semibold"
            >
              {isVi ? "Tham gia" : "Join"}
            </button>
          </form>
        </section>

        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-ink-muted">
              {isVi ? "Danh sách của bạn" : "Your homes"}
            </span>
            <button
              type="button"
              onClick={() => setShowNewHome((p) => !p)}
              className="text-xs font-bold text-accent"
            >
              {isVi ? "+ Tạo nhà mới" : "+ New Home"}
            </button>
          </div>
          {showNewHome && (
            <form onSubmit={(e) => void handleNewHome(e)} className="flex gap-2">
              <input
                type="text"
                value={newHomeName}
                onChange={(e) => setNewHomeName(e.target.value)}
                placeholder={isVi ? "Tên nhà mới" : "Home name"}
                className="flex-1 min-h-11 rounded-xl bg-card border border-border px-3 text-sm text-ink"
              />
              <button
                type="submit"
                disabled={busy}
                className="min-h-11 px-4 rounded-xl bg-accent text-white text-sm font-semibold"
              >
                {t.add}
              </button>
            </form>
          )}
          <div className="flex flex-wrap gap-2">
            {households.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  void onSelectHome(h.id);
                  onClose();
                }}
                className={`min-h-10 px-3.5 rounded-xl border text-sm font-semibold ${
                  h.id === activeHomeId
                    ? "bg-ink text-ink-inverse border-ink"
                    : "bg-card text-ink border-border"
                }`}
              >
                {h.name}
              </button>
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full min-h-12 rounded-2xl bg-card border border-border text-out-ink font-semibold text-sm hover:bg-out-bg"
        >
          {isVi ? "Đăng xuất" : "Sign Out"}
        </button>
      </div>
    </div>
  );
}
