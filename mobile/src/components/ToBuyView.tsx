import React, { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { formatShoppingListText, getBuyListGroups } from "../domain/stock";
import type { HouseholdItem, ShopTag } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  SHOP_TAG_LABELS_BY_LOCALE,
} from "../i18n/translations";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { CheckIcon, CopyIcon, HouseholdIcon } from "./HouseholdIcons";

interface ToBuyViewProps {
  items: HouseholdItem[];
  roomNames: Record<string, string>;
  homeName?: string;
  bottomPadding: number;
  onMarkBought: (item: HouseholdItem) => void;
  onMarkManyBought?: (items: HouseholdItem[]) => void;
  onGoHome: () => void;
}

export function ToBuyView({
  items,
  roomNames,
  homeName,
  bottomPadding,
  onMarkBought,
  onMarkManyBought,
  onGoHome,
}: ToBuyViewProps) {
  const { locale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
    await Clipboard.setStringAsync(text).catch(() => undefined);
    setListCopied(true);
    setTimeout(() => setListCopied(false), 2500);
    await Share.share({ message: text }).catch(() => undefined);
  }

  if (total === 0) {
    return (
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}>
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <CheckIcon size={30} color={colors.plentyInk} />
          </View>
          <Text style={styles.emptyTitle}>{t.allStockedTitle}</Text>
          <Text style={styles.emptyBody}>{t.allStockedBody}</Text>
          <Pressable
            onPress={onGoHome}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.backBtn,
              pressed ? styles.backBtnPressed : null,
            ]}
          >
            <Text style={styles.backBtnText}>{t.backToHome}</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}>
      <View style={styles.topRow}>
        <Text style={styles.countSummary}>
          {formatMessage(
            total === 1 ? t.itemsToBuySingular : t.itemsToBuyPlural,
            { count: total },
          )}
        </Text>
        <Pressable
          onPress={() => void handleSendList()}
          accessibilityRole="button"
          style={styles.sendBtn}
        >
          {listCopied ? (
            <CheckIcon size={15} color={colors.plentyInk} />
          ) : (
            <CopyIcon size={15} color={colors.ink} />
          )}
          <Text style={styles.sendBtnText}>
            {listCopied ? t.listCopied : t.sendList}
          </Text>
        </Pressable>
      </View>

      {presentShopTags.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.shopStrip}
        >
          <Pressable
            onPress={() => setSelectedShop("all")}
            accessibilityRole="button"
            accessibilityState={{ selected: selectedShop === "all" }}
            style={[
              styles.shopChip,
              selectedShop === "all" ? styles.shopChipActive : null,
            ]}
          >
            <Text
              style={[
                styles.shopChipText,
                selectedShop === "all" ? styles.shopChipTextActive : null,
              ]}
            >
              {t.allStores} ({total})
            </Text>
          </Pressable>
          {presentShopTags.map(([tag, count]) => (
            <Pressable
              key={tag}
              onPress={() => setSelectedShop(tag)}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedShop === tag }}
              style={[
                styles.shopChip,
                selectedShop === tag ? styles.shopChipActive : null,
              ]}
            >
              <Text
                style={[
                  styles.shopChipText,
                  selectedShop === tag ? styles.shopChipTextActive : null,
                ]}
              >
                {shopLabels[tag]} ({count})
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {onMarkManyBought && selectedCartItems.length > 0 ? (
        <Pressable
          onPress={handleFinishShopping}
          accessibilityRole="button"
          style={styles.finishBtn}
        >
          <CheckIcon size={18} color={colors.white} />
          <Text style={styles.finishBtnText}>
            {formatMessage(t.finishShopping, {
              count: selectedCartItems.length,
            })}
          </Text>
        </Pressable>
      ) : null}

      {visibleOut.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.dot, { backgroundColor: colors.outDot }]} />
            <Text style={[styles.sectionTitle, { color: colors.outInk }]}>
              {formatMessage(t.outNowHeading, { count: visibleOut.length })}
            </Text>
          </View>
          <View style={styles.rows}>
            {visibleOut.map((item) => (
              <BuyRow
                key={item.id}
                item={item}
                roomName={roomNames[item.roomId] ?? t.homeFallback}
                detail={
                  item.trackingMode === "count"
                    ? formatLocalizedQuantity(item, locale)
                    : getLocalizedStatusLabel("out", locale)
                }
                boughtLabel={t.bought}
                displayName={getLocalizedItemName(item, locale)}
                shopLabel={item.shopTag ? shopLabels[item.shopTag] : undefined}
                inCart={inCartSet.has(item.id)}
                showCartToggle={Boolean(onMarkManyBought)}
                cartAria={formatMessage(t.inCartAria, {
                  name: getLocalizedItemName(item, locale),
                })}
                onToggleCart={() => toggleInCart(item.id)}
                onMarkBought={onMarkBought}
                colors={colors}
                styles={styles}
              />
            ))}
          </View>
        </View>
      ) : null}

      {visibleLow.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.dot, { backgroundColor: colors.lowDot }]} />
            <Text style={[styles.sectionTitle, { color: colors.lowInk }]}>
              {formatMessage(t.almostOutHeading, { count: visibleLow.length })}
            </Text>
          </View>
          <View style={styles.rows}>
            {visibleLow.map((item) => (
              <BuyRow
                key={item.id}
                item={item}
                roomName={roomNames[item.roomId] ?? t.homeFallback}
                detail={
                  item.trackingMode === "count"
                    ? formatLocalizedQuantity(item, locale)
                    : getLocalizedStatusLabel("low", locale)
                }
                boughtLabel={t.bought}
                displayName={getLocalizedItemName(item, locale)}
                shopLabel={item.shopTag ? shopLabels[item.shopTag] : undefined}
                inCart={inCartSet.has(item.id)}
                showCartToggle={Boolean(onMarkManyBought)}
                cartAria={formatMessage(t.inCartAria, {
                  name: getLocalizedItemName(item, locale),
                })}
                onToggleCart={() => toggleInCart(item.id)}
                onMarkBought={onMarkBought}
                colors={colors}
                styles={styles}
              />
            ))}
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const BuyRow = React.memo(function BuyRow({
  item,
  roomName,
  detail,
  boughtLabel,
  displayName,
  shopLabel,
  inCart,
  showCartToggle,
  cartAria,
  onToggleCart,
  onMarkBought,
  colors,
  styles,
}: {
  item: HouseholdItem;
  roomName: string;
  detail: string;
  boughtLabel: string;
  displayName: string;
  shopLabel?: string;
  inCart: boolean;
  showCartToggle: boolean;
  cartAria: string;
  onToggleCart: () => void;
  onMarkBought: (item: HouseholdItem) => void;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={[styles.row, inCart ? styles.rowInCart : null]}>
      {showCartToggle ? (
        <Pressable
          onPress={onToggleCart}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: inCart }}
          accessibilityLabel={cartAria}
          style={[styles.cartBtn, inCart ? styles.cartBtnChecked : null]}
        >
          {inCart ? <CheckIcon size={18} color={colors.white} /> : null}
        </Pressable>
      ) : null}

      <View style={styles.thumb}>
        {item.photoDataUrl ? (
          <Image
            source={{ uri: item.photoDataUrl }}
            style={styles.photo}
            accessibilityLabel={displayName}
          />
        ) : (
          <HouseholdIcon icon={item.icon} size={34} />
        )}
      </View>

      <View style={styles.rowInfo}>
        <Text
          style={[styles.rowName, inCart ? styles.rowNameInCart : null]}
          numberOfLines={1}
        >
          {displayName}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {roomName} · {detail}
        </Text>
        {shopLabel || item.buyNote ? (
          <View style={styles.noteRow}>
            {shopLabel ? (
              <View style={styles.shopTagBadge}>
                <Text style={styles.shopTagText}>{shopLabel}</Text>
              </View>
            ) : null}
            {item.buyNote ? (
              <Text style={styles.buyNoteText} numberOfLines={1}>
                {item.buyNote}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <Pressable
        onPress={() => onMarkBought(item)}
        accessibilityRole="button"
        accessibilityLabel={`${boughtLabel} ${displayName}`}
        style={({ pressed }) => [
          styles.boughtBtn,
          pressed ? styles.boughtPressed : null,
        ]}
      >
        <CheckIcon size={16} color={colors.white} />
        <Text style={styles.boughtText}>{boughtLabel}</Text>
      </Pressable>
    </View>
  );
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 14,
      gap: 14,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    countSummary: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.inkMuted,
    },
    sendBtn: {
      minHeight: 42,
      paddingHorizontal: 12,
      borderRadius: RADIUS.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    sendBtnText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.ink,
    },
    shopStrip: {
      gap: 8,
      paddingBottom: 2,
    },
    shopChip: {
      minHeight: 38,
      paddingHorizontal: 14,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    shopChipActive: {
      backgroundColor: colors.ink,
      borderColor: colors.ink,
    },
    shopChipText: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.inkMuted,
    },
    shopChipTextActive: {
      color: colors.inkInverse,
    },
    finishBtn: {
      minHeight: 50,
      borderRadius: RADIUS.lg,
      backgroundColor: colors.plentyDot,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    finishBtnText: {
      color: colors.white,
      fontSize: 14,
      fontWeight: "700",
    },
    emptyCard: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      paddingVertical: 40,
      paddingHorizontal: 24,
      alignItems: "center",
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: RADIUS.lg,
      backgroundColor: colors.plentyBg,
      borderWidth: 1,
      borderColor: colors.plentyBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    emptyTitle: {
      marginTop: 16,
      fontSize: 22,
      fontWeight: "700",
      color: colors.ink,
    },
    emptyBody: {
      marginTop: 8,
      fontSize: 14,
      lineHeight: 20,
      color: colors.inkMuted,
      textAlign: "center",
    },
    backBtn: {
      marginTop: 22,
      minHeight: 48,
      paddingHorizontal: 22,
      borderRadius: RADIUS.lg,
      backgroundColor: colors.accent,
      justifyContent: "center",
      alignItems: "center",
    },
    backBtnPressed: {
      backgroundColor: colors.accentHover,
    },
    backBtnText: {
      color: colors.white,
      fontSize: 14,
      fontWeight: "700",
    },
    section: {
      gap: 10,
      marginTop: 4,
    },
    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: "700",
    },
    rows: {
      gap: 10,
    },
    row: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.lg,
      padding: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    rowInCart: {
      backgroundColor: colors.plentyBg,
      borderColor: colors.plentyBorder,
    },
    cartBtn: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    cartBtnChecked: {
      backgroundColor: colors.plentyDot,
      borderColor: colors.plentyDot,
    },
    thumb: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.iconTile,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    photo: {
      width: 44,
      height: 44,
    },
    rowInfo: {
      flex: 1,
      minWidth: 0,
    },
    rowName: {
      fontSize: 15,
      fontWeight: "600",
      color: colors.ink,
    },
    rowNameInCart: {
      textDecorationLine: "line-through",
      color: colors.inkMuted,
    },
    rowMeta: {
      marginTop: 2,
      fontSize: 12,
      fontWeight: "500",
      color: colors.inkMuted,
    },
    noteRow: {
      marginTop: 4,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      flexWrap: "wrap",
    },
    shopTagBadge: {
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.border,
    },
    shopTagText: {
      fontSize: 10,
      fontWeight: "600",
      color: colors.inkMuted,
    },
    buyNoteText: {
      fontSize: 11,
      fontWeight: "500",
      color: colors.inkMuted,
      flexShrink: 1,
    },
    boughtBtn: {
      minHeight: 46,
      paddingHorizontal: 12,
      borderRadius: RADIUS.md,
      backgroundColor: colors.accent,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
    },
    boughtPressed: {
      backgroundColor: colors.accentHover,
    },
    boughtText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: "700",
    },
  });
}
