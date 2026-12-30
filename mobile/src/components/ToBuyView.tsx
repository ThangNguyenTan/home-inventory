import React, { useMemo } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getBuyListGroups } from "../domain/stock";
import type { HouseholdItem } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatLocalizedQuantity,
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
} from "../i18n/translations";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { CheckIcon, HouseholdIcon } from "./HouseholdIcons";

interface ToBuyViewProps {
  items: HouseholdItem[];
  roomNames: Record<string, string>;
  bottomPadding: number;
  onMarkBought: (item: HouseholdItem) => void;
  onGoHome: () => void;
}

export function ToBuyView({
  items,
  roomNames,
  bottomPadding,
  onMarkBought,
  onGoHome,
}: ToBuyViewProps) {
  const { locale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { outItems, lowItems } = getBuyListGroups(items);
  const total = outItems.length + lowItems.length;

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
      {outItems.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.dot, { backgroundColor: colors.outDot }]} />
            <Text style={[styles.sectionTitle, { color: colors.outInk }]}>
              {formatMessage(t.outNowHeading, { count: outItems.length })}
            </Text>
          </View>
          <View style={styles.rows}>
            {outItems.map((item) => (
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
                onMarkBought={onMarkBought}
                colors={colors}
                styles={styles}
              />
            ))}
          </View>
        </View>
      ) : null}

      {lowItems.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={[styles.dot, { backgroundColor: colors.lowDot }]} />
            <Text style={[styles.sectionTitle, { color: colors.lowInk }]}>
              {formatMessage(t.almostOutHeading, { count: lowItems.length })}
            </Text>
          </View>
          <View style={styles.rows}>
            {lowItems.map((item) => (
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
  onMarkBought,
  colors,
  styles,
}: {
  item: HouseholdItem;
  roomName: string;
  detail: string;
  boughtLabel: string;
  displayName: string;
  onMarkBought: (item: HouseholdItem) => void;
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.row}>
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
        <Text style={styles.rowName} numberOfLines={1}>
          {displayName}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {roomName} · {detail}
        </Text>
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
      gap: 20,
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
      padding: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    thumb: {
      width: 48,
      height: 48,
      borderRadius: RADIUS.md,
      backgroundColor: colors.iconTile,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    photo: {
      width: 48,
      height: 48,
    },
    rowInfo: {
      flex: 1,
      minWidth: 0,
    },
    rowName: {
      fontSize: 16,
      fontWeight: "600",
      color: colors.ink,
    },
    rowMeta: {
      marginTop: 2,
      fontSize: 12,
      fontWeight: "500",
      color: colors.inkMuted,
    },
    boughtBtn: {
      minHeight: 48,
      paddingHorizontal: 14,
      borderRadius: RADIUS.md,
      backgroundColor: colors.accent,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
    },
    boughtPressed: {
      backgroundColor: colors.accentHover,
    },
    boughtText: {
      color: colors.white,
      fontSize: 14,
      fontWeight: "700",
    },
  });
}
