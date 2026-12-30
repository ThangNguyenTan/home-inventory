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
import Svg, { Path } from "react-native-svg";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { HouseholdIcon } from "./HouseholdIcons";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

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
  onGoogleSignIn: (inviteCode?: string) => Promise<void>;
}

function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

export function AuthScreen({ onAuthenticate, onGoogleSignIn }: AuthScreenProps) {
  const { locale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isVi = locale === "vi";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    setError(null);
    setBusy(true);
    try {
      await onGoogleSignIn(inviteCode.trim() || undefined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isVi
            ? "Đăng nhập Google chưa thành công."
            : "Google sign-in failed.",
      );
    } finally {
      setBusy(false);
    }
  }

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
                  <HouseholdIcon icon="toothpaste" size={32} />
                </View>
                <Text style={styles.previewName}>{t.previewToothpaste}</Text>
              </View>
              <View style={styles.previewCard}>
                <View style={styles.previewIconWrap}>
                  <HouseholdIcon icon="tissues" size={32} />
                </View>
                <Text style={styles.previewName}>{t.previewTissues}</Text>
              </View>
              <View style={styles.previewCard}>
                <View style={styles.previewIconWrap}>
                  <HouseholdIcon icon="toothbrush" size={32} />
                </View>
                <Text style={styles.previewName}>{t.previewBrushes}</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Pressable
              onPress={() => void handleGoogle()}
              disabled={busy}
              style={({ pressed }) => [
                styles.googleBtn,
                pressed ? styles.googlePressed : null,
                busy ? styles.disabled : null,
              ]}
            >
              <GoogleMark />
              <Text style={styles.googleText}>
                {isVi ? "Tiếp tục với Google" : "Continue with Google"}
              </Text>
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>
                {isVi ? "hoặc dùng email" : "or with email"}
              </Text>
              <View style={styles.dividerLine} />
            </View>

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
                  placeholderTextColor={colors.inkMuted}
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
                placeholderTextColor={colors.inkMuted}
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
                placeholderTextColor={colors.inkMuted}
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
                  placeholderTextColor={colors.inkMuted}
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

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    headerToggles: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    previewIconWrap: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.iconTile,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: colors.canvas },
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.plentyDot,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  title: {
    marginTop: 22,
    fontSize: 36,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkMuted,
  },
  previewRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 8,
  },
  previewCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 6,
  },
  previewName: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.ink,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 12,
  },
  googleBtn: {
    minHeight: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googlePressed: {
    backgroundColor: colors.canvas,
  },
  googleText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  segTextActive: {
    color: colors.ink,
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: colors.outBg,
    borderWidth: 1,
    borderColor: colors.outBorder,
    borderRadius: RADIUS.md,
    padding: 10,
  },
  errorText: {
    color: colors.outInk,
    fontSize: 13,
    fontWeight: "600",
  },
  field: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.inkMuted,
  },
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
  },
  submitBtn: {
    marginTop: 4,
    minHeight: 52,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  submitPressed: {
    backgroundColor: colors.accentHover,
  },
  submitText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  disabled: {
    opacity: 0.6,
  },
  });
}
