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
import { useLocale } from "../i18n/LocaleContext";
import type {
  HouseholdMemberInfo,
  HouseholdSummary,
  InvitationInfo,
  MemberRole,
  UserPublic,
} from "../store/useAuthHouseholdStore";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { CheckIcon, CloseIcon, CopyIcon, TrashIcon } from "./HouseholdIcons";
import { QrMatrix } from "./QrMatrix";

interface MembersInviteModalProps {
  visible: boolean;
  apiBase: string;
  user: UserPublic;
  role: MemberRole;
  activeHomeId: string;
  homeName: string;
  households: HouseholdSummary[];
  members: HouseholdMemberInfo[];
  invitations: InvitationInfo[];
  onClose: () => void;
  onCreateInvite: (email: string, role: MemberRole) => Promise<InvitationInfo>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onAcceptInvite: (code: string) => Promise<void>;
  onUpdateMemberRole: (userId: string, role: MemberRole) => Promise<void>;
  onRemoveMember: (userId: string) => Promise<void>;
  onSelectHome: (homeId: string) => Promise<void>;
  onCreateHome: (name: string) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function MembersInviteModal({
  visible,
  apiBase,
  user,
  role,
  activeHomeId,
  homeName,
  households,
  members,
  invitations,
  onClose,
  onCreateInvite,
  onRevokeInvite,
  onAcceptInvite,
  onUpdateMemberRole,
  onRemoveMember,
  onSelectHome,
  onCreateHome,
  onLogout,
}: MembersInviteModalProps) {
  const { locale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isVi = locale === "vi";

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [latestInvite, setLatestInvite] = useState<InvitationInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const [joinCode, setJoinCode] = useState("");
  const [showNewHome, setShowNewHome] = useState(false);
  const [newHomeName, setNewHomeName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeInvite = latestInvite ?? invitations[0] ?? null;
  const inviteUrl = activeInvite
    ? `${apiBase}/invite/${activeInvite.code}`
    : "";

  async function handleCreateInvite() {
    setError(null);
    setBusy(true);
    try {
      const created = await onCreateInvite(inviteEmail, inviteRole);
      setLatestInvite(created);
      setInviteEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create invite.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!inviteUrl) return;
    await Clipboard.setStringAsync(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleJoin() {
    if (!joinCode.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onAcceptInvite(joinCode);
      setJoinCode("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join.");
    } finally {
      setBusy(false);
    }
  }

  async function handleNewHome() {
    if (!newHomeName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await onCreateHome(newHomeName);
      setNewHomeName("");
      setShowNewHome(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create home.");
    } finally {
      setBusy(false);
    }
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
          <View>
            <Text style={styles.title}>
              {isVi ? "Người nhà & Mời thêm" : "People & Invites"}
            </Text>
            <Text style={styles.subtitle}>
              {user.displayName} ({user.email})
            </Text>
          </View>
          <Pressable
            onPress={onClose}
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
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>
                {homeName} ({members.length})
              </Text>
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>
                  {role === "owner"
                    ? isVi
                      ? "Chủ nhà"
                      : "Owner"
                    : isVi
                      ? "Thành viên"
                      : "Member"}
                </Text>
              </View>
            </View>

            {members.map((m) => (
              <View key={m.userId} style={styles.memberRow}>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName} numberOfLines={1}>
                    {m.displayName}
                    {m.userId === user.id ? (isVi ? " (bạn)" : " (you)") : ""}
                  </Text>
                  <Text style={styles.memberEmail} numberOfLines={1}>
                    {m.email}
                  </Text>
                </View>
                {role === "owner" && m.userId !== user.id ? (
                  <View style={styles.memberActions}>
                    <Pressable
                      onPress={() => {
                        setError(null);
                        void onUpdateMemberRole(
                          m.userId,
                          m.role === "owner" ? "member" : "owner",
                        ).catch((err) =>
                          setError(err instanceof Error ? err.message : "Could not change role."),
                        );
                      }}
                      style={styles.smallBtn}
                    >
                      <Text style={styles.smallBtnText}>
                        {m.role === "owner"
                          ? isVi
                            ? "Chủ nhà"
                            : "Owner"
                          : isVi
                            ? "Thành viên"
                            : "Member"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setError(null);
                        void onRemoveMember(m.userId).catch((err) =>
                          setError(err instanceof Error ? err.message : "Could not remove member."),
                        );
                      }}
                      style={styles.iconBtn}
                    >
                      <TrashIcon size={16} color={colors.outInk} />
                    </Pressable>
                  </View>
                ) : (
                  <Text style={styles.roleStatic}>
                    {m.role === "owner"
                      ? isVi
                        ? "Chủ nhà"
                        : "Owner"
                      : isVi
                        ? "Thành viên"
                        : "Member"}
                  </Text>
                )}
              </View>
            ))}
          </View>

          {role === "owner" ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {isVi ? "Mời tài khoản khác" : "Invite another account"}
              </Text>
              <TextInput
                value={inviteEmail}
                onChangeText={setInviteEmail}
                placeholder={
                  isVi ? "Email người nhận (tùy chọn)" : "Partner email (optional)"
                }
                placeholderTextColor={colors.inkMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
              <View style={styles.roleToggleRow}>
                <Pressable
                  onPress={() => setInviteRole("member")}
                  style={[
                    styles.roleOpt,
                    inviteRole === "member" ? styles.roleOptActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.roleOptText,
                      inviteRole === "member" ? styles.roleOptTextActive : null,
                    ]}
                  >
                    {isVi ? "Thành viên" : "Member"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setInviteRole("owner")}
                  style={[
                    styles.roleOpt,
                    inviteRole === "owner" ? styles.roleOptActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.roleOptText,
                      inviteRole === "owner" ? styles.roleOptTextActive : null,
                    ]}
                  >
                    {isVi ? "Chủ nhà" : "Owner"}
                  </Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => void handleCreateInvite()}
                disabled={busy}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryText}>
                  {isVi ? "Tạo mã mời" : "Create Invite Code"}
                </Text>
              </Pressable>

              {activeInvite ? (
                <View style={styles.qrSection}>
                  <View style={styles.qrWrap}>
                    <QrMatrix value={inviteUrl} size={172} />
                  </View>
                  <Text style={styles.codeText}>{activeInvite.code}</Text>
                  <View style={styles.shareBtnRow}>
                    <Pressable onPress={() => void handleCopy()} style={styles.darkBtn}>
                      {copied ? (
                        <CheckIcon size={16} color={colors.white} />
                      ) : (
                        <CopyIcon size={16} color={colors.white} />
                      )}
                      <Text style={styles.darkBtnText}>
                        {copied
                          ? isVi
                            ? "Đã chép"
                            : "Copied"
                          : isVi
                            ? "Chép link"
                            : "Copy Link"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void Share.share({ message: inviteUrl })}
                      style={styles.outlineBtn}
                    >
                      <Text style={styles.outlineBtnText}>
                        {isVi ? "Gửi link" : "Share"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {invitations.map((inv) => (
                <View key={inv.id} style={styles.invRow}>
                  <Text style={styles.invMeta}>
                    {inv.code}
                    {inv.invitedEmail ? ` (${inv.invitedEmail})` : ""}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setError(null);
                      void onRevokeInvite(inv.id).catch((err) =>
                        setError(err instanceof Error ? err.message : "Could not revoke invite."),
                      );
                    }}
                  >
                    <Text style={styles.revokeText}>
                      {isVi ? "Hủy" : "Revoke"}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isVi ? "Tham gia bằng mã mời" : "Join with invite code"}
            </Text>
            <View style={styles.inlineRow}>
              <TextInput
                value={joinCode}
                onChangeText={(v) => setJoinCode(v.toUpperCase())}
                placeholder="ABCD-EFGH"
                placeholderTextColor={colors.inkMuted}
                autoCapitalize="characters"
                style={[styles.input, styles.flex]}
              />
              <Pressable onPress={() => void handleJoin()} style={styles.darkBtn}>
                <Text style={styles.darkBtnText}>{isVi ? "Vào" : "Join"}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>
                {isVi ? "Danh sách của bạn" : "Your homes"}
              </Text>
              <Pressable onPress={() => setShowNewHome((p) => !p)}>
                <Text style={styles.accentLink}>
                  {isVi ? "+ Nhà mới" : "+ New Home"}
                </Text>
              </Pressable>
            </View>
            {showNewHome ? (
              <View style={styles.inlineRow}>
                <TextInput
                  value={newHomeName}
                  onChangeText={setNewHomeName}
                  placeholder={isVi ? "Tên nhà mới" : "Home name"}
                  placeholderTextColor={colors.inkMuted}
                  style={[styles.input, styles.flex]}
                />
                <Pressable onPress={() => void handleNewHome()} style={styles.primarySmall}>
                  <Text style={styles.primaryText}>{t.add}</Text>
                </Pressable>
              </View>
            ) : null}
            <View style={styles.homesWrap}>
              {households.map((h) => (
                <Pressable
                  key={h.id}
                  onPress={() => {
                    void onSelectHome(h.id);
                    onClose();
                  }}
                  style={[
                    styles.homeChip,
                    h.id === activeHomeId ? styles.homeChipActive : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.homeChipText,
                      h.id === activeHomeId ? styles.homeChipTextActive : null,
                    ]}
                  >
                    {h.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            onPress={() => {
              onClose();
              void onLogout();
            }}
            style={styles.logoutBtn}
          >
            <Text style={styles.logoutText}>
              {isVi ? "Đăng xuất" : "Sign Out"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.canvas },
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
  title: { fontSize: 21, fontWeight: "700", color: colors.ink },
  subtitle: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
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
    paddingTop: 16,
    paddingBottom: 40,
    gap: 14,
  },
  errorBox: {
    backgroundColor: colors.outBg,
    borderWidth: 1,
    borderColor: colors.outBorder,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  errorText: { color: colors.outInk, fontSize: 13, fontWeight: "600" },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  rolePill: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  rolePillText: { fontSize: 11, fontWeight: "700", color: colors.accent },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  memberInfo: { flex: 1, minWidth: 0 },
  memberName: { fontSize: 14, fontWeight: "600", color: colors.ink },
  memberEmail: { fontSize: 12, color: colors.inkMuted },
  memberActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  smallBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  smallBtnText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  roleStatic: { fontSize: 12, fontWeight: "600", color: colors.inkMuted },
  input: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  roleToggleRow: { flexDirection: "row", gap: 8 },
  roleOpt: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.canvas,
    alignItems: "center",
    justifyContent: "center",
  },
  roleOptActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  roleOptText: { fontSize: 13, fontWeight: "600", color: colors.inkMuted },
  roleOptTextActive: { color: colors.inkInverse },
  primaryBtn: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  primarySmall: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  qrSection: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: "center",
    gap: 10,
  },
  qrWrap: {
    padding: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.md,
  },
  codeText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: 2,
  },
  shareBtnRow: { flexDirection: "row", gap: 8, width: "100%" },
  darkBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: colors.ink,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  darkBtnText: { color: colors.inkInverse, fontSize: 13, fontWeight: "700" },
  outlineBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: { color: colors.ink, fontSize: 13, fontWeight: "700" },
  invRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
  },
  invMeta: { fontSize: 12, color: colors.inkMuted, fontWeight: "600" },
  revokeText: { fontSize: 12, color: colors.outInk, fontWeight: "700" },
  inlineRow: { flexDirection: "row", gap: 8 },
  accentLink: { fontSize: 12, fontWeight: "700", color: colors.accent },
  homesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  homeChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  homeChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  homeChipText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  homeChipTextActive: { color: colors.inkInverse },
  logoutBtn: {
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  logoutText: { color: colors.outInk, fontSize: 14, fontWeight: "700" },
  });
}
