import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { useLocale } from "../i18n/LocaleContext";
import { COLORS, RADIUS } from "../theme/tokens";

export function LanguageToggle() {
  const { locale, toggleLocale, t } = useLocale();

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

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  pressed: {
    backgroundColor: COLORS.accentSoft,
  },
  label: {
    fontSize: 12,
  },
  active: {
    fontWeight: "700",
    color: COLORS.ink,
  },
  inactive: {
    fontWeight: "500",
    color: COLORS.inkMuted,
  },
  slash: {
    fontSize: 12,
    color: COLORS.borderStrong,
  },
});
