"use client";

import type { ToastState } from "@/lib/client/useHousehold";
import { useLocale } from "@/lib/i18n/LocaleProvider";

interface UndoToastProps {
  toast: ToastState | null;
  onUndo: () => void;
  onBumpPlusOne: () => void;
}

export function UndoToast({ toast, onUndo, onBumpPlusOne }: UndoToastProps) {
  const { t } = useLocale();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="toast-enter fixed left-1/2 -translate-x-1/2 bottom-24 z-40 w-[calc(100%-2rem)] max-w-md rounded-2xl bg-toast-bg text-toast-ink border border-border-strong/50 px-4 py-3 shadow-lg flex items-center justify-between gap-2.5"
    >
      <p className="text-sm font-medium truncate">{toast.message}</p>
      <div className="flex items-center gap-1.5 shrink-0">
        {toast.canBumpPlusOne && (
          <button
            type="button"
            onClick={onBumpPlusOne}
            className="min-h-10 px-3 rounded-xl bg-accent-soft/20 hover:bg-accent-soft/35 text-toast-ink text-sm font-semibold"
          >
            +1
          </button>
        )}
        <button
          type="button"
          onClick={onUndo}
          className="min-h-10 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold"
        >
          {t.undo}
        </button>
      </div>
    </div>
  );
}
