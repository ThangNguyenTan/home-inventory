"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { CheckIcon, CloseIcon, CopyIcon } from "./icons/HouseholdIcons";

interface ShareSheetProps {
  open: boolean;
  token: string;
  onClose: () => void;
  onRotateLink: () => Promise<string>;
}

export function ShareSheet({
  open,
  token,
  onClose,
  onRotateLink,
}: ShareSheetProps) {
  const { t } = useLocale();
  const [shareUrl, setShareUrl] = useState("");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const url = `${window.location.origin}/h/${encodeURIComponent(token)}`;
    setShareUrl(url);
    setConfirmRotate(false);
    setCopied(false);
    setError(null);

    let cancelled = false;
    QRCode.toString(url, {
      type: "svg",
      margin: 1,
      width: 220,
      color: {
        dark: "#231F1C",
        light: "#FFFFFF",
      },
    })
      .then((svg) => {
        if (!cancelled) {
          setQrSvg(svg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrSvg("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, token]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError(t.copyError);
    }
  }

  async function handleRotate() {
    setRotating(true);
    setError(null);
    try {
      await onRotateLink();
      setConfirmRotate(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.resetError);
    } finally {
      setRotating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-sheet-title"
        className="sheet-enter w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-canvas border-t border-x border-border px-5 pt-4 pb-8"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
          <h2 id="share-sheet-title" className="font-display text-xl font-semibold text-ink">
            {t.shareTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center text-ink hover:bg-accent-soft"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center text-center">
          <div className="p-3.5 rounded-2xl bg-white border border-border">
            {qrSvg ? (
              <div
                className="w-52 h-52 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                aria-label={t.qrAria}
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="w-52 h-52 flex items-center justify-center text-sm text-ink-muted">
                {t.preparingCode}
              </div>
            )}
          </div>

          <ol className="mt-4 space-y-1.5 text-sm text-ink-muted text-left max-w-xs">
            <li>
              <strong className="text-ink">1.</strong> {t.shareStep1}
            </li>
            <li>
              <strong className="text-ink">2.</strong> {t.shareStep2Prefix}
              <strong className="text-ink">{t.shareStep2Bold}</strong>
              {t.shareStep2Suffix}
            </li>
            <li>
              <strong className="text-ink">3.</strong> {t.shareStep3}
            </li>
          </ol>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl bg-out-bg border border-out-border px-3.5 py-2.5 text-sm font-medium text-out-ink"
          >
            {error}
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <div className="rounded-xl bg-card border border-border px-3.5 py-2.5 text-xs text-ink-muted break-all select-all">
            {shareUrl}
          </div>

          <button
            type="button"
            onClick={() => void handleCopy()}
            className="w-full min-h-12 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
          >
            {copied ? <CheckIcon className="w-4 h-4" /> : <CopyIcon className="w-4 h-4" />}
            <span>{copied ? t.privateLinkCopied : t.copyPrivateLink}</span>
          </button>

          <div className="pt-3 border-t border-border">
            {!confirmRotate ? (
              <button
                type="button"
                onClick={() => setConfirmRotate(true)}
                className="w-full min-h-11 rounded-xl text-xs font-semibold text-ink-muted hover:text-out-ink hover:bg-out-bg transition"
              >
                {t.resetPrivateLink}
              </button>
            ) : (
              <div className="rounded-2xl bg-out-bg border border-out-border p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-out-ink text-center">
                  {t.resetWarning}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmRotate(false)}
                    className="min-h-11 rounded-xl bg-card border border-border text-ink font-semibold text-sm"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRotate()}
                    disabled={rotating}
                    className="min-h-11 rounded-xl bg-out-dot text-white font-semibold text-sm"
                  >
                    {rotating ? t.resetting : t.resetLink}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
