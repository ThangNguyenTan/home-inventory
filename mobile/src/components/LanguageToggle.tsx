import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";

export function LanguageToggle() {
  const { locale, toggleLocale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Pressable
      onPress={toggleLocale}
      accessibilityRole="button"
      accessibilityLabel={t.switchLanguageAria}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
    >
      <Text style={[styles.label, locale === "en" ? styles.active : styles.inactive]}>
        EN
      </Text>
      <Text style={styles.slash}>/</Text>
      <Text style={[styles.label, locale === "vi" ? styles.active : styles.inactive]}>
        VI
      </Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    button: {
      minHeight: 44,
      paddingHorizontal: 10,
      borderRadius: RADIUS.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
    },
    pressed: {
      backgroundColor: colors.accentSoft,
    },
    label: {
      fontSize: 12,
    },
    active: {
      fontWeight: "700",
      color: colors.ink,
    },
    inactive: {
      fontWeight: "500",
      color: colors.inkMuted,
    },
    slash: {
      fontSize: 12,
      color: colors.borderStrong,
    },
  });
}
