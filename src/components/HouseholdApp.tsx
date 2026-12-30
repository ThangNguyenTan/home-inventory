"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  countItemsToBuy,
  matchesItemSearch,
  needsBuying,
} from "@/lib/domain/stock";
import type { HouseholdItem } from "@/lib/domain/types";
import { clearActiveToken, useHousehold } from "@/lib/client/useHousehold";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { formatMessage, getLocalizedItemName, getLocalizedRoomName } from "@/lib/i18n/translations";
import {
  BasketNavIcon,
  CloseIcon,
  HomeNavIcon,
  PlusIcon,
  SearchIcon,
  ShareIcon,
  SlidersIcon,
} from "./icons/HouseholdIcons";
import { ItemCard } from "./ItemCard";
import { ItemEditorSheet } from "./ItemEditorSheet";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";
import { ShareSheet } from "./ShareSheet";
import { ToBuyView } from "./ToBuyView";
import { UndoToast } from "./UndoToast";

type TabId = "home" | "buy";
const FILTER_ALL = "all";
const FILTER_BUY = "need-to-buy";

export function HouseholdApp({ token }: { token: string }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const {
    data,
    loading,
    notFound,
    error,
    isOffline,
    pendingCount,
    toast,
    retry,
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
  } = useHousehold(token, locale);

  const [tab, setTab] = useState<TabId>("home");
  const [selectedRoom, setSelectedRoom] = useState<string>(FILTER_ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [organizeMode, setOrganizeMode] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HouseholdItem | null>(null);

  const [showRoomAdder, setShowRoomAdder] = useState(false);
  const [roomInput, setRoomInput] = useState("");
  const [roomError, setRoomError] = useState<string | null>(null);
  const [loadingStarter, setLoadingStarter] = useState(false);

  const roomNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const room of data?.rooms ?? []) {
      map[room.id] = getLocalizedRoomName(room, locale);
    }
    return map;
  }, [data?.rooms, locale]);

  const toBuyCount = useMemo(
    () => (data ? countItemsToBuy(data.items) : 0),
    [data],
  );

  const visibleItems = useMemo(() => {
    if (!data) return [];
    const sorted = [...data.items].sort((a, b) => a.order - b.order);
    const byRoom =
      selectedRoom === FILTER_ALL
        ? sorted
        : selectedRoom === FILTER_BUY
          ? sorted.filter(needsBuying)
          : sorted.filter((item) => item.roomId === selectedRoom);
    if (!searchQuery.trim()) return byRoom;
    return byRoom.filter((item) =>
      matchesItemSearch(
        item,
        searchQuery,
        getLocalizedItemName(item, locale),
        roomNames[item.roomId] ?? "",
      ),
    );
  }, [data, locale, roomNames, searchQuery, selectedRoom]);

  async function handleQuickAddRoom(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = roomInput.trim();
    if (!trimmed) {
      setRoomError(t.roomNameRequired);
      return;
    }
    try {
      setRoomError(null);
      await addRoom(trimmed);
      setRoomInput("");
      setShowRoomAdder(false);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : t.roomAddError);
    }
  }

  async function handleLoadStarter() {
    setLoadingStarter(true);
    try {
      await loadStarterItems();
    } finally {
      setLoadingStarter(false);
    }
  }

  async function handleRotateLink(): Promise<string> {
    const newToken = await rotateLink();
    router.replace(`/h/${encodeURIComponent(newToken)}`);
    return newToken;
  }

  if (loading && !data) {
    return (
      <main className="min-h-dvh max-w-lg mx-auto px-4 py-6">
        <div className="h-9 w-40 rounded-xl bg-border/60 animate-pulse" />
        <div className="mt-5 flex gap-2">
          <div className="h-10 w-16 rounded-full bg-border/60 animate-pulse" />
          <div className="h-10 w-24 rounded-full bg-border/60 animate-pulse" />
          <div className="h-10 w-24 rounded-full bg-border/60 animate-pulse" />
        </div>
        <div className="mt-5 space-y-3">
          {[0, 1, 2].map((key) => (
            <div
              key={key}
              className="h-32 rounded-2xl bg-card border border-border animate-pulse"
            />
          ))}
        </div>
        <p className="mt-4 text-center text-sm text-ink-muted">
          {t.loadingList}
        </p>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="min-h-dvh max-w-lg mx-auto px-5 py-16 flex flex-col items-center text-center justify-center">
        <h1 className="font-display text-3xl font-semibold text-ink">
          {t.notFoundTitle}
        </h1>
        <p className="mt-3 text-sm text-ink-muted max-w-xs">
          {t.notFoundBody}
        </p>
        <button
          type="button"
          onClick={() => {
            clearActiveToken();
            router.push("/");
          }}
          className="mt-6 min-h-12 px-6 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm"
        >
          {t.goToStart}
        </button>
      </main>
    );
  }

  if (error && !data) {
    return (
      <main className="min-h-dvh max-w-lg mx-auto px-5 py-16 flex flex-col items-center text-center justify-center">
        <h1 className="font-display text-2xl font-semibold text-ink">
          {t.loadErrorTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-muted max-w-xs">{error}</p>
        <button
          type="button"
          onClick={() => void retry()}
          className="mt-6 min-h-12 px-6 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm"
        >
          {t.tryAgain}
        </button>
      </main>
    );
  }

  if (!data) return null;

  const defaultEditorRoom =
    selectedRoom !== FILTER_ALL && selectedRoom !== FILTER_BUY
      ? selectedRoom
      : (data.rooms[0]?.id ?? "bathroom");

  const summaryText =
    toBuyCount === 1
      ? formatMessage(t.itemsToBuySingular, { count: toBuyCount })
      : formatMessage(t.itemsToBuyPlural, { count: toBuyCount });

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="max-w-lg mx-auto px-4 pb-28">
        <header className="sticky top-0 z-20 bg-canvas/95 backdrop-blur-xs pt-4 pb-3 border-b border-border/70">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink tracking-tight truncate">
                {t.appName}
              </h1>
              {(isOffline || pendingCount > 0) && (
                <p className="text-xs font-semibold text-low-ink mt-0.5">
                  {pendingCount > 0
                    ? formatMessage(
                        pendingCount === 1
                          ? t.offlineSavedChangesSingular
                          : t.offlineSavedChangesPlural,
                        { count: pendingCount },
                      )
                    : t.offlineCached}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <ThemeToggle />
              <LanguageToggle />
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label={t.shareAria}
                className="min-h-11 px-2.5 sm:px-3 rounded-xl bg-card border border-border text-ink text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-accent-soft transition"
              >
                <ShareIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{t.share}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrganizeMode((prev) => !prev);
                  setShowRoomAdder(false);
                }}
                aria-pressed={organizeMode}
                className={`min-h-11 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  organizeMode
                    ? "bg-ink text-ink-inverse border-ink"
                    : "bg-card text-ink border-border hover:bg-accent-soft"
                }`}
              >
                <SlidersIcon className="w-4 h-4" />
                <span>{organizeMode ? t.done : t.organize}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mt-4">
          {tab === "home" ? (
            <>
              {toBuyCount > 0 && !organizeMode && (
                <button
                  type="button"
                  onClick={() => setTab("buy")}
                  className="w-full mb-4 min-h-12 px-4 rounded-2xl bg-accent-soft border border-accent/25 text-ink flex items-center justify-between gap-3 hover:bg-accent-soft/80 transition"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                    <span className="w-2.5 h-2.5 rounded-full bg-accent" aria-hidden="true" />
                    <span>{summaryText}</span>
                  </span>
                  <span className="text-xs font-bold text-accent">
                    {t.openToBuy}
                  </span>
                </button>
              )}

              {organizeMode && (
                <section className="mb-4 rounded-2xl bg-card border border-border p-3.5 space-y-3">
                  <p className="text-xs font-semibold text-ink-muted">
                    {t.organizeHint}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setEditorOpen(true);
                      }}
                      className="min-h-12 rounded-xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span>{t.addItem}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRoomAdder((prev) => !prev)}
                      aria-expanded={showRoomAdder}
                      className="min-h-12 rounded-xl bg-canvas border border-border text-ink font-semibold text-sm inline-flex items-center justify-center gap-1.5 hover:bg-accent-soft"
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span>{t.addRoom}</span>
                    </button>
                  </div>

                  {showRoomAdder && (
                    <form onSubmit={(e) => void handleQuickAddRoom(e)} className="space-y-2">
                      <div className="flex gap-2">
                        <label htmlFor="quick-room-input" className="sr-only">
                          {t.roomNameLabel}
                        </label>
                        <input
                          id="quick-room-input"
                          type="text"
                          value={roomInput}
                          onChange={(e) => setRoomInput(e.target.value)}
                          placeholder={t.roomNamePlaceholder}
                          className="flex-1 min-h-11 rounded-xl bg-canvas border border-border px-3.5 text-sm text-ink"
                        />
                        <button
                          type="submit"
                          className="min-h-11 px-4 rounded-xl bg-ink text-ink-inverse font-semibold text-sm"
                        >
                          {t.save}
                        </button>
                      </div>
                      {roomError && (
                        <p className="text-xs font-medium text-out-ink">{roomError}</p>
                      )}
                    </form>
                  )}
                </section>
              )}

              {data.items.length > 0 && (
                <div
                  className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
                  role="tablist"
                  aria-label={t.filterByRoomAria}
                >
                  <FilterChip
                    label={t.filterAll}
                    selected={selectedRoom === FILTER_ALL}
                    onClick={() => setSelectedRoom(FILTER_ALL)}
                  />
                  <FilterChip
                    label={
                      toBuyCount > 0
                        ? formatMessage(t.filterToBuyCount, { count: toBuyCount })
                        : t.filterLowOut
                    }
                    selected={selectedRoom === FILTER_BUY}
                    onClick={() => setSelectedRoom(FILTER_BUY)}
                  />
                  {data.rooms.map((room) => (
                    <FilterChip
                      key={room.id}
                      label={roomNames[room.id] ?? room.name}
                      selected={selectedRoom === room.id}
                      onClick={() => setSelectedRoom(room.id)}
                    />
                  ))}
                </div>
              )}

              {data.items.length >= 10 && (
                <div className="mb-3 relative flex items-center">
                  <SearchIcon className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.searchPlaceholder}
                    className="w-full min-h-11 rounded-xl bg-card border border-border pl-10 pr-10 text-sm text-ink"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label={t.clearSearchAria}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-ink-muted hover:text-ink absolute right-1"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              {data.items.length === 0 ? (
                <section className="py-12 px-6 text-center rounded-2xl bg-card border border-border">
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {t.emptyShelfTitle}
                  </h2>
                  <p className="mt-2 text-sm text-ink-muted max-w-xs mx-auto">
                    {t.emptyShelfBody}
                  </p>
                  <div className="mt-6 flex flex-col gap-2.5 max-w-xs mx-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setEditorOpen(true);
                      }}
                      className="w-full min-h-12 rounded-2xl bg-accent hover:bg-accent-hover text-white font-semibold text-sm"
                    >
                      {t.addFirstItem}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLoadStarter()}
                      disabled={loadingStarter}
                      className="w-full min-h-12 rounded-2xl bg-canvas border border-border text-ink font-semibold text-sm hover:bg-accent-soft disabled:opacity-60"
                    >
                      {loadingStarter ? t.loadingStarter : t.loadStarterItems}
                    </button>
                  </div>
                </section>
              ) : visibleItems.length === 0 ? (
                <section className="py-10 px-6 text-center rounded-2xl bg-card border border-border">
                  <h2 className="font-display text-xl font-semibold text-ink">
                    {t.nothingHereTitle}
                  </h2>
                  <p className="mt-2 text-sm text-ink-muted">
                    {searchQuery.trim()
                      ? t.noSearchMatches
                      : selectedRoom === FILTER_BUY
                        ? t.nothingHereBuy
                        : t.nothingHereRoom}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedRoom(FILTER_ALL);
                    }}
                    className="mt-4 min-h-11 px-5 rounded-xl bg-canvas border border-border text-ink font-semibold text-sm hover:bg-accent-soft"
                  >
                    {t.showAllItems}
                  </button>
                </section>
              ) : (
                <div className="space-y-3">
                  {visibleItems.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      roomName={roomNames[item.roomId] ?? t.homeFallback}
                      showRoom={selectedRoom === FILTER_ALL || selectedRoom === FILTER_BUY}
                      organizeMode={organizeMode}
                      onDecrement={stepDown}
                      onIncrement={stepUp}
                      onSetLevel={updateLevel}
                      onEdit={(selected) => {
                        setEditingItem(selected);
                        setEditorOpen(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <ToBuyView
              items={data.items}
              roomNames={roomNames}
              homeName={data.name}
              onMarkBought={markBought}
              onMarkManyBought={markManyBought}
              onGoHome={() => setTab("home")}
            />
          )}
        </main>
      </div>

      <UndoToast
        toast={toast}
        onUndo={undoLast}
        onBumpPlusOne={bumpToastPlusOne}
      />

      <nav
        aria-label={t.navAria}
        className="fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur-xs border-t border-border pb-safe"
      >
        <div className="max-w-lg mx-auto px-4 pt-2 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setTab("home")}
            aria-current={tab === "home" ? "page" : undefined}
            className={`min-h-14 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold transition ${
              tab === "home"
                ? "bg-accent-soft text-accent border border-accent/25 font-bold"
                : "text-ink-muted hover:text-ink hover:bg-canvas border border-transparent"
            }`}
          >
            <HomeNavIcon className="w-5 h-5" />
            <span>{t.tabHome}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("buy")}
            aria-current={tab === "buy" ? "page" : undefined}
            className={`min-h-14 rounded-2xl flex items-center justify-center gap-2 text-sm font-semibold transition ${
              tab === "buy"
                ? "bg-accent-soft text-accent border border-accent/25 font-bold"
                : "text-ink-muted hover:text-ink hover:bg-canvas border border-transparent"
            }`}
          >
            <BasketNavIcon className="w-5 h-5" />
            <span>{t.tabBuy}</span>
            {toBuyCount > 0 && (
              <span className="min-w-6 h-6 px-1.5 rounded-full bg-accent text-white text-xs font-bold inline-flex items-center justify-center tabular-nums">
                {toBuyCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      <ItemEditorSheet
        open={editorOpen}
        rooms={data.rooms}
        editingItem={editingItem}
        defaultRoomId={defaultEditorRoom}
        onClose={() => {
          setEditorOpen(false);
          setEditingItem(null);
        }}
        onCreate={addItem}
        onUpdate={editItem}
        onDelete={deleteItem}
        onAddRoom={addRoom}
      />

      <ShareSheet
        open={shareOpen}
        token={token}
        onClose={() => setShareOpen(false)}
        onRotateLink={handleRotateLink}
      />
    </div>
  );
}

function FilterChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={`min-h-10 px-4 rounded-full border text-sm font-semibold whitespace-nowrap shrink-0 transition ${
        selected
          ? "bg-ink text-ink-inverse border-ink"
          : "bg-card text-ink-muted border-border hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}
