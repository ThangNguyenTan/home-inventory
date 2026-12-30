import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import {
  createStarterHouseholdData,
  createStarterItems,
  decrementItem,
  generateLocalId,
  generateLocalToken,
  incrementItem,
  markItemBought,
  setItemLevel,
} from "../domain/stock";
import type {
  CreateItemInput,
  HouseholdData,
  HouseholdItem,
  Room,
  StockStatus,
  SyncConfig,
  UpdateItemInput,
} from "../domain/types";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  MESSAGES,
  type Locale,
} from "../i18n/translations";

const DATA_KEY = "homeshelf:data";
const SYNC_KEY = "homeshelf:sync";
const QUEUE_KEY = "homeshelf:queue";

interface QueuedPatch {
  itemId: string;
  patch: UpdateItemInput;
}

export interface ToastState {
  id: number;
  message: string;
  itemId: string;
  previousItem: HouseholdItem;
  previousItems?: HouseholdItem[];
  canBumpPlusOne: boolean;
}

export function parseShareLink(rawInput: string): SyncConfig | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const marker = "/h/";
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return null;
  const serverUrl = trimmed.slice(0, idx).replace(/\/+$/, "");
  const tokenPart = trimmed.slice(idx + marker.length).split(/[?#/\s]/)[0] ?? "";
  if (!serverUrl.startsWith("http://") && !serverUrl.startsWith("https://")) {
    return null;
  }
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(tokenPart)) {
    return null;
  }
  return { serverUrl, token: tokenPart };
}

function triggerLightHaptic() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

function triggerSuccessHaptic() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined,
  );
}

export function useHouseholdStore(locale: Locale) {
  const t = MESSAGES[locale];
  const [data, setData] = useState<HouseholdData | null>(null);
  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(null);
  const [hydrating, setHydrating] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const dataRef = useRef<HouseholdData | null>(null);
  const syncRef = useRef<SyncConfig | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushingRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    syncRef.current = syncConfig;
  }, [syncConfig]);

  const persistData = useCallback((next: HouseholdData) => {
    dataRef.current = next;
    setData(next);
    AsyncStorage.setItem(DATA_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);

  const showToast = useCallback(
    (
      message: string,
      itemId: string,
      previousItem: HouseholdItem,
      canBumpPlusOne = false,
    ) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        itemId,
        previousItem,
        canBumpPlusOne,
      });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, 5000);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const readQueue = useCallback(async (): Promise<QueuedPatch[]> => {
    try {
      const raw = await AsyncStorage.getItem(QUEUE_KEY);
      return raw ? (JSON.parse(raw) as QueuedPatch[]) : [];
    } catch {
      return [];
    }
  }, []);

  const writeQueue = useCallback(async (queue: QueuedPatch[]) => {
    setPendingCount(queue.length);
    if (queue.length === 0) {
      await AsyncStorage.removeItem(QUEUE_KEY).catch(() => undefined);
    } else {
      await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue)).catch(
        () => undefined,
      );
    }
  }, []);

  const flushQueue = useCallback(async () => {
    const cfg = syncRef.current;
    if (!cfg || flushingRef.current) return;
    const queue = await readQueue();
    if (queue.length === 0) {
      setPendingCount(0);
      return;
    }

    flushingRef.current = true;
    try {
      const remaining: QueuedPatch[] = [];
      for (let i = 0; i < queue.length; i += 1) {
        const entry = queue[i];
        try {
          const res = await fetch(
            `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}/items/${encodeURIComponent(entry.itemId)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(entry.patch),
            },
          );
          if (res.status === 404) continue;
          if (!res.ok) {
            remaining.push(...queue.slice(i));
            break;
          }
          const updated = (await res.json()) as HouseholdData;
          persistData(updated);
          setIsOffline(false);
        } catch {
          remaining.push(...queue.slice(i));
          setIsOffline(true);
          break;
        }
      }
      await writeQueue(remaining);
    } finally {
      flushingRef.current = false;
    }
  }, [persistData, readQueue, writeQueue]);

  const pullLatest = useCallback(async () => {
    const cfg = syncRef.current;
    if (!cfg) return;
    const queue = await readQueue();
    if (queue.length > 0) {
      await flushQueue();
      return;
    }
    try {
      const res = await fetch(
        `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}`,
        { headers: { "Cache-Control": "no-store" } },
      );
      if (!res.ok) {
        setIsOffline(true);
        return;
      }
      const latest = (await res.json()) as HouseholdData;
      persistData(latest);
      setIsOffline(false);
    } catch {
      setIsOffline(true);
    }
  }, [flushQueue, persistData, readQueue]);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(DATA_KEY),
      AsyncStorage.getItem(SYNC_KEY),
      AsyncStorage.getItem(QUEUE_KEY),
    ])
      .then(([rawData, rawSync, rawQueue]) => {
        if (!active) return;
        if (rawData) {
          const parsed = JSON.parse(rawData) as HouseholdData;
          dataRef.current = parsed;
          setData(parsed);
        }
        if (rawSync) {
          const parsedSync = JSON.parse(rawSync) as SyncConfig;
          syncRef.current = parsedSync;
          setSyncConfig(parsedSync);
        }
        if (rawQueue) {
          const q = JSON.parse(rawQueue) as QueuedPatch[];
          setPendingCount(q.length);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setHydrating(false);
      });

    return () => {
      active = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!syncConfig) return;
    void pullLatest();
    const interval = setInterval(() => {
      if (AppState.currentState === "active") {
        void pullLatest();
      }
    }, 5000);
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void pullLatest();
      }
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [pullLatest, syncConfig]);

  const sendPatch = useCallback(
    async (itemId: string, patch: UpdateItemInput, nextItem: HouseholdItem) => {
      const current = dataRef.current;
      if (!current) return;
      const updatedLocal: HouseholdData = {
        ...current,
        items: current.items.map((item) => (item.id === itemId ? nextItem : item)),
        updatedAt: nextItem.updatedAt,
      };
      persistData(updatedLocal);

      const cfg = syncRef.current;
      if (!cfg) return;

      try {
        const res = await fetch(
          `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}/items/${encodeURIComponent(itemId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          },
        );
        if (!res.ok) throw new Error("Patch failed");
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        const q = await readQueue();
        if (q.length === 0) {
          persistData(saved);
        }
      } catch {
        const q = await readQueue();
        await writeQueue([...q, { itemId, patch }]);
        setIsOffline(true);
      }
    },
    [persistData, readQueue, writeQueue],
  );

  const createLocalHousehold = useCallback(
    (starterPack: boolean) => {
      triggerSuccessHaptic();
      const created = createStarterHouseholdData(
        generateLocalToken(),
        starterPack,
      );
      persistData(created);
      setSyncConfig(null);
      AsyncStorage.removeItem(SYNC_KEY).catch(() => undefined);
      writeQueue([]).catch(() => undefined);
      setIsOffline(false);
    },
    [persistData, writeQueue],
  );

  const connectSharedLink = useCallback(
    async (rawLink: string): Promise<void> => {
      const parsed = parseShareLink(rawLink);
      if (!parsed) {
        throw new Error(t.joinErrorInvalid);
      }
      const res = await fetch(
        `${parsed.serverUrl}/api/household/${encodeURIComponent(parsed.token)}`,
        { headers: { "Cache-Control": "no-store" } },
      );
      if (!res.ok) {
        throw new Error(t.joinErrorReach);
      }
      const remote = (await res.json()) as HouseholdData;
      syncRef.current = parsed;
      setSyncConfig(parsed);
      await AsyncStorage.setItem(SYNC_KEY, JSON.stringify(parsed));
      await writeQueue([]);
      persistData(remote);
      setIsOffline(false);
      triggerSuccessHaptic();
    },
    [persistData, t.joinErrorInvalid, t.joinErrorReach, writeQueue],
  );

  const disconnectSync = useCallback(async () => {
    syncRef.current = null;
    setSyncConfig(null);
    setIsOffline(false);
    await AsyncStorage.removeItem(SYNC_KEY).catch(() => undefined);
    await writeQueue([]);
  }, [writeQueue]);

  const stepDown = useCallback(
    (item: HouseholdItem) => {
      const next = decrementItem(item);
      if (next === item) return;
      triggerLightHaptic();
      void sendPatch(item.id, { quantity: next.quantity }, next);
      showToast(
        formatMessage(t.toastCountLeft, {
          name: getLocalizedItemName(item, locale),
          count: next.quantity,
        }),
        item.id,
        item,
      );
    },
    [locale, sendPatch, showToast, t.toastCountLeft],
  );

  const stepUp = useCallback(
    (item: HouseholdItem) => {
      const next = incrementItem(item);
      triggerLightHaptic();
      void sendPatch(item.id, { quantity: next.quantity }, next);
      showToast(
        formatMessage(t.toastCountLeft, {
          name: getLocalizedItemName(item, locale),
          count: next.quantity,
        }),
        item.id,
        item,
      );
    },
    [locale, sendPatch, showToast, t.toastCountLeft],
  );

  const updateLevel = useCallback(
    (item: HouseholdItem, status: StockStatus) => {
      if (item.levelStatus === status) return;
      triggerLightHaptic();
      const next = setItemLevel(item, status);
      void sendPatch(item.id, { levelStatus: status }, next);
      showToast(
        formatMessage(t.toastLevelSet, {
          name: getLocalizedItemName(item, locale),
          status: getLocalizedStatusLabel(status, locale),
        }),
        item.id,
        item,
      );
    },
    [locale, sendPatch, showToast, t.toastLevelSet],
  );

  const markBought = useCallback(
    (item: HouseholdItem) => {
      const next = markItemBought(item);
      triggerSuccessHaptic();
      const patch: UpdateItemInput =
        item.trackingMode === "level"
          ? { levelStatus: "plenty" }
          : { quantity: next.quantity };
      void sendPatch(item.id, patch, next);
      const name = getLocalizedItemName(item, locale);
      const message =
        item.trackingMode === "level"
          ? formatMessage(t.toastRestockedLevel, { name })
          : formatMessage(t.toastRestockedCount, { name, count: next.quantity });
      showToast(message, item.id, item, item.trackingMode === "count");
    },
    [
      locale,
      sendPatch,
      showToast,
      t.toastRestockedCount,
      t.toastRestockedLevel,
    ],
  );

  const undoLast = useCallback(() => {
    if (!toast) return;
    triggerLightHaptic();
    const prev = toast.previousItem;
    dismissToast();
    const patch: UpdateItemInput =
      prev.trackingMode === "level"
        ? { levelStatus: prev.levelStatus }
        : { quantity: prev.quantity };
    void sendPatch(prev.id, patch, prev);
  }, [dismissToast, sendPatch, toast]);

  const bumpToastPlusOne = useCallback(() => {
    if (!toast || !dataRef.current) return;
    const current = dataRef.current.items.find((i) => i.id === toast.itemId);
    if (!current || current.trackingMode !== "count") return;
    triggerLightHaptic();
    const next = incrementItem(current);
    void sendPatch(current.id, { quantity: next.quantity }, next);
    showToast(
      formatMessage(t.toastRestockedCount, {
        name: getLocalizedItemName(current, locale),
        count: next.quantity,
      }),
      current.id,
      toast.previousItem,
      true,
    );
  }, [locale, sendPatch, showToast, t.toastRestockedCount, toast]);

  const addItem = useCallback(
    async (input: CreateItemInput): Promise<void> => {
      const current = dataRef.current;
      if (!current) return;
      const cfg = syncRef.current;
      if (cfg) {
        try {
          const res = await fetch(
            `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}/items`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input),
            },
          );
          if (res.ok) {
            const saved = (await res.json()) as HouseholdData;
            persistData(saved);
            triggerSuccessHaptic();
            return;
          }
        } catch {
          setIsOffline(true);
        }
      }
      const maxOrder = current.items.reduce(
        (max, item) => Math.max(max, item.order),
        -1,
      );
      const now = new Date().toISOString();
      const newItem: HouseholdItem = {
        id: generateLocalId("item"),
        name: input.name,
        roomId: input.roomId,
        icon: input.icon,
        photoDataUrl: input.photoDataUrl,
        trackingMode: input.trackingMode,
        quantity: input.quantity ?? 1,
        unitLabel: input.unitLabel ?? (locale === "vi" ? "gói" : "pack"),
        lowThreshold: input.lowThreshold ?? 1,
        restockTarget: Math.max(1, input.restockTarget ?? 2),
        levelStatus: input.levelStatus ?? "plenty",
        order: maxOrder + 1,
        updatedAt: now,
      };
      persistData({
        ...current,
        items: [...current.items, newItem],
        updatedAt: now,
      });
      triggerSuccessHaptic();
    },
    [locale, persistData],
  );

  const editItem = useCallback(
    async (itemId: string, patch: UpdateItemInput): Promise<void> => {
      const current = dataRef.current;
      if (!current) return;
      const existing = current.items.find((i) => i.id === itemId);
      if (!existing) return;
      const nextPhoto =
        patch.photoDataUrl === null
          ? undefined
          : patch.photoDataUrl !== undefined
            ? patch.photoDataUrl
            : existing.photoDataUrl;
      const nextItem: HouseholdItem = {
        ...existing,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.roomId !== undefined ? { roomId: patch.roomId } : {}),
        ...(patch.icon !== undefined ? { icon: patch.icon } : {}),
        ...(patch.trackingMode !== undefined
          ? { trackingMode: patch.trackingMode }
          : {}),
        ...(patch.quantity !== undefined ? { quantity: patch.quantity } : {}),
        ...(patch.unitLabel !== undefined ? { unitLabel: patch.unitLabel } : {}),
        ...(patch.lowThreshold !== undefined
          ? { lowThreshold: patch.lowThreshold }
          : {}),
        ...(patch.restockTarget !== undefined
          ? { restockTarget: patch.restockTarget }
          : {}),
        ...(patch.levelStatus !== undefined
          ? { levelStatus: patch.levelStatus }
          : {}),
        photoDataUrl: nextPhoto,
        updatedAt: new Date().toISOString(),
      };
      await sendPatch(itemId, patch, nextItem);
      triggerSuccessHaptic();
    },
    [sendPatch],
  );

  const deleteItem = useCallback(
    async (itemId: string): Promise<void> => {
      const current = dataRef.current;
      if (!current) return;
      const next: HouseholdData = {
        ...current,
        items: current.items.filter((i) => i.id !== itemId),
        updatedAt: new Date().toISOString(),
      };
      persistData(next);
      const cfg = syncRef.current;
      if (cfg) {
        try {
          const res = await fetch(
            `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}/items/${encodeURIComponent(itemId)}`,
            { method: "DELETE" },
          );
          if (res.ok) {
            persistData((await res.json()) as HouseholdData);
          }
        } catch {
          setIsOffline(true);
        }
      }
      triggerLightHaptic();
    },
    [persistData],
  );

  const addRoom = useCallback(
    async (name: string): Promise<{ rooms: Room[] }> => {
      const current = dataRef.current;
      if (!current) return { rooms: [] };
      const existing = current.rooms.find(
        (r) => r.name.toLowerCase() === name.trim().toLowerCase(),
      );
      if (existing) return { rooms: current.rooms };

      const cfg = syncRef.current;
      if (cfg) {
        try {
          const res = await fetch(
            `${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}/rooms`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: name.trim() }),
            },
          );
          if (res.ok) {
            const saved = (await res.json()) as HouseholdData;
            persistData(saved);
            return { rooms: saved.rooms };
          }
        } catch {
          setIsOffline(true);
        }
      }

      const maxOrder = current.rooms.reduce(
        (max, room) => Math.max(max, room.order),
        -1,
      );
      const newRoom: Room = {
        id: generateLocalId("room"),
        name: name.trim(),
        order: maxOrder + 1,
      };
      const updatedRooms = [...current.rooms, newRoom];
      persistData({
        ...current,
        rooms: updatedRooms,
        updatedAt: new Date().toISOString(),
      });
      return { rooms: updatedRooms };
    },
    [persistData],
  );

  const loadStarterItems = useCallback(() => {
    const current = dataRef.current;
    if (!current || current.items.length > 0) return;
    const starter = createStarterItems();
    persistData({
      ...current,
      items: starter,
      updatedAt: new Date().toISOString(),
    });
    const cfg = syncRef.current;
    if (cfg) {
      fetch(`${cfg.serverUrl}/api/household/${encodeURIComponent(cfg.token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loadStarterPack: true }),
      })
        .then(async (res) => {
          if (res.ok) persistData((await res.json()) as HouseholdData);
        })
        .catch(() => setIsOffline(true));
    }
    triggerSuccessHaptic();
  }, [persistData]);

  return {
    data,
    syncConfig,
    hydrating,
    isOffline,
    pendingCount,
    toast,
    dismissToast,
    createLocalHousehold,
    connectSharedLink,
    disconnectSync,
    stepDown,
    stepUp,
    updateLevel,
    markBought,
    undoLast,
    bumpToastPlusOne,
    addItem,
    editItem,
    deleteItem,
    addRoom,
    loadStarterItems,
  };
}
