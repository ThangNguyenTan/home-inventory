import React, { useState } from "react";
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
import { COLORS, RADIUS } from "../theme/tokens";
import { HouseholdIcon } from "./HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";

interface AuthScreenProps {
  onAuthenticate: (
    mode: "login" | "register",
    payload: {
      email: string;
      password: string;
      displayName?: string;
      inviteCode?: string;
    },
  ) => Promise<void>;
}

export function AuthScreen({ onAuthenticate }: AuthScreenProps) {
  const { locale, t } = useLocale();
  const isVi = locale === "vi";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setBusy(true);
    try {
      await onAuthenticate(mode, {
        email: email.trim(),
        password,
        displayName: mode === "register" ? displayName.trim() : undefined,
        inviteCode:
          mode === "register" && inviteCode.trim()
            ? inviteCode.trim().toUpperCase()
            : undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isVi
            ? "Chưa kết nối được máy chủ."
            : "Could not reach server.",
      );
    } finally {
      setBusy(false);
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
                <Text style={styles.badgeText}>
                  {isVi ? "Đồng bộ web và điện thoại" : "Synced with web app"}
                </Text>
              </View>
              <LanguageToggle />
            </View>

            <Text style={styles.title}>{t.appName}</Text>
            <Text style={styles.subtitle}>{t.welcomeSubtitle}</Text>

            <View style={styles.previewRow}>
              <View style={styles.previewCard}>
                <HouseholdIcon icon="toothpaste" size={34} />
                <Text style={styles.previewName}>{t.previewToothpaste}</Text>
              </View>
              <View style={styles.previewCard}>
                <HouseholdIcon icon="tissues" size={34} />
                <Text style={styles.previewName}>{t.previewTissues}</Text>
              </View>
              <View style={styles.previewCard}>
                <HouseholdIcon icon="toothbrush" size={34} />
                <Text style={styles.previewName}>{t.previewBrushes}</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.segment}>
              <Pressable
                onPress={() => {
                  setMode("login");
                  setError(null);
                }}
                style={[
                  styles.segBtn,
                  mode === "login" ? styles.segBtnActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    mode === "login" ? styles.segTextActive : null,
                  ]}
                >
                  {isVi ? "Đăng nhập" : "Sign In"}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMode("register");
                  setError(null);
                }}
                style={[
                  styles.segBtn,
                  mode === "register" ? styles.segBtnActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.segText,
                    mode === "register" ? styles.segTextActive : null,
                  ]}
                >
                  {isVi ? "Tạo tài khoản" : "Create Account"}
                </Text>
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {mode === "register" ? (
              <View style={styles.field}>
                <Text style={styles.label}>{isVi ? "Tên của bạn" : "Your name"}</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder={isVi ? "Ví dụ: Minh" : "Your name"}
                  placeholderTextColor={COLORS.inkMuted}
                  style={styles.input}
                />
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                placeholderTextColor={COLORS.inkMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                autoCorrect={false}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{isVi ? "Mật khẩu" : "Password"}</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={isVi ? "Tối thiểu 6 ký tự" : "At least 6 characters"}
                placeholderTextColor={COLORS.inkMuted}
                secureTextEntry
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            {mode === "register" ? (
              <View style={styles.field}>
                <Text style={styles.label}>
                  {isVi ? "Mã mời (nếu có)" : "Invite code (optional)"}
                </Text>
                <TextInput
                  value={inviteCode}
                  onChangeText={(v) => setInviteCode(v.toUpperCase())}
                  placeholder="ABCD-EFGH"
                  placeholderTextColor={COLORS.inkMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={styles.input}
                />
              </View>
            ) : null}

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={busy}
              style={({ pressed }) => [
                styles.submitBtn,
                pressed ? styles.submitPressed : null,
                busy ? styles.disabled : null,
              ]}
            >
              <Text style={styles.submitText}>
                {busy
                  ? isVi
                    ? "Đang xử lý..."
                    : "Please wait..."
                  : mode === "login"
                    ? isVi
                      ? "Đăng nhập"
                      : "Sign In"
                    : isVi
                      ? "Tạo tài khoản"
                      : "Create Account"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: COLORS.canvas },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 20,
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
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.plentyDot,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  title: {
    marginTop: 22,
    fontSize: 36,
    fontWeight: "700",
    color: COLORS.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.inkMuted,
  },
  previewRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 8,
  },
  previewCard: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 6,
  },
  previewName: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.ink,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    gap: 12,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  segBtnActive: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  segTextActive: {
    color: COLORS.ink,
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: COLORS.outBg,
    borderWidth: 1,
    borderColor: COLORS.outBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    color: COLORS.outInk,
    fontSize: 13,
    fontWeight: "600",
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.ink,
  },
  submitBtn: {
    marginTop: 4,
    minHeight: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  submitPressed: {
    backgroundColor: COLORS.accentHover,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.6,
  },
});
