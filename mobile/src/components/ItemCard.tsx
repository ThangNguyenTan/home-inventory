import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { getItemStatus } from "../domain/stock";
import type { HouseholdItem, StockStatus } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatLocalizedQuantity,
  getLocalizedItemName,
  getLocalizedStatusLabel,
} from "../i18n/translations";
import { COLORS, RADIUS } from "../theme/tokens";
import { EditIcon, HouseholdIcon, MinusIcon, PlusIcon } from "./HouseholdIcons";

const LEVEL_VALUES: StockStatus[] = ["plenty", "low", "out"];

function getStatusColors(status: StockStatus) {
  switch (status) {
    case "plenty":
      return {
        bg: COLORS.plentyBg,
        border: COLORS.plentyBorder,
        activeBorder: COLORS.plentyDot,
        ink: COLORS.plentyInk,
        dot: COLORS.plentyDot,
      };
    case "low":
      return {
        bg: COLORS.lowBg,
        border: COLORS.lowBorder,
        activeBorder: COLORS.lowDot,
        ink: COLORS.lowInk,
        dot: COLORS.lowDot,
      };
    case "out":
      return {
        bg: COLORS.outBg,
        border: COLORS.outBorder,
        activeBorder: COLORS.outDot,
        ink: COLORS.outInk,
        dot: COLORS.outDot,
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
  const status = getItemStatus(item);
  const colors = getStatusColors(status);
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
                { backgroundColor: colors.bg, borderColor: colors.border },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: colors.dot }]} />
              <Text style={[styles.badgeText, { color: colors.ink }]}>
                {getLocalizedStatusLabel(status, locale)}
              </Text>
            </View>
            {showRoom ? (
              <Text style={styles.roomText} numberOfLines={1}>
                {roomName}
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
            <EditIcon size={16} color={COLORS.ink} />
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
              <MinusIcon size={20} color={COLORS.ink} />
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
              <PlusIcon size={20} color={COLORS.ink} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.levelRow}>
            {LEVEL_VALUES.map((value) => {
              const isActive = item.levelStatus === value;
              const optionColors = getStatusColors(value);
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.ink,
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
    color: COLORS.inkMuted,
  },
  editBtn: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  editPressed: {
    backgroundColor: COLORS.accentSoft,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.ink,
  },
  controlsWrap: {
    marginTop: 12,
  },
  stepperBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 5,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepPressed: {
    backgroundColor: COLORS.accentSoft,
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
    color: COLORS.ink,
    fontVariant: ["tabular-nums"],
  },
  countHint: {
    fontSize: 11,
    fontWeight: "500",
    color: COLORS.inkMuted,
  },
  levelRow: {
    flexDirection: "row",
    gap: 8,
  },
  levelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.inkMuted,
  },
});
