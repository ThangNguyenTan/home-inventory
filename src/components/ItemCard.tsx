"use client";

import { formatRelativeTime, getItemStatus } from "@/lib/domain/stock";
import type { HouseholdItem, StockStatus } from "@/lib/domain/types";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
} from "@/lib/i18n/translations";
import {
  EditIcon,
  HouseholdIcon,
  MinusIcon,
  PlusIcon,
} from "./icons/HouseholdIcons";

const STATUS_STYLES: Record<
  StockStatus,
  { badge: string; dot: string; activeBtn: string }
> = {
  plenty: {
    badge: "bg-plenty-bg border-plenty-border text-plenty-ink",
    dot: "bg-plenty-dot",
    activeBtn: "bg-plenty-bg border-plenty-dot text-plenty-ink font-bold shadow-xs",
  },
  low: {
    badge: "bg-low-bg border-low-border text-low-ink",
    dot: "bg-low-dot",
    activeBtn: "bg-low-bg border-low-dot text-low-ink font-bold shadow-xs",
  },
  out: {
    badge: "bg-out-bg border-out-border text-out-ink",
    dot: "bg-out-dot",
    activeBtn: "bg-out-bg border-out-dot text-out-ink font-bold shadow-xs",
  },
};

const LEVEL_VALUES: StockStatus[] = ["plenty", "low", "out"];

interface ItemCardProps {
  item: HouseholdItem;
  roomName: string;
  showRoom: boolean;
  organizeMode: boolean;
  onDecrement: (item: HouseholdItem) => void;
  onIncrement: (item: HouseholdItem) => void;
  onSetLevel: (item: HouseholdItem, status: StockStatus) => void;
  onEdit: (item: HouseholdItem) => void;
}

export function ItemCard({
  item,
  roomName,
  showRoom,
  organizeMode,
  onDecrement,
  onIncrement,
  onSetLevel,
  onEdit,
}: ItemCardProps) {
  const { locale, t } = useLocale();
  const status = getItemStatus(item);
  const style = STATUS_STYLES[status];
  const displayName = getLocalizedItemName(item, locale);

  return (
    <article className="rounded-2xl bg-card border border-border p-4 transition-colors">
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 shrink-0 rounded-xl bg-icon-tile border border-border flex items-center justify-center overflow-hidden">
          {item.photoDataUrl ? (
            <img
              src={item.photoDataUrl}
              alt={displayName}
              width={56}
              height={56}
              className="w-14 h-14 object-cover"
            />
          ) : (
            <HouseholdIcon icon={item.icon} className="w-10 h-10" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-[17px] font-semibold text-ink truncate">
              {displayName}
            </h2>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.badge}`}
            >
              <span
                className={`w-2 h-2 rounded-full ${style.dot}`}
                aria-hidden="true"
              />
              {getLocalizedStatusLabel(status, locale)}
            </span>
            {showRoom && (
              <span className="text-xs font-medium text-ink-muted">
                {roomName}
              </span>
            )}
            {item.updatedByName && (
              <span className="text-[11px] font-medium text-ink-muted">
                {item.updatedByName} · {formatRelativeTime(item.updatedAt, locale)}
              </span>
            )}
          </div>
        </div>

        {organizeMode && (
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={formatMessage(t.editItemAria, { name: displayName })}
            className="min-h-12 min-w-12 px-3 rounded-xl border border-border bg-canvas hover:bg-accent-soft text-ink inline-flex items-center justify-center gap-1.5 text-sm font-semibold shrink-0"
          >
            <EditIcon className="w-4 h-4" />
            <span>{t.edit}</span>
          </button>
        )}
      </div>

      <div className="mt-3.5">
        {item.trackingMode === "count" ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-canvas border border-border p-1.5">
            <button
              type="button"
              onClick={() => onDecrement(item)}
              disabled={item.quantity <= 0}
              aria-label={formatMessage(t.useOneAria, { name: displayName })}
              className="w-12 h-12 rounded-lg bg-card border border-border flex items-center justify-center text-ink hover:bg-accent-soft active:scale-95 transition disabled:opacity-35 disabled:hover:bg-card"
            >
              <MinusIcon className="w-5 h-5" />
            </button>

            <div className="text-center select-none">
              <span className="text-lg font-bold text-ink tabular-nums">
                {formatLocalizedQuantity(item, locale)}
              </span>
              <span className="block text-[11px] font-medium text-ink-muted">
                {t.leftAtHome}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onIncrement(item)}
              aria-label={formatMessage(t.addOneAria, { name: displayName })}
              className="w-12 h-12 rounded-lg bg-card border border-border flex items-center justify-center text-ink hover:bg-accent-soft active:scale-95 transition"
            >
              <PlusIcon className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div
            className="grid grid-cols-3 gap-2"
            role="group"
            aria-label={formatMessage(t.stockLevelAria, { name: displayName })}
          >
            {LEVEL_VALUES.map((value) => {
              const isActive = item.levelStatus === value;
              const optionStyle = STATUS_STYLES[value];
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onSetLevel(item, value)}
                  aria-pressed={isActive}
                  className={`min-h-12 px-2 rounded-xl border text-xs sm:text-sm font-semibold transition active:scale-[0.98] ${
                    isActive
                      ? optionStyle.activeBtn
                      : "bg-canvas border-border text-ink-muted hover:text-ink hover:border-border-strong"
                  }`}
                >
                  {getLocalizedStatusLabel(value, locale)}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}
