import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocale } from "../i18n/LocaleContext";
import type { ToastState } from "../store/useHouseholdStore";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";

interface UndoToastProps {
  toast: ToastState | null;
  bottomOffset: number;
  onUndo: () => void;
  onBumpPlusOne: () => void;
}

export function UndoToast({
  toast,
  bottomOffset,
  onUndo,
  onBumpPlusOne,
}: UndoToastProps) {
  const { t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  if (!toast) return null;

  return (
    <View style={[styles.container, { bottom: bottomOffset }]} accessibilityLiveRegion="polite">
      <Text style={styles.message} numberOfLines={1}>
        {toast.message}
      </Text>
      <View style={styles.actions}>
        {toast.canBumpPlusOne ? (
          <Pressable
            onPress={onBumpPlusOne}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.plusOneBtn,
              pressed ? styles.plusOnePressed : null,
            ]}
          >
            <Text style={styles.plusOneText}>+1</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={onUndo}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.undoBtn,
            pressed ? styles.undoPressed : null,
          ]}
        >
          <Text style={styles.btnText}>{t.undo}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      position: "absolute",
      left: 16,
      right: 16,
      backgroundColor: colors.toastBg,
      borderColor: colors.borderStrong,
      borderWidth: 1,
      borderRadius: RADIUS.lg,
      paddingHorizontal: 16,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      shadowColor: "#000000",
      shadowOpacity: 0.24,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
    },
    message: {
      color: colors.toastInk,
      fontSize: 14,
      fontWeight: "600",
      flex: 1,
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    plusOneBtn: {
      minHeight: 40,
      paddingHorizontal: 12,
      borderRadius: RADIUS.md,
      backgroundColor: "rgba(255,255,255,0.18)",
      justifyContent: "center",
      alignItems: "center",
    },
    plusOnePressed: {
      backgroundColor: "rgba(255,255,255,0.3)",
    },
    plusOneText: {
      color: colors.toastInk,
      fontSize: 13,
      fontWeight: "700",
    },
    undoBtn: {
      minHeight: 40,
      paddingHorizontal: 14,
      borderRadius: RADIUS.md,
      backgroundColor: colors.accent,
      justifyContent: "center",
      alignItems: "center",
    },
    undoPressed: {
      backgroundColor: colors.accentHover,
    },
    btnText: {
      color: colors.white,
      fontSize: 13,
      fontWeight: "700",
    },
  });
}
