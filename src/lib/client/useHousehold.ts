"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  decrementItem,
  incrementItem,
  markItemBought,
  setItemLevel,
} from "@/lib/domain/stock";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  MESSAGES,
  type Locale,
} from "@/lib/i18n/translations";
import type {
  CreateItemInput,
  HouseholdData,
  HouseholdItem,
  StockStatus,
  UpdateItemInput,
} from "@/lib/domain/types";

const ACTIVE_TOKEN_KEY = "homeshelf:activeToken";
const cacheKey = (token: string) => `homeshelf:cache:${token}`;
const queueKey = (token: string) => `homeshelf:queue:${token}`;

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

function readCache(token: string): HouseholdData | null {
  try {
    const raw = localStorage.getItem(cacheKey(token));
    return raw ? (JSON.parse(raw) as HouseholdData) : null;
  } catch {
    return null;
  }
}

function writeCache(data: HouseholdData) {
  try {
    localStorage.setItem(cacheKey(data.token), JSON.stringify(data));
    localStorage.setItem(ACTIVE_TOKEN_KEY, data.token);
  } catch {
    // Ignore storage quota issues.
  }
}

function readQueue(token: string): QueuedPatch[] {
  try {
    const raw = localStorage.getItem(queueKey(token));
    return raw ? (JSON.parse(raw) as QueuedPatch[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(token: string, queue: QueuedPatch[]) {
  try {
    if (queue.length === 0) {
      localStorage.removeItem(queueKey(token));
    } else {
      localStorage.setItem(queueKey(token), JSON.stringify(queue));
    }
  } catch {
    // Ignore storage quota issues.
  }
}

export function clearActiveToken() {
  try {
    localStorage.removeItem(ACTIVE_TOKEN_KEY);
  } catch {
    // Ignore storage issues.
  }
}

export function getStoredActiveToken(): string | null {
  try {
    return localStorage.getItem(ACTIVE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function useHousehold(token: string, locale: Locale = "en") {
  const t = MESSAGES[locale];
  const [data, setData] = useState<HouseholdData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const dataRef = useRef<HouseholdData | null>(null);
  const flushingRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const showToast = useCallback(
    (
      message: string,
      itemId: string,
      previousItem: HouseholdItem,
      canBumpPlusOne = false,
    ) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        itemId,
        previousItem,
        canBumpPlusOne,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 5000);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const flushQueue = useCallback(async () => {
    if (flushingRef.current) return;
    const queue = readQueue(token);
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
            `/api/household/${encodeURIComponent(token)}/items/${encodeURIComponent(entry.itemId)}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(entry.patch),
            },
          );
          if (res.status === 404) {
            continue;
          }
          if (!res.ok) {
            remaining.push(...queue.slice(i));
            break;
          }
          const updated = (await res.json()) as HouseholdData;
          setData(updated);
          writeCache(updated);
          setIsOffline(false);
        } catch {
          remaining.push(...queue.slice(i));
          setIsOffline(true);
          break;
        }
      }
      writeQueue(token, remaining);
      setPendingCount(remaining.length);
    } finally {
      flushingRef.current = false;
    }
  }, [token]);

  const fetchLatest = useCallback(
    async (silent = false) => {
      if (!silent) {
        setError(null);
      }
      try {
        const res = await fetch(`/api/household/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        if (res.status === 404) {
          setNotFound(true);
          setLoading(false);
          clearActiveToken();
          return;
        }
        if (!res.ok) {
          throw new Error(t.loadErrorTitle);
        }
        const latest = (await res.json()) as HouseholdData;
        setIsOffline(false);
        setNotFound(false);
        setError(null);

        if (readQueue(token).length === 0) {
          setData(latest);
          writeCache(latest);
        } else {
          await flushQueue();
        }
      } catch {
        setIsOffline(true);
        if (!dataRef.current && !silent) {
          setError(t.loadErrorFallback);
        }
      } finally {
        setLoading(false);
      }
    },
    [flushQueue, t.loadErrorFallback, t.loadErrorTitle, token],
  );

  useEffect(() => {
    const cached = readCache(token);
    if (cached) {
      setData(cached);
      setLoading(false);
    }
    setPendingCount(readQueue(token).length);
    void fetchLatest(Boolean(cached));

    const handleOnline = () => {
      setIsOffline(false);
      void flushQueue().then(() => fetchLatest(true));
    };
    const handleFocus = () => {
      void flushQueue().then(() => fetchLatest(true));
    };
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void flushQueue().then(() => fetchLatest(true));
      }
    }, 4000);

    window.addEventListener("online", handleOnline);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("focus", handleFocus);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [fetchLatest, flushQueue, token]);

  const sendItemPatch = useCallback(
    async (itemId: string, patch: UpdateItemInput, nextLocal: HouseholdItem) => {
      setData((prev) => {
        if (!prev) return prev;
        const next: HouseholdData = {
          ...prev,
          items: prev.items.map((item) => (item.id === itemId ? nextLocal : item)),
          updatedAt: nextLocal.updatedAt,
        };
        writeCache(next);
        return next;
      });

      try {
        const res = await fetch(
          `/api/household/${encodeURIComponent(token)}/items/${encodeURIComponent(itemId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          },
        );
        if (!res.ok) {
          throw new Error("Save failed");
        }
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        if (readQueue(token).length === 0) {
          setData(saved);
          writeCache(saved);
        }
      } catch {
        const nextQueue = [...readQueue(token), { itemId, patch }];
        writeQueue(token, nextQueue);
        setPendingCount(nextQueue.length);
        setIsOffline(true);
      }
    },
    [token],
  );

  const stepDown = useCallback(
    (item: HouseholdItem) => {
      const next = decrementItem(item);
      if (next === item) return;
      void sendItemPatch(item.id, { quantity: next.quantity }, next);
      showToast(
        formatMessage(t.toastCountLeft, {
          name: getLocalizedItemName(item, locale),
          count: next.quantity,
        }),
        item.id,
        item,
      );
    },
    [locale, sendItemPatch, showToast, t.toastCountLeft],
  );

  const stepUp = useCallback(
    (item: HouseholdItem) => {
      const next = incrementItem(item);
      void sendItemPatch(item.id, { quantity: next.quantity }, next);
      showToast(
        formatMessage(t.toastCountLeft, {
          name: getLocalizedItemName(item, locale),
          count: next.quantity,
        }),
        item.id,
        item,
      );
    },
    [locale, sendItemPatch, showToast, t.toastCountLeft],
  );

  const updateLevel = useCallback(
    (item: HouseholdItem, status: StockStatus) => {
      if (item.levelStatus === status) return;
      const next = setItemLevel(item, status);
      void sendItemPatch(item.id, { levelStatus: status }, next);
      const label = getLocalizedStatusLabel(status, locale);
      showToast(
        formatMessage(t.toastLevelSet, {
          name: getLocalizedItemName(item, locale),
          status: label,
        }),
        item.id,
        item,
      );
    },
    [locale, sendItemPatch, showToast, t.toastLevelSet],
  );

  const markBought = useCallback(
    (item: HouseholdItem) => {
      const next = markItemBought(item);
      const patch: UpdateItemInput =
        item.trackingMode === "level"
          ? { levelStatus: "plenty" }
          : { quantity: next.quantity };
      void sendItemPatch(item.id, patch, next);
      const name = getLocalizedItemName(item, locale);
      const message =
        item.trackingMode === "level"
          ? formatMessage(t.toastRestockedLevel, { name })
          : formatMessage(t.toastRestockedCount, { name, count: next.quantity });
      showToast(message, item.id, item, item.trackingMode === "count");
    },
    [
      locale,
      sendItemPatch,
      showToast,
      t.toastRestockedCount,
      t.toastRestockedLevel,
    ],
  );

  const markManyBought = useCallback(
    (items: HouseholdItem[]) => {
      if (items.length === 0) return;
      const updates = items.map((item) => {
        const next = markItemBought(item);
        const patch: UpdateItemInput =
          item.trackingMode === "level"
            ? { levelStatus: "plenty" }
            : { quantity: next.quantity };
        return { item, next, patch };
      });
      const nextMap = new Map(updates.map((u) => [u.item.id, u.next]));
      setData((prev) => {
        if (!prev) return prev;
        const nextData: HouseholdData = {
          ...prev,
          items: prev.items.map((it) => nextMap.get(it.id) ?? it),
          updatedAt: new Date().toISOString(),
        };
        writeCache(nextData);
        return nextData;
      });
      void Promise.all(
        updates.map((u) => sendItemPatch(u.item.id, u.patch, u.next)),
      );
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message: formatMessage(t.toastRestockedMany, { count: items.length }),
        itemId: items[0].id,
        previousItem: items[0],
        previousItems: items,
        canBumpPlusOne: false,
      });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
    },
    [sendItemPatch, t.toastRestockedMany],
  );

  const undoLast = useCallback(() => {
    if (!toast) return;
    const prevItems = toast.previousItems;
    const prev = toast.previousItem;
    dismissToast();
    if (prevItems && prevItems.length > 0) {
      void Promise.all(
        prevItems.map((it) => {
          const patch: UpdateItemInput =
            it.trackingMode === "level"
              ? { levelStatus: it.levelStatus }
              : { quantity: it.quantity };
          return sendItemPatch(it.id, patch, it);
        }),
      );
      return;
    }
    const patch: UpdateItemInput =
      prev.trackingMode === "level"
        ? { levelStatus: prev.levelStatus }
        : { quantity: prev.quantity };
    void sendItemPatch(prev.id, patch, prev);
  }, [dismissToast, sendItemPatch, toast]);

  const bumpToastPlusOne = useCallback(() => {
    if (!toast || !dataRef.current) return;
    const current = dataRef.current.items.find((i) => i.id === toast.itemId);
    if (!current || current.trackingMode !== "count") return;
    const next = incrementItem(current);
    void sendItemPatch(current.id, { quantity: next.quantity }, next);
    showToast(
      formatMessage(t.toastRestockedCount, {
        name: getLocalizedItemName(current, locale),
        count: next.quantity,
      }),
      current.id,
      toast.previousItem,
      true,
    );
  }, [locale, sendItemPatch, showToast, t.toastRestockedCount, toast]);

  const addItem = useCallback(
    async (input: CreateItemInput): Promise<void> => {
      const res = await fetch(`/api/household/${encodeURIComponent(token)}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not add this item.");
      }
      const saved = (await res.json()) as HouseholdData;
      setData(saved);
      writeCache(saved);
      setIsOffline(false);
    },
    [token],
  );

  const editItem = useCallback(
    async (itemId: string, patch: UpdateItemInput): Promise<void> => {
      const res = await fetch(
        `/api/household/${encodeURIComponent(token)}/items/${encodeURIComponent(itemId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not save this item.");
      }
      const saved = (await res.json()) as HouseholdData;
      setData(saved);
      writeCache(saved);
      setIsOffline(false);
    },
    [token],
  );

  const deleteItem = useCallback(
    async (itemId: string): Promise<void> => {
      const res = await fetch(
        `/api/household/${encodeURIComponent(token)}/items/${encodeURIComponent(itemId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        throw new Error("Could not remove this item.");
      }
      const saved = (await res.json()) as HouseholdData;
      setData(saved);
      writeCache(saved);
    },
    [token],
  );

  const addRoom = useCallback(
    async (name: string): Promise<HouseholdData> => {
      const res = await fetch(`/api/household/${encodeURIComponent(token)}/rooms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not add this room.");
      }
      const saved = (await res.json()) as HouseholdData;
      setData(saved);
      writeCache(saved);
      return saved;
    },
    [token],
  );

  const loadStarterItems = useCallback(async () => {
    const res = await fetch(`/api/household/${encodeURIComponent(token)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loadStarterPack: true }),
    });
    if (!res.ok) {
      throw new Error("Could not load starter items.");
    }
    const saved = (await res.json()) as HouseholdData;
    setData(saved);
    writeCache(saved);
  }, [token]);

  const rotateLink = useCallback(async (): Promise<string> => {
    const res = await fetch(`/api/household/${encodeURIComponent(token)}/rotate`, {
      method: "POST",
    });
    if (!res.ok) {
      throw new Error("Could not reset the private link.");
    }
    const body = (await res.json()) as {
      token: string;
      household: HouseholdData;
    };
    writeCache(body.household);
    setData(body.household);
    return body.token;
  }, [token]);

  return {
    data,
    loading,
    notFound,
    error,
    isOffline,
    pendingCount,
    toast,
    dismissToast,
    retry: () => fetchLatest(false),
    stepDown,
    stepUp,
    updateLevel,
    markBought,
    markManyBought,
    undoLast,
    bumpToastPlusOne,
    addItem,
    editItem,
    deleteItem,
    addRoom,
    loadStarterItems,
    rotateLink,
  };
}
