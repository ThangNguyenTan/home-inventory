import React, { useMemo } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { MoonIcon, SunIcon } from "./HouseholdIcons";

export function ThemeToggle() {
  const { isDark, colors, toggleTheme } = useTheme();
  const { t } = useLocale();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityState={{ selected: isDark }}
      accessibilityLabel={isDark ? t.switchToLightAria : t.switchToDarkAria}
      style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}
    >
      {isDark ? (
        <SunIcon size={17} color={colors.ink} />
      ) : (
        <MoonIcon size={17} color={colors.ink} />
      )}
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    button: {
      minHeight: 44,
      minWidth: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    pressed: {
      backgroundColor: colors.accentSoft,
    },
  });
}
