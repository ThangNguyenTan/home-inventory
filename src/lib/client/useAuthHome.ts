"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AuthenticatedHouseholdResponse,
  HouseholdMemberInfo,
  HouseholdSummary,
  InvitationInfo,
  MemberRole,
  UserPublic,
} from "@/lib/auth/types";
import {
  decrementItem,
  incrementItem,
  markItemBought,
  setItemLevel,
} from "@/lib/domain/stock";
import type {
  CreateItemInput,
  HouseholdData,
  HouseholdItem,
  StockStatus,
  UpdateItemInput,
} from "@/lib/domain/types";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  MESSAGES,
  type Locale,
} from "@/lib/i18n/translations";
import type { ToastState } from "./useHousehold";

const ACTIVE_HOME_KEY = "homeshelf:activeHomeId";
const cacheKey = (homeId: string) => `homeshelf:auth-cache:${homeId}`;
const queueKey = (homeId: string) => `homeshelf:auth-queue:${homeId}`;

interface QueuedPatch {
  itemId: string;
  patch: UpdateItemInput;
}

function readCache(homeId: string): HouseholdData | null {
  try {
    const raw = localStorage.getItem(cacheKey(homeId));
    return raw ? (JSON.parse(raw) as HouseholdData) : null;
  } catch {
    return null;
  }
}

function writeCache(homeId: string, data: HouseholdData) {
  try {
    localStorage.setItem(cacheKey(homeId), JSON.stringify(data));
    localStorage.setItem(ACTIVE_HOME_KEY, homeId);
  } catch {
    // Ignore storage quota issues.
  }
}

function readQueue(homeId: string): QueuedPatch[] {
  try {
    const raw = localStorage.getItem(queueKey(homeId));
    return raw ? (JSON.parse(raw) as QueuedPatch[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(homeId: string, queue: QueuedPatch[]) {
  try {
    if (queue.length === 0) {
      localStorage.removeItem(queueKey(homeId));
    } else {
      localStorage.setItem(queueKey(homeId), JSON.stringify(queue));
    }
  } catch {
    // Ignore storage quota issues.
  }
}

export function useAuthHome(locale: Locale) {
  const t = MESSAGES[locale];

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<UserPublic | null>(null);
  const [households, setHouseholds] = useState<HouseholdSummary[]>([]);
  const [pendingInvites, setPendingInvites] = useState<InvitationInfo[]>([]);
  const [activeHomeId, setActiveHomeId] = useState<string | null>(null);

  const [data, setData] = useState<HouseholdData | null>(null);
  const [role, setRole] = useState<MemberRole>("member");
  const [members, setMembers] = useState<HouseholdMemberInfo[]>([]);
  const [invitations, setInvitations] = useState<InvitationInfo[]>([]);

  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const dataRef = useRef<HouseholdData | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const flushingRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    activeIdRef.current = activeHomeId;
  }, [activeHomeId]);

  const showToast = useCallback(
    (
      message: string,
      itemId: string,
      previousItem: HouseholdItem,
      canBumpPlusOne = false,
    ) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, itemId, previousItem, canBumpPlusOne });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 5000);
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

  const loadHome = useCallback(async (homeId: string, silent = false) => {
    if (!silent) {
      const cached = readCache(homeId);
      if (cached) setData(cached);
    }
    try {
      const res = await fetch(`/api/homes/${encodeURIComponent(homeId)}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setUser(null);
        setData(null);
        return;
      }
      if (!res.ok) return;
      const body = (await res.json()) as AuthenticatedHouseholdResponse;
      setIsOffline(false);
      setRole(body.role);
      setMembers(body.members);
      setInvitations(body.invitations);
      if (readQueue(homeId).length === 0) {
        setData(body.household);
        writeCache(homeId, body.household);
      }
    } catch {
      setIsOffline(true);
    }
  }, []);

  const flushQueue = useCallback(
    async (homeId: string) => {
      if (flushingRef.current) return;
      const queue = readQueue(homeId);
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
              `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(entry.itemId)}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(entry.patch),
              },
            );
            if (!res.ok) {
              if (res.status === 404) continue;
              remaining.push(...queue.slice(i));
              break;
            }
            const saved = (await res.json()) as HouseholdData;
            setData(saved);
            writeCache(homeId, saved);
            setIsOffline(false);
          } catch {
            remaining.push(...queue.slice(i));
            setIsOffline(true);
            break;
          }
        }
        writeQueue(homeId, remaining);
        setPendingCount(remaining.length);
      } finally {
        flushingRef.current = false;
      }
    },
    [],
  );

  const loadMe = useCallback(
    async (preferredHomeId?: string | null) => {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        if (!res.ok) {
          setUser(null);
          setData(null);
          return;
        }
        const body = (await res.json()) as {
          user: UserPublic;
          households: HouseholdSummary[];
          pendingInvites: InvitationInfo[];
        };
        setUser(body.user);
        setHouseholds(body.households);
        setPendingInvites(body.pendingInvites);

        const stored =
          preferredHomeId ??
          (typeof window !== "undefined"
            ? localStorage.getItem(ACTIVE_HOME_KEY)
            : null);
        const target =
          body.households.find((h) => h.id === stored)?.id ??
          body.households[0]?.id ??
          null;
        setActiveHomeId(target);
        if (target) {
          await loadHome(target, false);
        }
      } finally {
        setCheckingAuth(false);
      }
    },
    [loadHome],
  );

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  const refreshPendingAndHomes = useCallback(async () => {
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) return;
      const body = (await res.json()) as {
        households: HouseholdSummary[];
        pendingInvites: InvitationInfo[];
      };
      setHouseholds(body.households);
      setPendingInvites(body.pendingInvites);
    } catch {
      // Ignore background refresh error.
    }
  }, []);

  useEffect(() => {
    if (!activeHomeId || !user) return;
    setPendingCount(readQueue(activeHomeId).length);
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void flushQueue(activeHomeId).then(() =>
          Promise.all([loadHome(activeHomeId, true), refreshPendingAndHomes()]),
        );
      }
    }, 4000);
    const onFocus = () => {
      void flushQueue(activeHomeId).then(() =>
        Promise.all([loadHome(activeHomeId, true), refreshPendingAndHomes()]),
      );
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onFocus);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [activeHomeId, flushQueue, loadHome, refreshPendingAndHomes, user]);

  const sendItemPatch = useCallback(
    async (itemId: string, patch: UpdateItemInput, nextLocal: HouseholdItem) => {
      const homeId = activeIdRef.current;
      if (!homeId) return;
      const stamped: HouseholdItem = {
        ...nextLocal,
        ...(user?.displayName ? { updatedByName: user.displayName } : {}),
      };
      setData((prev) => {
        if (!prev) return prev;
        const next: HouseholdData = {
          ...prev,
          items: prev.items.map((item) => (item.id === itemId ? stamped : item)),
          updatedAt: stamped.updatedAt,
        };
        writeCache(homeId, next);
        return next;
      });
      try {
        const res = await fetch(
          `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          },
        );
        if (!res.ok) throw new Error("Save failed");
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        if (readQueue(homeId).length === 0) {
          setData(saved);
          writeCache(homeId, saved);
        }
      } catch {
        const q = [...readQueue(homeId), { itemId, patch }];
        writeQueue(homeId, q);
        setPendingCount(q.length);
        setIsOffline(true);
      }
    },
    [user?.displayName],
  );

  const sendBatchPatches = useCallback(
    async (
      entries: Array<{
        itemId: string;
        patch: UpdateItemInput;
        nextLocal: HouseholdItem;
      }>,
    ) => {
      const homeId = activeIdRef.current;
      if (!homeId || entries.length === 0) return;
      const nextMap = new Map(
        entries.map((entry) => [
          entry.itemId,
          {
            ...entry.nextLocal,
            ...(user?.displayName ? { updatedByName: user.displayName } : {}),
          },
        ]),
      );
      setData((prev) => {
        if (!prev) return prev;
        const nextData: HouseholdData = {
          ...prev,
          items: prev.items.map((it) => nextMap.get(it.id) ?? it),
          updatedAt: new Date().toISOString(),
        };
        writeCache(homeId, nextData);
        return nextData;
      });
      try {
        const res = await fetch(
          `/api/homes/${encodeURIComponent(homeId)}/items/batch`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              updates: entries.map((e) => ({ itemId: e.itemId, patch: e.patch })),
            }),
          },
        );
        if (!res.ok) throw new Error("Batch save failed");
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        if (readQueue(homeId).length === 0) {
          setData(saved);
          writeCache(homeId, saved);
        }
      } catch {
        const q = [
          ...readQueue(homeId),
          ...entries.map((e) => ({ itemId: e.itemId, patch: e.patch })),
        ];
        writeQueue(homeId, q);
        setPendingCount(q.length);
        setIsOffline(true);
      }
    },
    [user?.displayName],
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
      showToast(
        formatMessage(t.toastLevelSet, {
          name: getLocalizedItemName(item, locale),
          status: getLocalizedStatusLabel(status, locale),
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
      const msg =
        item.trackingMode === "level"
          ? formatMessage(t.toastRestockedLevel, { name })
          : formatMessage(t.toastRestockedCount, { name, count: next.quantity });
      showToast(msg, item.id, item, item.trackingMode === "count");
    },
    [locale, sendItemPatch, showToast, t.toastRestockedCount, t.toastRestockedLevel],
  );

  const markManyBought = useCallback(
    (items: HouseholdItem[]) => {
      if (items.length === 0) return;
      const entries = items.map((item) => {
        const nextLocal = markItemBought(item);
        const patch: UpdateItemInput =
          item.trackingMode === "level"
            ? { levelStatus: "plenty" }
            : { quantity: nextLocal.quantity };
        return { itemId: item.id, patch, nextLocal };
      });
      void sendBatchPatches(entries);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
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
    [sendBatchPatches, t.toastRestockedMany],
  );

  const undoLast = useCallback(() => {
    if (!toast) return;
    const prevItems = toast.previousItems;
    const prev = toast.previousItem;
    dismissToast();
    if (prevItems && prevItems.length > 0) {
      const entries = prevItems.map((it) => {
        const patch: UpdateItemInput =
          it.trackingMode === "level"
            ? { levelStatus: it.levelStatus }
            : { quantity: it.quantity };
        return { itemId: it.id, patch, nextLocal: it };
      });
      void sendBatchPatches(entries);
      return;
    }
    const patch: UpdateItemInput =
      prev.trackingMode === "level"
        ? { levelStatus: prev.levelStatus }
        : { quantity: prev.quantity };
    void sendItemPatch(prev.id, patch, prev);
  }, [dismissToast, sendBatchPatches, sendItemPatch, toast]);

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

  const addItem = useCallback(async (input: CreateItemInput) => {
    const homeId = activeIdRef.current;
    if (!homeId) return;
    const res = await fetch(`/api/homes/${encodeURIComponent(homeId)}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || "Could not add item.");
    }
    const saved = (await res.json()) as HouseholdData;
    setData(saved);
    writeCache(homeId, saved);
  }, []);

  const editItem = useCallback(async (itemId: string, patch: UpdateItemInput) => {
    const homeId = activeIdRef.current;
    if (!homeId) return;
    const res = await fetch(
      `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      },
    );
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || "Could not save item.");
    }
    const saved = (await res.json()) as HouseholdData;
    setData(saved);
    writeCache(homeId, saved);
  }, []);

  const deleteItem = useCallback(async (itemId: string) => {
    const homeId = activeIdRef.current;
    if (!homeId) return;
    const res = await fetch(
      `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    );
    if (!res.ok) throw new Error("Could not remove item.");
    const saved = (await res.json()) as HouseholdData;
    setData(saved);
    writeCache(homeId, saved);
  }, []);

  const addRoom = useCallback(async (name: string) => {
    const homeId = activeIdRef.current;
    if (!homeId) throw new Error("No active home.");
    const res = await fetch(`/api/homes/${encodeURIComponent(homeId)}/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || "Could not add room.");
    }
    const saved = (await res.json()) as HouseholdData;
    setData(saved);
    writeCache(homeId, saved);
    return saved;
  }, []);

  const loadStarterItems = useCallback(async () => {
    const homeId = activeIdRef.current;
    if (!homeId) return;
    const res = await fetch(`/api/homes/${encodeURIComponent(homeId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loadStarterPack: true }),
    });
    if (res.ok) {
      const body = (await res.json()) as { household: HouseholdData };
      setData(body.household);
      writeCache(homeId, body.household);
    }
  }, []);

  const createInvite = useCallback(
    async (invitedEmail: string, inviteRole: MemberRole): Promise<InvitationInfo> => {
      const homeId = activeIdRef.current;
      if (!homeId) throw new Error("No active home.");
      const res = await fetch(
        `/api/homes/${encodeURIComponent(homeId)}/invitations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invitedEmail: invitedEmail.trim() || undefined,
            role: inviteRole,
          }),
        },
      );
      const body = (await res.json().catch(() => ({}))) as {
        invitation?: InvitationInfo;
        invitations?: InvitationInfo[];
        error?: string;
      };
      if (!res.ok || !body.invitation) {
        throw new Error(body.error || "Could not create invite.");
      }
      setInvitations(body.invitations ?? []);
      return body.invitation;
    },
    [],
  );

  const revokeInvite = useCallback(async (inviteId: string) => {
    const homeId = activeIdRef.current;
    if (!homeId) return;
    const res = await fetch(
      `/api/homes/${encodeURIComponent(homeId)}/invitations/${encodeURIComponent(inviteId)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      const body = (await res.json()) as { invitations: InvitationInfo[] };
      setInvitations(body.invitations);
    }
  }, []);

  const acceptInvite = useCallback(
    async (code: string) => {
      const res = await fetch(
        `/api/invitations/${encodeURIComponent(code.trim())}/accept`,
        { method: "POST" },
      );
      const body = (await res.json().catch(() => ({}))) as {
        household?: HouseholdData;
        households?: HouseholdSummary[];
        pendingInvites?: InvitationInfo[];
        activeHouseholdId?: string;
        error?: string;
      };
      if (!res.ok || !body.activeHouseholdId) {
        throw new Error(body.error || "Could not accept invite.");
      }
      if (body.households) setHouseholds(body.households);
      if (body.pendingInvites) setPendingInvites(body.pendingInvites);
      setActiveHomeId(body.activeHouseholdId);
      localStorage.setItem(ACTIVE_HOME_KEY, body.activeHouseholdId);
      await loadHome(body.activeHouseholdId, false);
    },
    [loadHome],
  );

  const updateMemberRole = useCallback(
    async (targetUserId: string, nextRole: MemberRole) => {
      const homeId = activeIdRef.current;
      if (!homeId) return;
      const res = await fetch(
        `/api/homes/${encodeURIComponent(homeId)}/members/${encodeURIComponent(targetUserId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: nextRole }),
        },
      );
      const body = (await res.json().catch(() => ({}))) as {
        members?: HouseholdMemberInfo[];
        error?: string;
      };
      if (!res.ok) throw new Error(body.error || "Could not update role.");
      if (body.members) setMembers(body.members);
    },
    [],
  );

  const removeMember = useCallback(
    async (targetUserId: string) => {
      const homeId = activeIdRef.current;
      if (!homeId) return;
      const res = await fetch(
        `/api/homes/${encodeURIComponent(homeId)}/members/${encodeURIComponent(targetUserId)}`,
        { method: "DELETE" },
      );
      const body = (await res.json().catch(() => ({}))) as {
        members?: HouseholdMemberInfo[];
        error?: string;
      };
      if (!res.ok) throw new Error(body.error || "Could not remove member.");
      if (targetUserId === user?.id) {
        await loadMe(null);
      } else if (body.members) {
        setMembers(body.members);
      }
    },
    [loadMe, user?.id],
  );

  const selectHome = useCallback(
    async (homeId: string) => {
      setActiveHomeId(homeId);
      localStorage.setItem(ACTIVE_HOME_KEY, homeId);
      await loadHome(homeId, false);
    },
    [loadHome],
  );

  const createHome = useCallback(
    async (name: string) => {
      const res = await fetch("/api/homes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "Our Home", starterPack: true }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        households?: HouseholdSummary[];
        activeHouseholdId?: string;
        error?: string;
      };
      if (!res.ok || !body.activeHouseholdId) {
        throw new Error(body.error || "Could not create home.");
      }
      if (body.households) setHouseholds(body.households);
      setActiveHomeId(body.activeHouseholdId);
      localStorage.setItem(ACTIVE_HOME_KEY, body.activeHouseholdId);
      await loadHome(body.activeHouseholdId, false);
    },
    [loadHome],
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem(ACTIVE_HOME_KEY);
    setUser(null);
    setData(null);
    setHouseholds([]);
    setPendingInvites([]);
    setActiveHomeId(null);
    setMembers([]);
    setInvitations([]);
  }, []);

  return {
    checkingAuth,
    user,
    households,
    pendingInvites,
    activeHomeId,
    data,
    role,
    members,
    invitations,
    isOffline,
    pendingCount,
    toast,
    onAuthSuccess: (homeId?: string | null) => loadMe(homeId),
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
    createInvite,
    revokeInvite,
    acceptInvite,
    updateMemberRole,
    removeMember,
    selectHome,
    createHome,
    logout,
  };
}
