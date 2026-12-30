import React, { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  ICON_IDS,
  type CreateItemInput,
  type HouseholdItem,
  type IconId,
  type Room,
  type StockStatus,
  type TrackingMode,
  type UpdateItemInput,
} from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedRoomName,
  getLocalizedStatusLabel,
  ICON_LABELS_BY_LOCALE,
} from "../i18n/translations";
import { COLORS, RADIUS } from "../theme/tokens";
import {
  CameraIcon,
  CloseIcon,
  HouseholdIcon,
  PlusIcon,
  TrashIcon,
} from "./HouseholdIcons";

interface ItemEditorModalProps {
  visible: boolean;
  rooms: Room[];
  editingItem: HouseholdItem | null;
  defaultRoomId: string;
  onClose: () => void;
  onCreate: (input: CreateItemInput) => Promise<void>;
  onUpdate: (itemId: string, patch: UpdateItemInput) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
  onAddRoom: (name: string) => Promise<{ rooms: Room[] }>;
}

const LEVEL_VALUES: StockStatus[] = ["plenty", "low", "out"];

export function ItemEditorModal({
  visible,
  rooms,
  editingItem,
  defaultRoomId,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onAddRoom,
}: ItemEditorModalProps) {
  const { locale, t } = useLocale();
  const iconLabels = ICON_LABELS_BY_LOCALE[locale];

  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState(defaultRoomId);
  const [icon, setIcon] = useState<IconId>("toothpaste");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>("count");
  const [quantity, setQuantity] = useState("2");
  const [unitLabel, setUnitLabel] = useState("pack");
  const [lowThreshold, setLowThreshold] = useState("1");
  const [restockTarget, setRestockTarget] = useState("3");
  const [levelStatus, setLevelStatus] = useState<StockStatus>("plenty");

  const [showNewRoom, setShowNewRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (editingItem) {
      setName(getLocalizedItemName(editingItem, locale));
      setRoomId(editingItem.roomId);
      setIcon(editingItem.icon);
      setPhotoDataUrl(editingItem.photoDataUrl);
      setTrackingMode(editingItem.trackingMode);
      setQuantity(String(editingItem.quantity));
      setUnitLabel(editingItem.unitLabel);
      setLowThreshold(String(editingItem.lowThreshold));
      setRestockTarget(String(editingItem.restockTarget));
      setLevelStatus(editingItem.levelStatus);
    } else {
      setName("");
      setRoomId(defaultRoomId || rooms[0]?.id || "bathroom");
      setIcon("toothpaste");
      setPhotoDataUrl(undefined);
      setTrackingMode("count");
      setQuantity("2");
      setUnitLabel(locale === "vi" ? "gói" : "pack");
      setLowThreshold("1");
      setRestockTarget("3");
      setLevelStatus("plenty");
    }
    setShowNewRoom(false);
    setNewRoomName("");
    setConfirmDelete(false);
    setError(null);
  }, [defaultRoomId, editingItem, locale, rooms, visible]);

  async function handlePickPhoto(fromCamera: boolean) {
    try {
      setError(null);
      const permission = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError(t.photoPermissionError);
        return;
      }
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.25,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.25,
            base64: true,
          });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (asset.base64) {
        setPhotoDataUrl(`data:image/jpeg;base64,${asset.base64}`);
      } else {
        setPhotoDataUrl(asset.uri);
      }
    } catch {
      setError(t.photoPermissionError);
    }
  }

  async function handleAddRoomClick() {
    const trimmed = newRoomName.trim();
    if (!trimmed) {
      setError(t.roomNameRequired);
      return;
    }
    setError(null);
    try {
      const updated = await onAddRoom(trimmed);
      const added = updated.rooms.find(
        (r) => r.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (added) {
        setRoomId(added.id);
      }
      setNewRoomName("");
      setShowNewRoom(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.roomNameRequired);
    }
  }

  async function handleSave() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(t.itemNameRequired);
      return;
    }
    const parsedQty = Math.max(0, parseInt(quantity, 10) || 0);
    const parsedLow = Math.max(0, parseInt(lowThreshold, 10) || 0);
    const parsedTarget = Math.max(1, parseInt(restockTarget, 10) || 1);
    const defaultUnit = locale === "vi" ? "gói" : "pack";

    setSaving(true);
    setError(null);
    try {
      if (editingItem) {
        await onUpdate(editingItem.id, {
          name: trimmedName,
          roomId,
          icon,
          photoDataUrl: photoDataUrl ?? null,
          trackingMode,
          quantity: parsedQty,
          unitLabel: unitLabel.trim() || defaultUnit,
          lowThreshold: parsedLow,
          restockTarget: parsedTarget,
          levelStatus,
        });
      } else {
        await onCreate({
          name: trimmedName,
          roomId,
          icon,
          photoDataUrl,
          trackingMode,
          quantity: parsedQty,
          unitLabel: unitLabel.trim() || defaultUnit,
          lowThreshold: parsedLow,
          restockTarget: parsedTarget,
          levelStatus,
        });
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === "vi"
            ? "Chưa lưu được món này."
            : "Could not save item.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!editingItem) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingItem.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : locale === "vi"
            ? "Chưa xóa được món này."
            : "Could not remove item.",
      );
    } finally {
      setSaving(false);
    }
  }

  const editingName = editingItem ? getLocalizedItemName(editingItem, locale) : "";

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
          <Text style={styles.title}>
            {editingItem ? t.editorTitleEdit : t.editorTitleAdd}
          </Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.close}
            style={styles.closeBtn}
          >
            <CloseIcon size={20} color={COLORS.ink} />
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

          <View style={styles.field}>
            <Text style={styles.label}>{t.itemNameLabel}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.itemNamePlaceholder}
              placeholderTextColor={COLORS.inkMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.rowBetween}>
              <Text style={styles.label}>{t.roomLabel}</Text>
              <Pressable
                onPress={() => setShowNewRoom((prev) => !prev)}
                style={styles.inlineAction}
              >
                <PlusIcon size={15} color={COLORS.accent} />
                <Text style={styles.inlineActionText}>{t.newRoom}</Text>
              </Pressable>
            </View>
            <View style={styles.wrapRow}>
              {rooms.map((room) => {
                const selected = room.id === roomId;
                return (
                  <Pressable
                    key={room.id}
                    onPress={() => setRoomId(room.id)}
                    style={[
                      styles.chip,
                      selected ? styles.chipSelected : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        selected ? styles.chipTextSelected : null,
                      ]}
                    >
                      {getLocalizedRoomName(room, locale)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {showNewRoom ? (
              <View style={styles.newRoomRow}>
                <TextInput
                  value={newRoomName}
                  onChangeText={setNewRoomName}
                  placeholder={t.roomNamePlaceholder}
                  placeholderTextColor={COLORS.inkMuted}
                  style={[styles.input, styles.flex]}
                />
                <Pressable
                  onPress={() => void handleAddRoomClick()}
                  style={styles.darkBtn}
                >
                  <Text style={styles.darkBtnText}>{t.add}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t.pictureLabel}</Text>
            <View style={styles.photoRow}>
              <View style={styles.previewThumb}>
                {photoDataUrl ? (
                  <Image source={{ uri: photoDataUrl }} style={styles.previewImg} />
                ) : (
                  <HouseholdIcon icon={icon} size={38} />
                )}
              </View>
              <View style={styles.photoButtons}>
                <Pressable
                  onPress={() => void handlePickPhoto(true)}
                  style={styles.photoBtn}
                >
                  <CameraIcon size={16} color={COLORS.ink} />
                  <Text style={styles.photoBtnText}>{t.takePhoto}</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handlePickPhoto(false)}
                  style={styles.photoBtn}
                >
                  <Text style={styles.photoBtnText}>{t.pickPhoto}</Text>
                </Pressable>
                {photoDataUrl ? (
                  <Pressable
                    onPress={() => setPhotoDataUrl(undefined)}
                    style={styles.resetPhotoBtn}
                  >
                    <Text style={styles.resetPhotoText}>{t.useIcon}</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={styles.iconGrid}>
              {ICON_IDS.map((iconId) => {
                const selected = !photoDataUrl && icon === iconId;
                return (
                  <Pressable
                    key={iconId}
                    onPress={() => {
                      setIcon(iconId);
                      setPhotoDataUrl(undefined);
                    }}
                    style={[
                      styles.iconTile,
                      selected ? styles.iconTileSelected : null,
                    ]}
                  >
                    <HouseholdIcon icon={iconId} size={28} />
                    <Text style={styles.iconLabel} numberOfLines={1}>
                      {iconLabels[iconId]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{t.trackingLabel}</Text>
            <View style={styles.modeRow}>
              <Pressable
                onPress={() => setTrackingMode("count")}
                style={[
                  styles.modeBtn,
                  trackingMode === "count" ? styles.modeBtnActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    trackingMode === "count" ? styles.modeBtnTextActive : null,
                  ]}
                >
                  {t.trackingCount}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTrackingMode("level")}
                style={[
                  styles.modeBtn,
                  trackingMode === "level" ? styles.modeBtnActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    trackingMode === "level" ? styles.modeBtnTextActive : null,
                  ]}
                >
                  {t.trackingLevel}
                </Text>
              </Pressable>
            </View>

            {trackingMode === "count" ? (
              <View style={styles.countCard}>
                <View style={styles.countGridRow}>
                  <View style={styles.countCell}>
                    <Text style={styles.smallLabel}>{t.leftRightNow}</Text>
                    <TextInput
                      value={quantity}
                      onChangeText={setQuantity}
                      keyboardType="number-pad"
                      style={styles.smallInput}
                    />
                  </View>
                  <View style={styles.countCell}>
                    <Text style={styles.smallLabel}>{t.unitWord}</Text>
                    <TextInput
                      value={unitLabel}
                      onChangeText={setUnitLabel}
                      placeholder={t.unitPlaceholder}
                      placeholderTextColor={COLORS.inkMuted}
                      style={styles.smallInput}
                    />
                  </View>
                </View>
                <View style={styles.countGridRow}>
                  <View style={styles.countCell}>
                    <Text style={styles.smallLabel}>{t.warnAtOrBelow}</Text>
                    <TextInput
                      value={lowThreshold}
                      onChangeText={setLowThreshold}
                      keyboardType="number-pad"
                      style={styles.smallInput}
                    />
                  </View>
                  <View style={styles.countCell}>
                    <Text style={styles.smallLabel}>{t.usualFullAmount}</Text>
                    <TextInput
                      value={restockTarget}
                      onChangeText={setRestockTarget}
                      keyboardType="number-pad"
                      style={styles.smallInput}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.levelRow}>
                {LEVEL_VALUES.map((status) => {
                  const selected = levelStatus === status;
                  const bg =
                    status === "plenty"
                      ? COLORS.plentyBg
                      : status === "low"
                        ? COLORS.lowBg
                        : COLORS.outBg;
                  const border =
                    status === "plenty"
                      ? COLORS.plentyDot
                      : status === "low"
                        ? COLORS.lowDot
                        : COLORS.outDot;
                  const ink =
                    status === "plenty"
                      ? COLORS.plentyInk
                      : status === "low"
                        ? COLORS.lowInk
                        : COLORS.outInk;
                  return (
                    <Pressable
                      key={status}
                      onPress={() => setLevelStatus(status)}
                      style={[
                        styles.levelOption,
                        selected ? { backgroundColor: bg, borderColor: border } : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.levelOptionText,
                          selected ? { color: ink, fontWeight: "700" } : null,
                        ]}
                      >
                        {getLocalizedStatusLabel(status, locale)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <Pressable
            onPress={() => void handleSave()}
            disabled={saving}
            style={({ pressed }) => [
              styles.saveBtn,
              pressed ? styles.saveBtnPressed : null,
              saving ? styles.disabled : null,
            ]}
          >
            <Text style={styles.saveBtnText}>
              {editingItem ? t.saveChanges : t.addToHome}
            </Text>
          </Pressable>

          {editingItem && !confirmDelete ? (
            <Pressable
              onPress={() => setConfirmDelete(true)}
              style={styles.deleteBtn}
            >
              <TrashIcon size={17} color={COLORS.outInk} />
              <Text style={styles.deleteBtnText}>{t.removeItem}</Text>
            </Pressable>
          ) : null}

          {editingItem && confirmDelete ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>
                {formatMessage(t.confirmDeletePrompt, { name: editingName })}
              </Text>
              <View style={styles.confirmRow}>
                <Pressable
                  onPress={() => setConfirmDelete(false)}
                  style={styles.keepBtn}
                >
                  <Text style={styles.keepBtnText}>{t.keepIt}</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleDeleteConfirmed()}
                  disabled={saving}
                  style={styles.confirmDelBtn}
                >
                  <Text style={styles.confirmDelText}>{t.yesRemove}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.ink,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 20,
  },
  errorBox: {
    backgroundColor: COLORS.outBg,
    borderColor: COLORS.outBorder,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  errorText: {
    color: COLORS.outInk,
    fontSize: 13,
    fontWeight: "600",
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.ink,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  inlineAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 6,
  },
  inlineActionText: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.accent,
  },
  input: {
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: COLORS.ink,
  },
  wrapRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  chipSelected: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  chipTextSelected: {
    color: COLORS.white,
  },
  newRoomRow: {
    marginTop: 6,
    flexDirection: "row",
    gap: 8,
  },
  darkBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ink,
    justifyContent: "center",
    alignItems: "center",
  },
  darkBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "600",
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  previewThumb: {
    width: 58,
    height: 58,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  previewImg: {
    width: 58,
    height: 58,
  },
  photoButtons: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  photoBtn: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  photoBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.ink,
  },
  resetPhotoBtn: {
    minHeight: 42,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  resetPhotoText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.outInk,
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  iconTile: {
    width: "22.8%",
    minHeight: 62,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 3,
  },
  iconTileSelected: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  iconLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  modeBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  modeBtnTextActive: {
    color: COLORS.white,
  },
  countCard: {
    marginTop: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
  },
  countGridRow: {
    flexDirection: "row",
    gap: 10,
  },
  countCell: {
    flex: 1,
    gap: 4,
  },
  smallLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  smallInput: {
    minHeight: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.ink,
  },
  levelRow: {
    marginTop: 6,
    flexDirection: "row",
    gap: 8,
  },
  levelOption: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  levelOptionText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkMuted,
  },
  saveBtn: {
    minHeight: 54,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtnPressed: {
    backgroundColor: COLORS.accentHover,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
  deleteBtn: {
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  deleteBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.outInk,
  },
  confirmBox: {
    backgroundColor: COLORS.outBg,
    borderColor: COLORS.outBorder,
    borderWidth: 1,
    borderRadius: RADIUS.lg,
    padding: 14,
    gap: 10,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.outInk,
    textAlign: "center",
  },
  confirmRow: {
    flexDirection: "row",
    gap: 8,
  },
  keepBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  keepBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.ink,
  },
  confirmDelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.outDot,
    justifyContent: "center",
    alignItems: "center",
  },
  confirmDelText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.white,
  },
  disabled: {
    opacity: 0.6,
  },
});
