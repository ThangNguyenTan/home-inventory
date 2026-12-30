"use client";

import { useEffect, useRef, useState } from "react";
import { compressImageToDataUrl } from "@/lib/client/imageCompress";
import {
  ICON_IDS,
  SHOP_TAGS,
  type CreateItemInput,
  type HouseholdItem,
  type IconId,
  type Room,
  type ShopTag,
  type StockStatus,
  type TrackingMode,
  type UpdateItemInput,
} from "@/lib/domain/types";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedRoomName,
  getLocalizedStatusLabel,
  ICON_LABELS_BY_LOCALE,
  SHOP_TAG_LABELS_BY_LOCALE,
} from "@/lib/i18n/translations";
import {
  CameraIcon,
  CloseIcon,
  HouseholdIcon,
  PlusIcon,
  TrashIcon,
} from "./icons/HouseholdIcons";

interface ItemEditorSheetProps {
  open: boolean;
  rooms: Room[];
  editingItem: HouseholdItem | null;
  defaultRoomId: string;
  onClose: () => void;
  onCreate: (input: CreateItemInput) => Promise<void>;
  onUpdate: (itemId: string, patch: UpdateItemInput) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
  onAddRoom: (name: string) => Promise<{ rooms: Room[] }>;
}

export function ItemEditorSheet({
  open,
  rooms,
  editingItem,
  defaultRoomId,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onAddRoom,
}: ItemEditorSheetProps) {
  const { locale, t } = useLocale();
  const iconLabels = ICON_LABELS_BY_LOCALE[locale];
  const shopLabels = SHOP_TAG_LABELS_BY_LOCALE[locale];

  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState(defaultRoomId);
  const [icon, setIcon] = useState<IconId>("toothpaste");
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [buyNote, setBuyNote] = useState("");
  const [shopTag, setShopTag] = useState<ShopTag | null>(null);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>("count");
  const [quantity, setQuantity] = useState(2);
  const [unitLabel, setUnitLabel] = useState("pack");
  const [lowThreshold, setLowThreshold] = useState(1);
  const [restockTarget, setRestockTarget] = useState(3);
  const [levelStatus, setLevelStatus] = useState<StockStatus>("plenty");

  const [showNewRoom, setShowNewRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(getLocalizedItemName(editingItem, locale));
      setRoomId(editingItem.roomId);
      setIcon(editingItem.icon);
      setPhotoDataUrl(editingItem.photoDataUrl);
      setBuyNote(editingItem.buyNote ?? "");
      setShopTag(editingItem.shopTag ?? null);
      setTrackingMode(editingItem.trackingMode);
      setQuantity(editingItem.quantity);
      setUnitLabel(editingItem.unitLabel);
      setLowThreshold(editingItem.lowThreshold);
      setRestockTarget(editingItem.restockTarget);
      setLevelStatus(editingItem.levelStatus);
    } else {
      setName("");
      setRoomId(defaultRoomId || rooms[0]?.id || "bathroom");
      setIcon("toothpaste");
      setPhotoDataUrl(undefined);
      setBuyNote("");
      setShopTag(null);
      setTrackingMode("count");
      setQuantity(2);
      setUnitLabel(locale === "vi" ? "gói" : "pack");
      setLowThreshold(1);
      setRestockTarget(3);
      setLevelStatus("plenty");
    }
    setShowNewRoom(false);
    setNewRoomName("");
    setConfirmDelete(false);
    setError(null);
  }, [defaultRoomId, editingItem, locale, open, rooms]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setError(null);
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.photoError);
    }
  }

  async function handleAddRoomClick() {
    const trimmed = newRoomName.trim();
    if (!trimmed) {
      setError(t.roomNameRequired);
      return;
    }
    try {
      setError(null);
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
      setError(err instanceof Error ? err.message : t.roomAddError);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(t.itemNameRequired);
      return;
    }

    setSaving(true);
    setError(null);
    const defaultUnit = locale === "vi" ? "gói" : "pack";
    try {
      if (editingItem) {
        await onUpdate(editingItem.id, {
          name: trimmedName,
          roomId,
          icon,
          photoDataUrl: photoDataUrl ?? null,
          buyNote: buyNote.trim() || null,
          shopTag: shopTag ?? null,
          trackingMode,
          quantity,
          unitLabel: unitLabel.trim() || defaultUnit,
          lowThreshold,
          restockTarget: Math.max(1, restockTarget),
          levelStatus,
        });
      } else {
        await onCreate({
          name: trimmedName,
          roomId,
          icon,
          photoDataUrl,
          buyNote: buyNote.trim() || undefined,
          shopTag: shopTag ?? undefined,
          trackingMode,
          quantity,
          unitLabel: unitLabel.trim() || defaultUnit,
          lowThreshold,
          restockTarget: Math.max(1, restockTarget),
          levelStatus,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.saveItemError);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteConfirmed() {
    if (!editingItem) return;
    setSaving(true);
    try {
      await onDelete(editingItem.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.removeItemError);
      setSaving(false);
    }
  }

  const editingDisplayName = editingItem
    ? getLocalizedItemName(editingItem, locale)
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-editor-title"
        className="sheet-enter w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl bg-canvas border-t border-x border-border px-5 pt-4 pb-8"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-border">
          <h2 id="item-editor-title" className="font-display text-xl font-semibold text-ink">
            {editingItem ? t.editorTitleEdit : t.editorTitleAdd}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-12 h-12 rounded-xl bg-card border border-border flex items-center justify-center text-ink hover:bg-accent-soft"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-out-bg border border-out-border px-3.5 py-2.5 text-sm font-medium text-out-ink"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="item-name" className="block text-sm font-semibold text-ink mb-1.5">
              {t.itemNameLabel}
            </label>
            <input
              id="item-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.itemNamePlaceholder}
              className="w-full min-h-12 rounded-xl bg-card border border-border px-4 text-base text-ink placeholder:text-ink-muted/70"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-semibold text-ink">{t.roomLabel}</span>
              <button
                type="button"
                onClick={() => setShowNewRoom((prev) => !prev)}
                className="text-xs font-semibold text-accent hover:text-accent-hover inline-flex items-center gap-1 min-h-9 px-2"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>{t.newRoom}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {rooms.map((room) => {
                const selected = room.id === roomId;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setRoomId(room.id)}
                    aria-pressed={selected}
                    className={`min-h-11 px-4 rounded-xl border text-sm font-semibold transition ${
                      selected
                        ? "bg-ink text-ink-inverse border-ink"
                        : "bg-card text-ink-muted border-border hover:text-ink"
                    }`}
                  >
                    {getLocalizedRoomName(room, locale)}
                  </button>
                );
              })}
            </div>
            {showNewRoom && (
              <div className="mt-2.5 flex gap-2">
                <label htmlFor="new-room-name" className="sr-only">
                  {t.newRoomNameLabel}
                </label>
                <input
                  id="new-room-name"
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder={t.roomNamePlaceholder}
                  className="flex-1 min-h-11 rounded-xl bg-card border border-border px-3.5 text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={() => void handleAddRoomClick()}
                  className="min-h-11 px-4 rounded-xl bg-ink text-ink-inverse text-sm font-semibold"
                >
                  {t.add}
                </button>
              </div>
            )}
          </div>

          <div>
            <span className="block text-sm font-semibold text-ink mb-2">
              {t.pictureLabel}
            </span>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-14 h-14 rounded-xl bg-card border border-border flex items-center justify-center overflow-hidden shrink-0">
                {photoDataUrl ? (
                  <img
                    src={photoDataUrl}
                    alt={t.selectedItemAlt}
                    width={56}
                    height={56}
                    className="w-14 h-14 object-cover"
                  />
                ) : (
                  <HouseholdIcon icon={icon} className="w-10 h-10" />
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => void handlePhotoChange(e)}
                className="sr-only"
                id="item-photo-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-11 px-4 rounded-xl bg-card border border-border text-sm font-semibold text-ink inline-flex items-center gap-2 hover:bg-accent-soft"
              >
                <CameraIcon className="w-4 h-4" />
                <span>{photoDataUrl ? t.changePhoto : t.addPhoto}</span>
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  className="min-h-11 px-3 rounded-xl text-sm font-semibold text-out-ink hover:bg-out-bg"
                >
                  {t.useIcon}
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {ICON_IDS.map((iconId) => {
                const selected = !photoDataUrl && icon === iconId;
                return (
                  <button
                    key={iconId}
                    type="button"
                    onClick={() => {
                      setIcon(iconId);
                      setPhotoDataUrl(undefined);
                    }}
                    aria-label={iconLabels[iconId]}
                    aria-pressed={selected}
                    className={`min-h-14 rounded-xl border flex flex-col items-center justify-center gap-1 p-1.5 transition ${
                      selected
                        ? "bg-accent-soft border-accent"
                        : "bg-card border-border hover:border-border-strong"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-icon-tile flex items-center justify-center">
                      <HouseholdIcon icon={iconId} className="w-7 h-7" />
                    </div>
                    <span className="text-[10px] font-medium text-ink-muted truncate max-w-full">
                      {iconLabels[iconId]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-ink mb-2">
              {t.trackingLabel}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTrackingMode("count")}
                aria-pressed={trackingMode === "count"}
                className={`min-h-12 px-3 rounded-xl border text-sm font-semibold transition ${
                  trackingMode === "count"
                    ? "bg-ink text-ink-inverse border-ink"
                    : "bg-card text-ink-muted border-border"
                }`}
              >
                {t.trackingCount}
              </button>
              <button
                type="button"
                onClick={() => setTrackingMode("level")}
                aria-pressed={trackingMode === "level"}
                className={`min-h-12 px-3 rounded-xl border text-sm font-semibold transition ${
                  trackingMode === "level"
                    ? "bg-ink text-ink-inverse border-ink"
                    : "bg-card text-ink-muted border-border"
                }`}
              >
                {t.trackingLevel}
              </button>
            </div>

            {trackingMode === "count" ? (
              <div className="mt-3 grid grid-cols-2 gap-3 rounded-2xl bg-card border border-border p-3.5">
                <div>
                  <label htmlFor="item-qty" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t.leftRightNow}
                  </label>
                  <input
                    id="item-qty"
                    type="number"
                    min={0}
                    max={999}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-11 rounded-xl bg-canvas border border-border px-3 text-base font-semibold text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="item-unit" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t.unitWord}
                  </label>
                  <input
                    id="item-unit"
                    type="text"
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder={t.unitPlaceholder}
                    className="w-full min-h-11 rounded-xl bg-canvas border border-border px-3 text-base text-ink"
                  />
                </div>
                <div>
                  <label htmlFor="item-low" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t.warnAtOrBelow}
                  </label>
                  <input
                    id="item-low"
                    type="number"
                    min={0}
                    max={999}
                    value={lowThreshold}
                    onChange={(e) => setLowThreshold(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full min-h-11 rounded-xl bg-canvas border border-border px-3 text-base font-semibold text-ink tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="item-restock" className="block text-xs font-semibold text-ink-muted mb-1">
                    {t.usualFullAmount}
                  </label>
                  <input
                    id="item-restock"
                    type="number"
                    min={1}
                    max={999}
                    value={restockTarget}
                    onChange={(e) => setRestockTarget(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full min-h-11 rounded-xl bg-canvas border border-border px-3 text-base font-semibold text-ink tabular-nums"
                  />
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(["plenty", "low", "out"] as StockStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setLevelStatus(status)}
                    aria-pressed={levelStatus === status}
                    className={`min-h-11 rounded-xl border text-sm font-semibold ${
                      levelStatus === status
                        ? status === "plenty"
                          ? "bg-plenty-bg border-plenty-dot text-plenty-ink"
                          : status === "low"
                            ? "bg-low-bg border-low-dot text-low-ink"
                            : "bg-out-bg border-out-dot text-out-ink"
                        : "bg-card border-border text-ink-muted"
                    }`}
                  >
                    {getLocalizedStatusLabel(status, locale)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="item-buy-note"
                className="block text-xs font-semibold text-ink-muted mb-1"
              >
                {t.buyNoteLabel}
              </label>
              <input
                id="item-buy-note"
                type="text"
                maxLength={80}
                value={buyNote}
                onChange={(e) => setBuyNote(e.target.value)}
                placeholder={t.buyNotePlaceholder}
                className="w-full min-h-11 rounded-xl bg-canvas border border-border px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-ink-muted mb-1.5">
                {t.shopTagLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShopTag(null)}
                  aria-pressed={shopTag === null}
                  className={`min-h-10 px-3 rounded-full border text-xs font-semibold ${
                    shopTag === null
                      ? "bg-ink text-ink-inverse border-ink"
                      : "bg-card text-ink-muted border-border"
                  }`}
                >
                  {t.shopTagAny}
                </button>
                {SHOP_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setShopTag(tag)}
                    aria-pressed={shopTag === tag}
                    className={`min-h-10 px-3 rounded-full border text-xs font-semibold ${
                      shopTag === tag
                        ? "bg-ink text-ink-inverse border-ink"
                        : "bg-card text-ink-muted border-border"
                    }`}
                  >
                    {shopLabels[tag]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-13 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-base transition disabled:opacity-60"
            >
              {saving ? t.saving : editingItem ? t.saveChanges : t.addToHome}
            </button>

            {editingItem && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="w-full min-h-12 rounded-2xl bg-card border border-border text-out-ink font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-out-bg"
              >
                <TrashIcon className="w-4 h-4" />
                <span>{t.removeItem}</span>
              </button>
            )}

            {editingItem && confirmDelete && (
              <div className="rounded-2xl bg-out-bg border border-out-border p-3.5 space-y-2.5">
                <p className="text-sm font-semibold text-out-ink text-center">
                  {formatMessage(t.confirmDeletePrompt, {
                    name: editingDisplayName,
                  })}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-11 rounded-xl bg-card border border-border text-ink font-semibold text-sm"
                  >
                    {t.keepIt}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteConfirmed()}
                    disabled={saving}
                    className="min-h-11 rounded-xl bg-out-dot text-white font-semibold text-sm"
                  >
                    {t.yesRemove}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
