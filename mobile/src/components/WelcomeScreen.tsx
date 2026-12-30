import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { HouseholdIcon } from "./HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

interface WelcomeScreenProps {
  onCreateLocal: (starterPack: boolean) => void;
  onConnectLink: (rawLink: string) => Promise<void>;
}

export function WelcomeScreen({
  onCreateLocal,
  onConnectLink,
}: WelcomeScreenProps) {
  const { t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [showJoin, setShowJoin] = useState(false);
  const [joinInput, setJoinInput] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConnect() {
    setError(null);
    setConnecting(true);
    try {
      await onConnectLink(joinInput);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.joinErrorReach);
    } finally {
      setConnecting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <View style={styles.topRow}>
              <View style={styles.badge}>
                <View style={styles.badgeDot} />
                <Text style={styles.badgeText}>{t.sharedBadge}</Text>
              </View>
              <View style={styles.headerToggles}>
                <ThemeToggle />
                <LanguageToggle />
              </View>
            </View>

            <Text style={styles.title}>{t.appName}</Text>
            <Text style={styles.subtitle}>{t.welcomeSubtitle}</Text>

            <View style={styles.previewRow}>
              <View style={styles.previewCard}>
                <View style={styles.previewIconWrap}>
                  <HouseholdIcon icon="toothpaste" size={34} />
                </View>
                <Text style={styles.previewName} numberOfLines={2}>
                  {t.previewToothpaste}
                </Text>
                <View style={[styles.statusPill, styles.lowPill]}>
                  <Text style={[styles.statusText, styles.lowText]}>
                    {t.statusLow}
                  </Text>
                </View>
              </View>
              <View style={styles.previewCard}>
                <View style={styles.previewIconWrap}>
                  <HouseholdIcon icon="tissues" size={34} />
                </View>
                <Text style={styles.previewName} numberOfLines={2}>
                  {t.previewTissues}
                </Text>
                <View style={[styles.statusPill, styles.plentyPill]}>
                  <Text style={[styles.statusText, styles.plentyText]}>
                    {t.statusPlenty}
                  </Text>
                </View>
              </View>
              <View style={styles.previewCard}>
                <View style={styles.previewIconWrap}>
                  <HouseholdIcon icon="toothbrush" size={34} />
                </View>
                <Text style={styles.previewName} numberOfLines={2}>
                  {t.previewBrushes}
                </Text>
                <View style={[styles.statusPill, styles.outPill]}>
                  <Text style={[styles.statusText, styles.outText]}>
                    {t.statusOut}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.actions}>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => onCreateLocal(true)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed ? styles.primaryPressed : null,
              ]}
            >
              <Text style={styles.primaryBtnText}>{t.startStarter}</Text>
            </Pressable>

            <Pressable
              onPress={() => onCreateLocal(false)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed ? styles.secondaryPressed : null,
              ]}
            >
              <Text style={styles.secondaryBtnText}>{t.startBlank}</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowJoin((prev) => !prev);
                setError(null);
              }}
              accessibilityRole="button"
              style={styles.linkBtn}
            >
              <Text style={styles.linkBtnText}>
                {showJoin ? t.hideJoin : t.showJoin}
              </Text>
            </Pressable>

            {showJoin ? (
              <View style={styles.joinCard}>
                <Text style={styles.joinHint}>{t.joinHint}</Text>
                <View style={styles.joinRow}>
                  <TextInput
                    value={joinInput}
                    onChangeText={setJoinInput}
                    placeholder={t.joinPlaceholder}
                    placeholderTextColor={colors.inkMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={styles.joinInput}
                  />
                  <Pressable
                    onPress={() => void handleConnect()}
                    disabled={connecting}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.joinSubmitBtn,
                      pressed ? styles.joinSubmitPressed : null,
                      connecting ? styles.disabled : null,
                    ]}
                  >
                    <Text style={styles.joinSubmitText}>
                      {connecting ? t.joinConnecting : t.joinOpen}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    headerToggles: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    previewIconWrap: {
      width: 48,
      height: 48,
      borderRadius: RADIUS.md,
      backgroundColor: colors.iconTile,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 1,
  },
  badgeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  title: {
    marginTop: 24,
    fontSize: 38,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.6,
  },
  subtitle: {
    marginTop: 10,
    fontSize: 16,
    lineHeight: 24,
    color: colors.inkMuted,
  },
  previewRow: {
    marginTop: 28,
    flexDirection: "row",
    gap: 10,
  },
  previewCard: {
    flex: 1,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 8,
  },
  previewName: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    textAlign: "center",
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  plentyPill: {
    backgroundColor: colors.plentyBg,
    borderColor: colors.plentyBorder,
  },
  lowPill: {
    backgroundColor: colors.lowBg,
    borderColor: colors.lowBorder,
  },
  outPill: {
    backgroundColor: colors.outBg,
    borderColor: colors.outBorder,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  plentyText: { color: colors.plentyInk },
  lowText: { color: colors.lowInk },
  outText: { color: colors.outInk },
  actions: {
    marginTop: 32,
    gap: 12,
  },
  errorBox: {
    backgroundColor: colors.outBg,
    borderColor: colors.outBorder,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorText: {
    color: colors.outInk,
    fontSize: 13,
    fontWeight: "600",
  },
  primaryBtn: {
    minHeight: 56,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  primaryPressed: {
    backgroundColor: colors.accentHover,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  secondaryPressed: {
    backgroundColor: colors.accentSoft,
  },
  secondaryBtnText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "600",
  },
  linkBtn: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  linkBtnText: {
    color: colors.inkMuted,
    fontSize: 14,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  joinCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
  },
  joinHint: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  joinRow: {
    flexDirection: "row",
    gap: 8,
  },
  joinInput: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  joinSubmitBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: colors.ink,
    justifyContent: "center",
    alignItems: "center",
  },
  joinSubmitPressed: {
    opacity: 0.85,
  },
  joinSubmitText: {
    color: colors.inkInverse,
    fontSize: 14,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.55,
  },
  });
}
