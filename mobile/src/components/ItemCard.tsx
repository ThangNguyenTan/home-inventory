import React, { useMemo } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { formatRelativeTime, getItemStatus } from "../domain/stock";
import type { HouseholdItem, StockStatus } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatLocalizedQuantity,
  getLocalizedItemName,
  getLocalizedStatusLabel,
} from "../i18n/translations";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { EditIcon, HouseholdIcon, MinusIcon, PlusIcon } from "./HouseholdIcons";

const LEVEL_VALUES: StockStatus[] = ["plenty", "low", "out"];

function getStatusColors(status: StockStatus, colors: ThemeColors) {
  switch (status) {
    case "plenty":
      return {
        bg: colors.plentyBg,
        border: colors.plentyBorder,
        activeBorder: colors.plentyDot,
        ink: colors.plentyInk,
        dot: colors.plentyDot,
      };
    case "low":
      return {
        bg: colors.lowBg,
        border: colors.lowBorder,
        activeBorder: colors.lowDot,
        ink: colors.lowInk,
        dot: colors.lowDot,
      };
    case "out":
      return {
        bg: colors.outBg,
        border: colors.outBorder,
        activeBorder: colors.outDot,
        ink: colors.outInk,
        dot: colors.outDot,
      };
  }
}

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

export const ItemCard = React.memo(function ItemCard({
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
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const status = getItemStatus(item);
  const statusColors = getStatusColors(status, colors);
  const displayName = getLocalizedItemName(item, locale);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.thumb}>
          {item.photoDataUrl ? (
            <Image
              source={{ uri: item.photoDataUrl }}
              style={styles.photo}
              accessibilityLabel={displayName}
            />
          ) : (
            <HouseholdIcon icon={item.icon} size={38} />
          )}
        </View>

        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {displayName}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: statusColors.bg, borderColor: statusColors.border },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: statusColors.dot }]} />
              <Text style={[styles.badgeText, { color: statusColors.ink }]}>
                {getLocalizedStatusLabel(status, locale)}
              </Text>
            </View>
            {showRoom ? (
              <Text style={styles.roomText} numberOfLines={1}>
                {roomName}
              </Text>
            ) : null}
            {item.updatedByName ? (
              <Text style={styles.updatedByText} numberOfLines={1}>
                {item.updatedByName} · {formatRelativeTime(item.updatedAt, locale)}
              </Text>
            ) : null}
          </View>
        </View>

        {organizeMode ? (
          <Pressable
            onPress={() => onEdit(item)}
            accessibilityRole="button"
            accessibilityLabel={`${t.edit} ${displayName}`}
            style={({ pressed }) => [
              styles.editBtn,
              pressed ? styles.editPressed : null,
            ]}
          >
            <EditIcon size={16} color={colors.ink} />
            <Text style={styles.editBtnText}>{t.edit}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.controlsWrap}>
        {item.trackingMode === "count" ? (
          <View style={styles.stepperBar}>
            <Pressable
              onPress={() => onDecrement(item)}
              disabled={item.quantity <= 0}
              accessibilityRole="button"
              accessibilityLabel={`-1 ${displayName}`}
              style={({ pressed }) => [
                styles.stepBtn,
                item.quantity <= 0 ? styles.stepDisabled : null,
                pressed && item.quantity > 0 ? styles.stepPressed : null,
              ]}
            >
              <MinusIcon size={20} color={colors.ink} />
            </Pressable>

            <View style={styles.countCenter}>
              <Text style={styles.countValue}>
                {formatLocalizedQuantity(item, locale)}
              </Text>
              <Text style={styles.countHint}>{t.leftAtHome}</Text>
            </View>

            <Pressable
              onPress={() => onIncrement(item)}
              accessibilityRole="button"
              accessibilityLabel={`+1 ${displayName}`}
              style={({ pressed }) => [
                styles.stepBtn,
                pressed ? styles.stepPressed : null,
              ]}
            >
              <PlusIcon size={20} color={colors.ink} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.levelRow}>
            {LEVEL_VALUES.map((value) => {
              const isActive = item.levelStatus === value;
              const optionColors = getStatusColors(value, colors);
              return (
                <Pressable
                  key={value}
                  onPress={() => onSetLevel(item, value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={({ pressed }) => [
                    styles.levelBtn,
                    isActive
                      ? {
                          backgroundColor: optionColors.bg,
                          borderColor: optionColors.activeBorder,
                        }
                      : null,
                    pressed ? styles.levelPressed : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.levelBtnText,
                      isActive ? { color: optionColors.ink, fontWeight: "700" } : null,
                    ]}
                    numberOfLines={1}
                  >
                    {getLocalizedStatusLabel(value, locale)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
});

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    thumb: {
      width: 56,
      height: 56,
      borderRadius: RADIUS.md,
      backgroundColor: colors.iconTile,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    photo: {
      width: 56,
      height: 56,
    },
    info: {
      flex: 1,
      minWidth: 0,
    },
    name: {
      fontSize: 17,
      fontWeight: "600",
      color: colors.ink,
    },
    metaRow: {
      marginTop: 5,
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 8,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
    },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    badgeText: {
      fontSize: 12,
      fontWeight: "600",
    },
    roomText: {
      fontSize: 12,
      fontWeight: "500",
      color: colors.inkMuted,
    },
    updatedByText: {
      fontSize: 11,
      fontWeight: "500",
      color: colors.inkMuted,
    },
    editBtn: {
      minHeight: 48,
      minWidth: 48,
      paddingHorizontal: 12,
      borderRadius: RADIUS.md,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
    },
    editPressed: {
      backgroundColor: colors.accentSoft,
    },
    editBtnText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.ink,
    },
    controlsWrap: {
      marginTop: 12,
    },
    stepperBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.canvas,
      borderRadius: RADIUS.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 5,
    },
    stepBtn: {
      width: 48,
      height: 48,
      borderRadius: RADIUS.sm,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    stepPressed: {
      backgroundColor: colors.accentSoft,
    },
    stepDisabled: {
      opacity: 0.35,
    },
    countCenter: {
      alignItems: "center",
    },
    countValue: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.ink,
      fontVariant: ["tabular-nums"],
    },
    countHint: {
      fontSize: 11,
      fontWeight: "500",
      color: colors.inkMuted,
    },
    levelRow: {
      flexDirection: "row",
      gap: 8,
    },
    levelBtn: {
      flex: 1,
      minHeight: 48,
      borderRadius: RADIUS.md,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 6,
    },
    levelPressed: {
      opacity: 0.85,
    },
    levelBtnText: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.inkMuted,
    },
  });
}
