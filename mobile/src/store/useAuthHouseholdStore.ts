import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { DEFAULT_API_URL } from "../config";
import {
  decrementItem,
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
  UpdateItemInput,
} from "../domain/types";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedStatusLabel,
  MESSAGES,
  type Locale,
} from "../i18n/translations";

export type MemberRole = "owner" | "member";

export interface UserPublic {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface HouseholdMemberInfo {
  userId: string;
  email: string;
  displayName: string;
  role: MemberRole;
  joinedAt: string;
}

export interface InvitationInfo {
  id: string;
  householdId: string;
  householdName?: string;
  code: string;
  invitedEmail: string | null;
  role: MemberRole;
  createdBy: string;
  createdByName?: string;
  expiresAt: string;
  acceptedBy: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface HouseholdSummary {
  id: string;
  name: string;
  role: MemberRole;
  memberCount: number;
  toBuyCount: number;
  updatedAt: string;
}

export interface ToastState {
  id: number;
  message: string;
  itemId: string;
  previousItem: HouseholdItem;
  previousItems?: HouseholdItem[];
  canBumpPlusOne: boolean;
}

interface QueuedPatch {
  homeId: string;
  itemId: string;
  patch: UpdateItemInput;
}

const SESSION_KEY = "homeshelf:sessionToken";
const USER_KEY = "homeshelf:user";
const ACTIVE_HOME_KEY = "homeshelf:activeHomeId";
const QUEUE_KEY = "homeshelf:authQueue";
const cacheKey = (id: string) => `homeshelf:homeCache:${id}`;

function lightHaptic() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

function successHaptic() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined,
  );
}

export function useAuthHouseholdStore(locale: Locale) {
  const t = MESSAGES[locale];
  const apiBase = DEFAULT_API_URL;

  const [hydrating, setHydrating] = useState(true);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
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

  const tokenRef = useRef<string | null>(null);
  const homeIdRef = useRef<string | null>(null);
  const dataRef = useRef<HouseholdData | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushingRef = useRef(false);

  useEffect(() => {
    tokenRef.current = sessionToken;
  }, [sessionToken]);

  useEffect(() => {
    homeIdRef.current = activeHomeId;
  }, [activeHomeId]);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const apiFetch = useCallback(
    async (path: string, init: RequestInit = {}, overrideToken?: string | null) => {
      const tok = overrideToken !== undefined ? overrideToken : tokenRef.current;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...((init.headers as Record<string, string>) ?? {}),
      };
      if (tok) {
        headers.Authorization = `Bearer ${tok}`;
      }
      return fetch(`${apiBase}${path}`, { ...init, headers });
    },
    [apiBase],
  );

  const persistCache = useCallback((homeId: string, next: HouseholdData) => {
    dataRef.current = next;
    setData(next);
    AsyncStorage.setItem(cacheKey(homeId), JSON.stringify(next)).catch(
      () => undefined,
    );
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

  const showToast = useCallback(
    (
      message: string,
      itemId: string,
      previousItem: HouseholdItem,
      canBumpPlusOne = false,
    ) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, itemId, previousItem, canBumpPlusOne });
      toastTimerRef.current = setTimeout(() => setToast(null), 5000);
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

  const flushQueue = useCallback(async () => {
    if (!tokenRef.current || flushingRef.current) return;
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
          const res = await apiFetch(
            `/api/homes/${encodeURIComponent(entry.homeId)}/items/${encodeURIComponent(entry.itemId)}`,
            { method: "PATCH", body: JSON.stringify(entry.patch) },
          );
          if (!res.ok) {
            if (res.status === 404) continue;
            remaining.push(...queue.slice(i));
            break;
          }
          const saved = (await res.json()) as HouseholdData;
          if (entry.homeId === homeIdRef.current) {
            persistCache(entry.homeId, saved);
          }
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
  }, [apiFetch, persistCache, readQueue, writeQueue]);

  const loadHome = useCallback(
    async (homeId: string, overrideToken?: string | null) => {
      try {
        const cached = await AsyncStorage.getItem(cacheKey(homeId));
        if (cached && !dataRef.current) {
          setData(JSON.parse(cached) as HouseholdData);
        }
      } catch {
        // Ignore cache error.
      }
      try {
        const res = await apiFetch(
          `/api/homes/${encodeURIComponent(homeId)}`,
          {},
          overrideToken,
        );
        if (res.status === 401) {
          setSessionToken(null);
          setUser(null);
          setData(null);
          return;
        }
        if (!res.ok) {
          setIsOffline(true);
          return;
        }
        const body = (await res.json()) as {
          household: HouseholdData;
          role: MemberRole;
          members: HouseholdMemberInfo[];
          invitations: InvitationInfo[];
        };
        setRole(body.role);
        setMembers(body.members);
        setInvitations(body.invitations);
        setIsOffline(false);
        const q = await readQueue();
        if (q.length === 0) {
          persistCache(homeId, body.household);
        }
      } catch {
        setIsOffline(true);
      }
    },
    [apiFetch, persistCache, readQueue],
  );

  const loadMe = useCallback(
    async (overrideToken?: string | null, preferredHomeId?: string | null) => {
      const tok = overrideToken !== undefined ? overrideToken : tokenRef.current;
      if (!tok) return;
      try {
        const res = await apiFetch("/api/me", {}, tok);
        if (res.status === 401) {
          await AsyncStorage.multiRemove([SESSION_KEY, USER_KEY, ACTIVE_HOME_KEY]);
          setSessionToken(null);
          setUser(null);
          setData(null);
          return;
        }
        if (!res.ok) {
          setIsOffline(true);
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
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(body.user));

        const savedHome =
          preferredHomeId ?? (await AsyncStorage.getItem(ACTIVE_HOME_KEY));
        const target =
          body.households.find((h) => h.id === savedHome)?.id ??
          body.households[0]?.id ??
          null;
        homeIdRef.current = target;
        setActiveHomeId(target);
        if (target) {
          await AsyncStorage.setItem(ACTIVE_HOME_KEY, target);
          await loadHome(target, tok);
        }
        setIsOffline(false);
      } catch {
        setIsOffline(true);
      }
    },
    [apiFetch, loadHome],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(SESSION_KEY),
      AsyncStorage.getItem(USER_KEY),
      AsyncStorage.getItem(ACTIVE_HOME_KEY),
      AsyncStorage.getItem(QUEUE_KEY),
    ])
      .then(async ([tok, rawUser, homeId, rawQueue]) => {
        if (!active) return;
        if (rawQueue) {
          setPendingCount((JSON.parse(rawQueue) as QueuedPatch[]).length);
        }
        if (tok && rawUser) {
          tokenRef.current = tok;
          setSessionToken(tok);
          setUser(JSON.parse(rawUser) as UserPublic);
          if (homeId) {
            homeIdRef.current = homeId;
            setActiveHomeId(homeId);
            const cached = await AsyncStorage.getItem(cacheKey(homeId));
            if (cached && active) {
              setData(JSON.parse(cached) as HouseholdData);
            }
          }
          await loadMe(tok, homeId);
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
  }, [loadMe]);

  const refreshPendingAndHomes = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const res = await apiFetch("/api/me");
      if (!res.ok) return;
      const body = (await res.json()) as {
        households: HouseholdSummary[];
        pendingInvites: InvitationInfo[];
      };
      setHouseholds(body.households);
      setPendingInvites(body.pendingInvites);
    } catch {
      // Ignore background refresh failure.
    }
  }, [apiFetch]);

  useEffect(() => {
    if (!sessionToken || !activeHomeId) return;
    const interval = setInterval(() => {
      if (AppState.currentState === "active") {
        void flushQueue().then(() =>
          Promise.all([loadHome(activeHomeId), refreshPendingAndHomes()]),
        );
      }
    }, 5000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void flushQueue().then(() =>
          Promise.all([loadHome(activeHomeId), refreshPendingAndHomes()]),
        );
      }
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [activeHomeId, flushQueue, loadHome, refreshPendingAndHomes, sessionToken]);

  const authenticate = useCallback(
    async (
      mode: "login" | "register",
      payload: {
        email: string;
        password: string;
        displayName?: string;
        inviteCode?: string;
      },
    ) => {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(`${apiBase}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          starterPack: true,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        user?: UserPublic;
        sessionToken?: string;
        households?: HouseholdSummary[];
        pendingInvites?: InvitationInfo[];
        activeHouseholdId?: string | null;
        error?: string;
      };
      if (!res.ok || !body.sessionToken || !body.user) {
        throw new Error(body.error || "Could not sign in.");
      }

      tokenRef.current = body.sessionToken;
      setSessionToken(body.sessionToken);
      setUser(body.user);
      setHouseholds(body.households ?? []);
      setPendingInvites(body.pendingInvites ?? []);
      await AsyncStorage.setItem(SESSION_KEY, body.sessionToken);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(body.user));

      const targetHome = body.activeHouseholdId ?? body.households?.[0]?.id ?? null;
      homeIdRef.current = targetHome;
      setActiveHomeId(targetHome);
      if (targetHome) {
        await AsyncStorage.setItem(ACTIVE_HOME_KEY, targetHome);
        await loadHome(targetHome, body.sessionToken);
      }
      successHaptic();
    },
    [apiBase, loadHome],
  );

  const signInWithGoogle = useCallback(
    async (inviteCode?: string) => {
      const providersRes = await fetch(`${apiBase}/api/auth/providers`);
      const providers = (await providersRes.json().catch(() => ({}))) as {
        google?: boolean;
      };
      if (!providers.google) {
        throw new Error(
          locale === "vi"
            ? "Chưa cấu hình Google OAuth. Hãy thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trên Vercel."
            : "Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel.",
        );
      }

      const redirectUri = Linking.createURL("auth-callback");
      const params = new URLSearchParams({
        platform: "mobile",
        redirectUri,
      });
      if (inviteCode && inviteCode.trim()) {
        params.set("inviteCode", inviteCode.trim().toUpperCase());
      }

      const startUrl = `${apiBase}/api/auth/google/start?${params.toString()}`;
      const result = await WebBrowser.openAuthSessionAsync(startUrl, redirectUri);
      if (result.type !== "success" || !result.url) {
        throw new Error(
          locale === "vi"
            ? "Bạn đã hủy đăng nhập Google."
            : "Google sign-in was cancelled.",
        );
      }

      const parsed = Linking.parse(result.url);
      const errorParam =
        typeof parsed.queryParams?.error === "string"
          ? parsed.queryParams.error
          : "";
      if (errorParam) {
        if (errorParam === "neon_domain_untrusted") {
          throw new Error(
            locale === "vi"
              ? "Tên miền chưa được bật trong Neon Auth. Hãy thêm https://home-shelf-psi.vercel.app vào Trusted Domains trên Neon Console."
              : "This site domain is not enabled in Neon Auth yet. Add https://home-shelf-psi.vercel.app to Trusted Domains in Neon Console.",
          );
        }
        if (errorParam === "google_not_configured") {
          throw new Error(
            locale === "vi"
              ? "Chưa cấu hình đăng nhập Google trên máy chủ."
              : "Google sign-in is not configured on the server yet.",
          );
        }
        if (errorParam === "google_cancelled") {
          throw new Error(
            locale === "vi"
              ? "Bạn đã hủy đăng nhập Google."
              : "Google sign-in was cancelled.",
          );
        }
        throw new Error(
          locale === "vi"
            ? "Đăng nhập Google chưa thành công."
            : "Google sign-in failed. Please try again.",
        );
      }
      const exchangeCode =
        typeof parsed.queryParams?.code === "string"
          ? parsed.queryParams.code
          : "";
      if (!exchangeCode) {
        throw new Error(
          locale === "vi"
            ? "Thiếu mã đăng nhập Google."
            : "Missing Google sign-in code.",
        );
      }

      const exchangeRes = await fetch(`${apiBase}/api/auth/google/exchange`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: exchangeCode }),
      });
      const body = (await exchangeRes.json().catch(() => ({}))) as {
        user?: UserPublic;
        sessionToken?: string;
        households?: HouseholdSummary[];
        pendingInvites?: InvitationInfo[];
        activeHouseholdId?: string | null;
        error?: string;
      };
      if (!exchangeRes.ok || !body.sessionToken || !body.user) {
        throw new Error(body.error || "Could not finish Google sign-in.");
      }

      tokenRef.current = body.sessionToken;
      setSessionToken(body.sessionToken);
      setUser(body.user);
      setHouseholds(body.households ?? []);
      setPendingInvites(body.pendingInvites ?? []);
      await AsyncStorage.setItem(SESSION_KEY, body.sessionToken);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(body.user));

      const targetHome = body.activeHouseholdId ?? body.households?.[0]?.id ?? null;
      homeIdRef.current = targetHome;
      setActiveHomeId(targetHome);
      if (targetHome) {
        await AsyncStorage.setItem(ACTIVE_HOME_KEY, targetHome);
        await loadHome(targetHome, body.sessionToken);
      }
      successHaptic();
    },
    [apiBase, loadHome, locale],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network failure on sign out.
    }
    await AsyncStorage.multiRemove([
      SESSION_KEY,
      USER_KEY,
      ACTIVE_HOME_KEY,
      QUEUE_KEY,
    ]);
    tokenRef.current = null;
    homeIdRef.current = null;
    dataRef.current = null;
    setSessionToken(null);
    setUser(null);
    setHouseholds([]);
    setPendingInvites([]);
    setActiveHomeId(null);
    setData(null);
    setMembers([]);
    setInvitations([]);
    setPendingCount(0);
    setIsOffline(false);
  }, [apiFetch]);

  const sendPatch = useCallback(
    async (itemId: string, patch: UpdateItemInput, nextItem: HouseholdItem) => {
      const current = dataRef.current;
      const homeId = homeIdRef.current;
      if (!current || !homeId) return;
      const stamped: HouseholdItem = {
        ...nextItem,
        ...(user?.displayName ? { updatedByName: user.displayName } : {}),
      };
      persistCache(homeId, {
        ...current,
        items: current.items.map((i) => (i.id === itemId ? stamped : i)),
        updatedAt: stamped.updatedAt,
      });

      try {
        const res = await apiFetch(
          `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
          { method: "PATCH", body: JSON.stringify(patch) },
        );
        if (!res.ok) throw new Error("Patch failed");
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        const q = await readQueue();
        if (q.length === 0) persistCache(homeId, saved);
      } catch {
        const q = await readQueue();
        await writeQueue([...q, { homeId, itemId, patch }]);
        setIsOffline(true);
      }
    },
    [apiFetch, persistCache, readQueue, user?.displayName, writeQueue],
  );

  const sendBatchPatches = useCallback(
    async (
      entries: Array<{
        itemId: string;
        patch: UpdateItemInput;
        nextItem: HouseholdItem;
      }>,
    ) => {
      const current = dataRef.current;
      const homeId = homeIdRef.current;
      if (!current || !homeId || entries.length === 0) return;
      const nextMap = new Map(
        entries.map((e) => [
          e.itemId,
          {
            ...e.nextItem,
            ...(user?.displayName ? { updatedByName: user.displayName } : {}),
          },
        ]),
      );
      persistCache(homeId, {
        ...current,
        items: current.items.map((i) => nextMap.get(i.id) ?? i),
        updatedAt: new Date().toISOString(),
      });

      try {
        const res = await apiFetch(
          `/api/homes/${encodeURIComponent(homeId)}/items/batch`,
          {
            method: "POST",
            body: JSON.stringify({
              updates: entries.map((e) => ({ itemId: e.itemId, patch: e.patch })),
            }),
          },
        );
        if (!res.ok) throw new Error("Batch patch failed");
        const saved = (await res.json()) as HouseholdData;
        setIsOffline(false);
        const q = await readQueue();
        if (q.length === 0) persistCache(homeId, saved);
      } catch {
        const q = await readQueue();
        await writeQueue([
          ...q,
          ...entries.map((e) => ({ homeId, itemId: e.itemId, patch: e.patch })),
        ]);
        setIsOffline(true);
      }
    },
    [apiFetch, persistCache, readQueue, user?.displayName, writeQueue],
  );

  const stepDown = useCallback(
    (item: HouseholdItem) => {
      const next = decrementItem(item);
      if (next === item) return;
      lightHaptic();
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
      lightHaptic();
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
      lightHaptic();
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
      successHaptic();
      const patch: UpdateItemInput =
        item.trackingMode === "level"
          ? { levelStatus: "plenty" }
          : { quantity: next.quantity };
      void sendPatch(item.id, patch, next);
      const name = getLocalizedItemName(item, locale);
      showToast(
        item.trackingMode === "level"
          ? formatMessage(t.toastRestockedLevel, { name })
          : formatMessage(t.toastRestockedCount, { name, count: next.quantity }),
        item.id,
        item,
        item.trackingMode === "count",
      );
    },
    [locale, sendPatch, showToast, t.toastRestockedCount, t.toastRestockedLevel],
  );

  const markManyBought = useCallback(
    (items: HouseholdItem[]) => {
      if (items.length === 0) return;
      successHaptic();
      const entries = items.map((item) => {
        const nextItem = markItemBought(item);
        const patch: UpdateItemInput =
          item.trackingMode === "level"
            ? { levelStatus: "plenty" }
            : { quantity: nextItem.quantity };
        return { itemId: item.id, patch, nextItem };
      });
      void sendBatchPatches(entries);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({
        id: Date.now(),
        message: formatMessage(t.toastRestockedMany, { count: items.length }),
        itemId: items[0].id,
        previousItem: items[0],
        previousItems: items,
        canBumpPlusOne: false,
      });
      toastTimerRef.current = setTimeout(() => setToast(null), 5000);
    },
    [sendBatchPatches, t.toastRestockedMany],
  );

  const undoLast = useCallback(() => {
    if (!toast) return;
    lightHaptic();
    const prevItems = toast.previousItems;
    const prev = toast.previousItem;
    dismissToast();
    if (prevItems && prevItems.length > 0) {
      const entries = prevItems.map((it) => {
        const patch: UpdateItemInput =
          it.trackingMode === "level"
            ? { levelStatus: it.levelStatus }
            : { quantity: it.quantity };
        return { itemId: it.id, patch, nextItem: it };
      });
      void sendBatchPatches(entries);
      return;
    }
    const patch: UpdateItemInput =
      prev.trackingMode === "level"
        ? { levelStatus: prev.levelStatus }
        : { quantity: prev.quantity };
    void sendPatch(prev.id, patch, prev);
  }, [dismissToast, sendBatchPatches, sendPatch, toast]);

  const bumpToastPlusOne = useCallback(() => {
    if (!toast || !dataRef.current) return;
    const current = dataRef.current.items.find((i) => i.id === toast.itemId);
    if (!current || current.trackingMode !== "count") return;
    lightHaptic();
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
    async (input: CreateItemInput) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(`/api/homes/${encodeURIComponent(homeId)}/items`, {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not add item.");
      }
      persistCache(homeId, (await res.json()) as HouseholdData);
      successHaptic();
    },
    [apiFetch, persistCache],
  );

  const editItem = useCallback(
    async (itemId: string, patch: UpdateItemInput) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
        { method: "PATCH", body: JSON.stringify(patch) },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not save item.");
      }
      persistCache(homeId, (await res.json()) as HouseholdData);
      successHaptic();
    },
    [apiFetch, persistCache],
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/items/${encodeURIComponent(itemId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) throw new Error("Could not delete item.");
      persistCache(homeId, (await res.json()) as HouseholdData);
      lightHaptic();
    },
    [apiFetch, persistCache],
  );

  const addRoom = useCallback(
    async (name: string): Promise<{ rooms: Room[] }> => {
      const homeId = homeIdRef.current;
      if (!homeId) return { rooms: [] };
      const res = await apiFetch(`/api/homes/${encodeURIComponent(homeId)}/rooms`, {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Could not add room.");
      }
      const saved = (await res.json()) as HouseholdData;
      persistCache(homeId, saved);
      return { rooms: saved.rooms };
    },
    [apiFetch, persistCache],
  );

  const loadStarterItems = useCallback(async () => {
    const homeId = homeIdRef.current;
    if (!homeId) return;
    const res = await apiFetch(`/api/homes/${encodeURIComponent(homeId)}`, {
      method: "PATCH",
      body: JSON.stringify({ loadStarterPack: true }),
    });
    if (res.ok) {
      const body = (await res.json()) as { household: HouseholdData };
      persistCache(homeId, body.household);
      successHaptic();
    }
  }, [apiFetch, persistCache]);

  const createInvite = useCallback(
    async (invitedEmail: string, inviteRole: MemberRole): Promise<InvitationInfo> => {
      const homeId = homeIdRef.current;
      if (!homeId) throw new Error("No active home.");
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/invitations`,
        {
          method: "POST",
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
      successHaptic();
      return body.invitation;
    },
    [apiFetch],
  );

  const revokeInvite = useCallback(
    async (inviteId: string) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/invitations/${encodeURIComponent(inviteId)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        const body = (await res.json()) as { invitations: InvitationInfo[] };
        setInvitations(body.invitations);
      }
    },
    [apiFetch],
  );

  const acceptInvite = useCallback(
    async (code: string) => {
      const res = await apiFetch(
        `/api/invitations/${encodeURIComponent(code.trim())}/accept`,
        { method: "POST" },
      );
      const body = (await res.json().catch(() => ({}))) as {
        households?: HouseholdSummary[];
        pendingInvites?: InvitationInfo[];
        activeHouseholdId?: string;
        error?: string;
      };
      if (!res.ok || !body.activeHouseholdId) {
        throw new Error(body.error || "Could not join with that code.");
      }
      setHouseholds(body.households ?? []);
      setPendingInvites(body.pendingInvites ?? []);
      homeIdRef.current = body.activeHouseholdId;
      setActiveHomeId(body.activeHouseholdId);
      await AsyncStorage.setItem(ACTIVE_HOME_KEY, body.activeHouseholdId);
      await loadHome(body.activeHouseholdId);
      successHaptic();
    },
    [apiFetch, loadHome],
  );

  const updateMemberRole = useCallback(
    async (targetUserId: string, nextRole: MemberRole) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/members/${encodeURIComponent(targetUserId)}`,
        { method: "PATCH", body: JSON.stringify({ role: nextRole }) },
      );
      const body = (await res.json().catch(() => ({}))) as {
        members?: HouseholdMemberInfo[];
        error?: string;
      };
      if (!res.ok) throw new Error(body.error || "Could not change role.");
      if (body.members) setMembers(body.members);
    },
    [apiFetch],
  );

  const removeMember = useCallback(
    async (targetUserId: string) => {
      const homeId = homeIdRef.current;
      if (!homeId) return;
      const res = await apiFetch(
        `/api/homes/${encodeURIComponent(homeId)}/members/${encodeURIComponent(targetUserId)}`,
        { method: "DELETE" },
      );
      const body = (await res.json().catch(() => ({}))) as {
        members?: HouseholdMemberInfo[];
        error?: string;
      };
      if (!res.ok) throw new Error(body.error || "Could not remove member.");
      if (targetUserId === user?.id) {
        await loadMe(tokenRef.current, null);
      } else if (body.members) {
        setMembers(body.members);
      }
    },
    [apiFetch, loadMe, user?.id],
  );

  const selectHome = useCallback(
    async (homeId: string) => {
      homeIdRef.current = homeId;
      setActiveHomeId(homeId);
      await AsyncStorage.setItem(ACTIVE_HOME_KEY, homeId);
      await loadHome(homeId);
    },
    [loadHome],
  );

  const createHome = useCallback(
    async (name: string) => {
      const res = await apiFetch("/api/homes", {
        method: "POST",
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
      setHouseholds(body.households ?? []);
      homeIdRef.current = body.activeHouseholdId;
      setActiveHomeId(body.activeHouseholdId);
      await AsyncStorage.setItem(ACTIVE_HOME_KEY, body.activeHouseholdId);
      await loadHome(body.activeHouseholdId);
      successHaptic();
    },
    [apiFetch, loadHome],
  );

  return {
    apiBase,
    hydrating,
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
    authenticate,
    signInWithGoogle,
    logout,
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
  };
}
