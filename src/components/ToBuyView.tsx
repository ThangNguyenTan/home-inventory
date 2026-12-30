"use client";

import { useEffect, useMemo, useState } from "react";
import { formatShoppingListText, getBuyListGroups } from "@/lib/domain/stock";
import type { HouseholdItem, ShopTag } from "@/lib/domain/types";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  SHOP_TAG_LABELS_BY_LOCALE,
} from "@/lib/i18n/translations";
import { CheckIcon, CopyIcon, HouseholdIcon } from "./icons/HouseholdIcons";

interface ToBuyViewProps {
  items: HouseholdItem[];
  roomNames: Record<string, string>;
  homeName?: string;
  onMarkBought: (item: HouseholdItem) => void;
  onMarkManyBought?: (items: HouseholdItem[]) => void;
  onGoHome: () => void;
}

export function ToBuyView({
  items,
  roomNames,
  homeName,
  onMarkBought,
  onMarkManyBought,
  onGoHome,
}: ToBuyViewProps) {
  const { locale, t } = useLocale();
  const shopLabels = SHOP_TAG_LABELS_BY_LOCALE[locale];
  const { outItems, lowItems } = useMemo(() => getBuyListGroups(items), [items]);
  const allBuyItems = useMemo(
    () => [...outItems, ...lowItems],
    [lowItems, outItems],
  );
  const total = allBuyItems.length;

  const [inCartIds, setInCartIds] = useState<string[]>([]);
  const [selectedShop, setSelectedShop] = useState<ShopTag | "all">("all");
  const [listCopied, setListCopied] = useState(false);

  useEffect(() => {
    const validIds = new Set(allBuyItems.map((i) => i.id));
    setInCartIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [allBuyItems]);

  const presentShopTags = useMemo(() => {
    const counts = new Map<ShopTag, number>();
    for (const item of allBuyItems) {
      if (item.shopTag) {
        counts.set(item.shopTag, (counts.get(item.shopTag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries());
  }, [allBuyItems]);

  useEffect(() => {
    if (
      selectedShop !== "all" &&
      !presentShopTags.some(([tag]) => tag === selectedShop)
    ) {
      setSelectedShop("all");
    }
  }, [presentShopTags, selectedShop]);

  const visibleOut = useMemo(
    () =>
      selectedShop === "all"
        ? outItems
        : outItems.filter((i) => i.shopTag === selectedShop),
    [outItems, selectedShop],
  );

  const visibleLow = useMemo(
    () =>
      selectedShop === "all"
        ? lowItems
        : lowItems.filter((i) => i.shopTag === selectedShop),
    [lowItems, selectedShop],
  );

  const inCartSet = useMemo(() => new Set(inCartIds), [inCartIds]);
  const selectedCartItems = useMemo(
    () => allBuyItems.filter((i) => inCartSet.has(i.id)),
    [allBuyItems, inCartSet],
  );

  function toggleInCart(itemId: string) {
    setInCartIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  }

  function handleFinishShopping() {
    if (!onMarkManyBought || selectedCartItems.length === 0) return;
    const batch = selectedCartItems;
    setInCartIds([]);
    onMarkManyBought(batch);
  }

  async function handleSendList() {
    const text = formatShoppingListText({
      title: homeName ? `${homeName} (${t.tabBuy})` : `${t.appName}: ${t.tabBuy}`,
      outHeading: formatMessage(t.outNowHeading, { count: visibleOut.length }),
      lowHeading: formatMessage(t.almostOutHeading, { count: visibleLow.length }),
      outItems: visibleOut,
      lowItems: visibleLow,
      getName: (item) => getLocalizedItemName(item, locale),
      getDetail: (item) =>
        item.trackingMode === "count"
          ? formatLocalizedQuantity(item, locale)
          : getLocalizedStatusLabel(
              visibleOut.some((o) => o.id === item.id) ? "out" : "low",
              locale,
            ),
      getShopLabel: (tag) => shopLabels[tag],
    });
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ text });
        return;
      }
    } catch {
      // User cancelled or share unsupported; fall back to clipboard.
    }
    try {
      await navigator.clipboard.writeText(text);
      setListCopied(true);
      window.setTimeout(() => setListCopied(false), 2500);
    } catch {
      // Ignore clipboard failures in restricted browsers.
    }
  }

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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-muted">
          {formatMessage(
            total === 1 ? t.itemsToBuySingular : t.itemsToBuyPlural,
            { count: total },
          )}
        </p>
        <button
          type="button"
          onClick={() => void handleSendList()}
          className="min-h-11 px-3.5 rounded-xl bg-card border border-border hover:bg-accent-soft text-ink text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0"
        >
          {listCopied ? (
            <CheckIcon className="w-4 h-4 text-plenty-ink" />
          ) : (
            <CopyIcon className="w-4 h-4" />
          )}
          <span>{listCopied ? t.listCopied : t.sendList}</span>
        </button>
      </div>

      {presentShopTags.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedShop("all")}
            aria-pressed={selectedShop === "all"}
            className={`min-h-10 px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 ${
              selectedShop === "all"
                ? "bg-ink text-ink-inverse border-ink"
                : "bg-card text-ink-muted border-border"
            }`}
          >
            {t.allStores} ({total})
          </button>
          {presentShopTags.map(([tag, count]) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedShop(tag)}
              aria-pressed={selectedShop === tag}
              className={`min-h-10 px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap shrink-0 ${
                selectedShop === tag
                  ? "bg-ink text-ink-inverse border-ink"
                  : "bg-card text-ink-muted border-border"
              }`}
            >
              {shopLabels[tag]} ({count})
            </button>
          ))}
        </div>
      )}

      {onMarkManyBought && selectedCartItems.length > 0 && (
        <button
          type="button"
          onClick={handleFinishShopping}
          className="w-full min-h-13 rounded-2xl bg-plenty-dot hover:opacity-95 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition"
        >
          <CheckIcon className="w-5 h-5" />
          <span>
            {formatMessage(t.finishShopping, {
              count: selectedCartItems.length,
            })}
          </span>
        </button>
      )}

      <div className="space-y-6 pt-1">
        {visibleOut.length > 0 && (
          <section aria-labelledby="out-now-heading">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-out-dot" aria-hidden="true" />
              <h2 id="out-now-heading" className="text-sm font-bold text-out-ink">
                {formatMessage(t.outNowHeading, { count: visibleOut.length })}
              </h2>
            </div>
            <ul className="space-y-2.5">
              {visibleOut.map((item) => (
                <BuyRow
                  key={item.id}
                  item={item}
                  roomName={roomNames[item.roomId] ?? t.homeFallback}
                  tone="out"
                  inCart={inCartSet.has(item.id)}
                  showCartToggle={Boolean(onMarkManyBought)}
                  onToggleCart={() => toggleInCart(item.id)}
                  onMarkBought={onMarkBought}
                />
              ))}
            </ul>
          </section>
        )}

        {visibleLow.length > 0 && (
          <section aria-labelledby="almost-out-heading">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-low-dot" aria-hidden="true" />
              <h2 id="almost-out-heading" className="text-sm font-bold text-low-ink">
                {formatMessage(t.almostOutHeading, { count: visibleLow.length })}
              </h2>
            </div>
            <ul className="space-y-2.5">
              {visibleLow.map((item) => (
                <BuyRow
                  key={item.id}
                  item={item}
                  roomName={roomNames[item.roomId] ?? t.homeFallback}
                  tone="low"
                  inCart={inCartSet.has(item.id)}
                  showCartToggle={Boolean(onMarkManyBought)}
                  onToggleCart={() => toggleInCart(item.id)}
                  onMarkBought={onMarkBought}
                />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function BuyRow({
  item,
  roomName,
  tone,
  inCart,
  showCartToggle,
  onToggleCart,
  onMarkBought,
}: {
  item: HouseholdItem;
  roomName: string;
  tone: "out" | "low";
  inCart: boolean;
  showCartToggle: boolean;
  onToggleCart: () => void;
  onMarkBought: (item: HouseholdItem) => void;
}) {
  const { locale, t } = useLocale();
  const shopLabels = SHOP_TAG_LABELS_BY_LOCALE[locale];
  const displayName = getLocalizedItemName(item, locale);
  const detail =
    item.trackingMode === "count"
      ? formatLocalizedQuantity(item, locale)
      : getLocalizedStatusLabel(tone, locale);

  return (
    <li
      className={`rounded-2xl border p-3 flex items-center gap-2.5 transition-colors ${
        inCart
          ? "bg-plenty-bg border-plenty-border"
          : "bg-card border-border"
      }`}
    >
      {showCartToggle && (
        <button
          type="button"
          onClick={onToggleCart}
          aria-pressed={inCart}
          aria-label={formatMessage(t.inCartAria, { name: displayName })}
          className={`w-11 h-11 shrink-0 rounded-xl border flex items-center justify-center transition ${
            inCart
              ? "bg-plenty-dot border-plenty-dot text-white"
              : "bg-canvas border-border text-transparent hover:border-border-strong"
          }`}
        >
          <CheckIcon className="w-5 h-5" />
        </button>
      )}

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
        <p
          className={`text-base font-semibold truncate ${
            inCart ? "line-through text-ink-muted" : "text-ink"
          }`}
        >
          {displayName}
        </p>
        <p className="text-xs font-medium text-ink-muted truncate">
          {roomName} · {detail}
        </p>
        {(item.buyNote || item.shopTag) && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {item.shopTag && (
              <span className="px-2 py-0.5 rounded-full bg-canvas border border-border text-[10px] font-semibold text-ink-muted">
                {shopLabels[item.shopTag]}
              </span>
            )}
            {item.buyNote && (
              <span className="text-[11px] font-medium text-ink-muted truncate max-w-full">
                {item.buyNote}
              </span>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onMarkBought(item)}
        aria-label={formatMessage(t.markBoughtAria, { name: displayName })}
        className="min-h-12 px-3.5 rounded-xl bg-accent hover:bg-accent-hover active:scale-95 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 transition"
      >
        <CheckIcon className="w-4 h-4" />
        <span>{t.bought}</span>
      </button>
    </li>
  );
}
