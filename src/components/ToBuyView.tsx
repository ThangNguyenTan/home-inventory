"use client";

import { getBuyListGroups } from "@/lib/domain/stock";
import type { HouseholdItem } from "@/lib/domain/types";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
} from "@/lib/i18n/translations";
import { CheckIcon, HouseholdIcon } from "./icons/HouseholdIcons";

interface ToBuyViewProps {
  items: HouseholdItem[];
  roomNames: Record<string, string>;
  onMarkBought: (item: HouseholdItem) => void;
  onGoHome: () => void;
}

export function ToBuyView({
  items,
  roomNames,
  onMarkBought,
  onGoHome,
}: ToBuyViewProps) {
  const { t } = useLocale();
  const { outItems, lowItems } = getBuyListGroups(items);
  const total = outItems.length + lowItems.length;

  if (total === 0) {
    return (
      <section className="py-12 px-6 text-center rounded-2xl bg-card border border-border">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-plenty-bg border border-plenty-border flex items-center justify-center text-plenty-ink">
          <CheckIcon className="w-8 h-8" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-semibold text-ink">
          {t.allStockedTitle}
        </h2>
        <p className="mt-2 text-sm text-ink-muted max-w-xs mx-auto">
          {t.allStockedBody}
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-6 min-h-12 px-6 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm transition"
        >
          {t.backToHome}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {outItems.length > 0 && (
        <section aria-labelledby="out-now-heading">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-out-dot" aria-hidden="true" />
            <h2 id="out-now-heading" className="text-sm font-bold text-out-ink">
              {formatMessage(t.outNowHeading, { count: outItems.length })}
            </h2>
          </div>
          <ul className="space-y-2.5">
            {outItems.map((item) => (
              <BuyRow
                key={item.id}
                item={item}
                roomName={roomNames[item.roomId] ?? t.homeFallback}
                tone="out"
                onMarkBought={onMarkBought}
              />
            ))}
          </ul>
        </section>
      )}

      {lowItems.length > 0 && (
        <section aria-labelledby="almost-out-heading">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-low-dot" aria-hidden="true" />
            <h2 id="almost-out-heading" className="text-sm font-bold text-low-ink">
              {formatMessage(t.almostOutHeading, { count: lowItems.length })}
            </h2>
          </div>
          <ul className="space-y-2.5">
            {lowItems.map((item) => (
              <BuyRow
                key={item.id}
                item={item}
                roomName={roomNames[item.roomId] ?? t.homeFallback}
                tone="low"
                onMarkBought={onMarkBought}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BuyRow({
  item,
  roomName,
  tone,
  onMarkBought,
}: {
  item: HouseholdItem;
  roomName: string;
  tone: "out" | "low";
  onMarkBought: (item: HouseholdItem) => void;
}) {
  const { locale, t } = useLocale();
  const displayName = getLocalizedItemName(item, locale);
  const detail =
    item.trackingMode === "count"
      ? formatLocalizedQuantity(item, locale)
      : getLocalizedStatusLabel(tone, locale);

  return (
    <li className="rounded-2xl bg-card border border-border p-3.5 flex items-center gap-3.5">
      <div className="w-12 h-12 shrink-0 rounded-xl bg-icon-tile border border-border flex items-center justify-center overflow-hidden">
        {item.photoDataUrl ? (
          <img
            src={item.photoDataUrl}
            alt={displayName}
            width={48}
            height={48}
            className="w-12 h-12 object-cover"
          />
        ) : (
          <HouseholdIcon icon={item.icon} className="w-9 h-9" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-base font-semibold text-ink truncate">{displayName}</p>
        <p className="text-xs font-medium text-ink-muted">
          {roomName} · {detail}
        </p>
      </div>

      <button
        type="button"
        onClick={() => onMarkBought(item)}
        aria-label={formatMessage(t.markBoughtAria, { name: displayName })}
        className="min-h-12 px-4 rounded-xl bg-accent hover:bg-accent-hover active:scale-95 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 transition"
      >
        <CheckIcon className="w-4 h-4" />
        <span>{t.bought}</span>
      </button>
    </li>
  );
}
