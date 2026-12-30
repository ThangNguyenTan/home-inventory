import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import type { SyncConfig } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { CheckIcon, CloseIcon, CopyIcon } from "./HouseholdIcons";
import { QrMatrix } from "./QrMatrix";

interface ShareSyncModalProps {
  visible: boolean;
  syncConfig: SyncConfig | null;
  onClose: () => void;
  onConnectLink: (rawLink: string) => Promise<void>;
  onDisconnectSync: () => Promise<void>;
}

export function ShareSyncModal({
  visible,
  syncConfig,
  onClose,
  onConnectLink,
  onDisconnectSync,
}: ShareSyncModalProps) {
  const { t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [linkInput, setLinkInput] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shareUrl = syncConfig
    ? `${syncConfig.serverUrl}/h/${encodeURIComponent(syncConfig.token)}`
    : "";

  async function handleCopy() {
    if (!shareUrl) return;
    await Clipboard.setStringAsync(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleShare() {
    if (!shareUrl) return;
    await Share.share({ message: shareUrl });
  }

  async function handleConnect() {
    setError(null);
    setConnecting(true);
    try {
      await onConnectLink(linkInput);
      setLinkInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.joinErrorReach);
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    await onDisconnectSync();
    setConfirmDisconnect(false);
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{t.shareTitle}</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.close}
            style={styles.closeBtn}
          >
            <CloseIcon size={20} color={colors.ink} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.statusBadge,
              syncConfig ? styles.badgeSynced : styles.badgeLocal,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: syncConfig ? colors.plentyDot : colors.accent },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: syncConfig ? colors.plentyInk : colors.ink },
              ]}
            >
              {syncConfig ? t.modeSyncedBadge : t.modeLocalBadge}
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {syncConfig ? (
            <View style={styles.syncedSection}>
              <View style={styles.qrCard}>
                <QrMatrix value={shareUrl} size={196} />
              </View>

              <Text style={styles.instructions}>{t.shareStep1}</Text>
              <Text style={styles.instructions}>{t.shareStep2}</Text>

              <View style={styles.urlBox}>
                <Text style={styles.urlText} selectable>
                  {shareUrl}
                </Text>
              </View>

              <Pressable
                onPress={() => void handleCopy()}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed ? styles.primaryPressed : null,
                ]}
              >
                {copied ? (
                  <CheckIcon size={18} color={colors.white} />
                ) : (
                  <CopyIcon size={18} color={colors.white} />
                )}
                <Text style={styles.primaryBtnText}>
                  {copied ? t.privateLinkCopied : t.copyPrivateLink}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleShare()}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>{t.shareLinkButton}</Text>
              </Pressable>

              {!confirmDisconnect ? (
                <Pressable
                  onPress={() => setConfirmDisconnect(true)}
                  style={styles.subtleBtn}
                >
                  <Text style={styles.subtleBtnText}>{t.disconnectSync}</Text>
                </Pressable>
              ) : (
                <View style={styles.warnBox}>
                  <Text style={styles.warnText}>{t.disconnectWarning}</Text>
                  <View style={styles.warnRow}>
                    <Pressable
                      onPress={() => setConfirmDisconnect(false)}
                      style={styles.cancelBtn}
                    >
                      <Text style={styles.cancelText}>{t.cancel}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void handleDisconnect()}
                      style={styles.confirmBtn}
                    >
                      <Text style={styles.confirmText}>{t.disconnectConfirm}</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.localSection}>
              <Text style={styles.description}>{t.localModeDescription}</Text>

              <View style={styles.connectCard}>
                <Text style={styles.connectTitle}>{t.connectPartnerTitle}</Text>
                <TextInput
                  value={linkInput}
                  onChangeText={setLinkInput}
                  placeholder={t.joinPlaceholder}
                  placeholderTextColor={colors.inkMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.input}
                />
                <Pressable
                  onPress={() => void handleConnect()}
                  disabled={connecting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed ? styles.primaryPressed : null,
                    connecting ? styles.disabled : null,
                  ]}
                >
                  <Text style={styles.primaryBtnText}>
                    {connecting ? t.joinConnecting : t.connectButton}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    gap: 16,
  },
  statusBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  badgeLocal: {
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  badgeSynced: {
    backgroundColor: colors.plentyBg,
    borderColor: colors.plentyBorder,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  errorBox: {
    backgroundColor: colors.outBg,
    borderColor: colors.outBorder,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  errorText: {
    color: colors.outInk,
    fontSize: 13,
    fontWeight: "600",
  },
  syncedSection: {
    alignItems: "center",
    gap: 12,
  },
  qrCard: {
    padding: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  instructions: {
    fontSize: 14,
    color: colors.inkMuted,
    textAlign: "center",
  },
  urlBox: {
    width: "100%",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  urlText: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  primaryBtn: {
    width: "100%",
    minHeight: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryPressed: {
    backgroundColor: colors.accentHover,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "600",
  },
  subtleBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  subtleBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.inkMuted,
  },
  warnBox: {
    width: "100%",
    backgroundColor: colors.outBg,
    borderColor: colors.outBorder,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 10,
  },
  warnText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.outInk,
    textAlign: "center",
  },
  warnRow: {
    flexDirection: "row",
    gap: 8,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelText: {
    color: colors.ink,
    fontWeight: "600",
  },
  confirmBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.outDot,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmText: {
    color: colors.white,
    fontWeight: "700",
  },
  localSection: {
    gap: 16,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkMuted,
  },
  connectCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 12,
  },
  connectTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.ink,
  },
  disabled: {
    opacity: 0.6,
  },
  });
}
