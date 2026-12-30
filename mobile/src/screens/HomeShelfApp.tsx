import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  countItemsToBuy,
  matchesItemSearch,
  needsBuying,
} from "../domain/stock";
import type { HouseholdItem } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import {
  formatMessage,
  getLocalizedItemName,
  getLocalizedRoomName,
} from "../i18n/translations";
import { useAuthHouseholdStore } from "../store/useAuthHouseholdStore";
import { useTheme } from "../theme/ThemeContext";
import { RADIUS, type ThemeColors } from "../theme/tokens";
import { AuthScreen } from "../components/AuthScreen";
import {
  BasketNavIcon,
  CloseIcon,
  HomeNavIcon,
  PlusIcon,
  SearchIcon,
  ShareIcon,
  SlidersIcon,
} from "../components/HouseholdIcons";
import { ItemCard } from "../components/ItemCard";
import { ItemEditorModal } from "../components/ItemEditorModal";
import { LanguageToggle } from "../components/LanguageToggle";
import { ThemeToggle } from "../components/ThemeToggle";
import { MembersInviteModal } from "../components/MembersInviteModal";
import { ToBuyView } from "../components/ToBuyView";
import { UndoToast } from "../components/UndoToast";

type TabId = "home" | "buy";
const FILTER_ALL = "all";
const FILTER_BUY = "need-to-buy";

export function HomeShelfApp() {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isVi = locale === "vi";
  const store = useAuthHouseholdStore(locale);

  const [tab, setTab] = useState<TabId>("home");
  const [selectedRoom, setSelectedRoom] = useState<string>(FILTER_ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [organizeMode, setOrganizeMode] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HouseholdItem | null>(null);
  const [showRoomAdder, setShowRoomAdder] = useState(false);
  const [roomInput, setRoomInput] = useState("");
  const [roomError, setRoomError] = useState<string | null>(null);

  const roomNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const room of store.data?.rooms ?? []) {
      map[room.id] = getLocalizedRoomName(room, locale);
    }
    return map;
  }, [locale, store.data?.rooms]);

  const toBuyCount = useMemo(
    () => (store.data ? countItemsToBuy(store.data.items) : 0),
    [store.data],
  );

  const visibleItems = useMemo(() => {
    if (!store.data) return [];
    const sorted = [...store.data.items].sort((a, b) => a.order - b.order);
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
  }, [locale, roomNames, searchQuery, selectedRoom, store.data]);

  if (store.hydrating) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>{t.openingSaved}</Text>
      </View>
    );
  }

  if (!store.user) {
    return (
      <AuthScreen
        onAuthenticate={store.authenticate}
        onGoogleSignIn={store.signInWithGoogle}
      />
    );
  }

  if (!store.data || !store.activeHomeId) {
    return (
      <View style={styles.loadingScreen}>
        <Text style={styles.emptyTitle}>{t.emptyShelfTitle}</Text>
        <Pressable
          onPress={() => void store.createHome("Our Home")}
          style={styles.emptyPrimaryBtn}
        >
          <Text style={styles.emptyPrimaryText}>{t.startStarter}</Text>
        </Pressable>
      </View>
    );
  }

  const data = store.data;
  const bottomBarHeight = 70 + Math.max(insets.bottom, 8);
  const summaryText =
    toBuyCount === 1
      ? formatMessage(t.itemsToBuySingular, { count: toBuyCount })
      : formatMessage(t.itemsToBuyPlural, { count: toBuyCount });

  const defaultEditorRoom =
    selectedRoom !== FILTER_ALL && selectedRoom !== FILTER_BUY
      ? selectedRoom
      : (data.rooms[0]?.id ?? "bathroom");

  async function handleQuickAddRoom() {
    const trimmed = roomInput.trim();
    if (!trimmed) {
      setRoomError(t.roomNameRequired);
      return;
    }
    setRoomError(null);
    await store.addRoom(trimmed);
    setRoomInput("");
    setShowRoomAdder(false);
  }

  const listHeader = (
    <View style={styles.listHeader}>
      {store.pendingInvites.length > 0 ? (
        <View style={styles.inviteBanner}>
          <Text style={styles.inviteBannerText} numberOfLines={2}>
            {isVi
              ? `Được mời vào "${store.pendingInvites[0].householdName ?? "Home"}"`
              : `Invited to "${store.pendingInvites[0].householdName ?? "Home"}"`}
          </Text>
          <Pressable
            onPress={() => void store.acceptInvite(store.pendingInvites[0].code)}
            style={styles.inviteAcceptBtn}
          >
            <Text style={styles.inviteAcceptText}>{isVi ? "Tham gia" : "Join"}</Text>
          </Pressable>
        </View>
      ) : null}

      {toBuyCount > 0 && !organizeMode ? (
        <Pressable
          onPress={() => setTab("buy")}
          style={({ pressed }) => [
            styles.summaryBanner,
            pressed ? styles.bannerPressed : null,
          ]}
        >
          <View style={styles.summaryLeft}>
            <View style={styles.summaryDot} />
            <Text style={styles.summaryText}>{summaryText}</Text>
          </View>
          <Text style={styles.summaryLink}>{t.openToBuy}</Text>
        </Pressable>
      ) : null}

      {organizeMode ? (
        <View style={styles.organizeBox}>
          <Text style={styles.organizeHint}>{t.organizeHint}</Text>
          <View style={styles.organizeBtns}>
            <Pressable
              onPress={() => {
                setEditingItem(null);
                setEditorOpen(true);
              }}
              style={styles.addItemBtn}
            >
              <PlusIcon size={17} color={colors.white} />
              <Text style={styles.addItemText}>{t.addItem}</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowRoomAdder((prev) => !prev)}
              style={styles.addRoomBtn}
            >
              <PlusIcon size={17} color={colors.ink} />
              <Text style={styles.addRoomText}>{t.addRoom}</Text>
            </Pressable>
          </View>

          {showRoomAdder ? (
            <View style={styles.roomForm}>
              <View style={styles.roomRow}>
                <TextInput
                  value={roomInput}
                  onChangeText={setRoomInput}
                  placeholder={t.roomNamePlaceholder}
                  placeholderTextColor={colors.inkMuted}
                  style={styles.roomInput}
                />
                <Pressable
                  onPress={() => void handleQuickAddRoom()}
                  style={styles.saveRoomBtn}
                >
                  <Text style={styles.saveRoomText}>{t.save}</Text>
                </Pressable>
              </View>
              {roomError ? <Text style={styles.roomError}>{roomError}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {data.items.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          <FilterChip
            label={t.filterAll}
            selected={selectedRoom === FILTER_ALL}
            onPress={() => setSelectedRoom(FILTER_ALL)}
            styles={styles}
          />
          <FilterChip
            label={
              toBuyCount > 0
                ? formatMessage(t.filterToBuyCount, { count: toBuyCount })
                : t.filterLowOut
            }
            selected={selectedRoom === FILTER_BUY}
            onPress={() => setSelectedRoom(FILTER_BUY)}
            styles={styles}
          />
          {data.rooms.map((room) => (
            <FilterChip
              key={room.id}
              label={roomNames[room.id] ?? room.name}
              selected={selectedRoom === room.id}
              onPress={() => setSelectedRoom(room.id)}
              styles={styles}
            />
          ))}
        </ScrollView>
      ) : null}
      {data.items.length >= 10 ? (
        <View style={styles.searchWrap}>
          <SearchIcon size={16} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={colors.inkMuted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {searchQuery ? (
            <Pressable
              onPress={() => setSearchQuery("")}
              accessibilityRole="button"
              accessibilityLabel={t.clearSearchAria}
              style={styles.searchClearBtn}
            >
              <CloseIcon size={15} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {data.name}
          </Text>
          {store.isOffline ? (
            <Text style={styles.syncNote}>
              {store.pendingCount > 0
                ? formatMessage(
                    store.pendingCount === 1
                      ? t.offlinePendingSingular
                      : t.offlinePendingPlural,
                    { count: store.pendingCount },
                  )
                : t.offlineSavedOnPhone}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerActions}>
          <ThemeToggle />
          <LanguageToggle />
          <Pressable
            onPress={() => setPeopleOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={isVi ? "Người nhà và mời thêm" : "People and invites"}
            style={styles.headerBtn}
          >
            <ShareIcon size={17} color={colors.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              setOrganizeMode((prev) => !prev);
              setShowRoomAdder(false);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: organizeMode }}
            style={[
              styles.organizeBtn,
              organizeMode ? styles.organizeBtnActive : null,
            ]}
          >
            <SlidersIcon
              size={16}
              color={organizeMode ? colors.inkInverse : colors.ink}
            />
            <Text
              style={[
                styles.organizeBtnText,
                organizeMode ? styles.organizeBtnTextActive : null,
              ]}
            >
              {organizeMode ? t.done : t.organize}
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === "home" ? (
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={listHeader}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: bottomBarHeight + 24 },
          ]}
          ItemSeparatorComponent={ItemSpacer}
          ListEmptyComponent={
            data.items.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t.emptyShelfTitle}</Text>
                <Text style={styles.emptyBody}>{t.emptyShelfBody}</Text>
                <Pressable
                  onPress={() => {
                    setEditingItem(null);
                    setEditorOpen(true);
                  }}
                  style={styles.emptyPrimaryBtn}
                >
                  <Text style={styles.emptyPrimaryText}>{t.addFirstItem}</Text>
                </Pressable>
                <Pressable
                  onPress={() => void store.loadStarterItems()}
                  style={styles.emptySecondaryBtn}
                >
                  <Text style={styles.emptySecondaryText}>
                    {t.loadStarterItems}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t.nothingHereTitle}</Text>
                <Text style={styles.emptyBody}>
                  {searchQuery.trim()
                    ? t.noSearchMatches
                    : selectedRoom === FILTER_BUY
                      ? t.nothingHereBuy
                      : t.nothingHereRoom}
                </Text>
                <Pressable
                  onPress={() => {
                    setSearchQuery("");
                    setSelectedRoom(FILTER_ALL);
                  }}
                  style={styles.emptySecondaryBtn}
                >
                  <Text style={styles.emptySecondaryText}>{t.showAllItems}</Text>
                </Pressable>
              </View>
            )
          }
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              roomName={roomNames[item.roomId] ?? t.homeFallback}
              showRoom={selectedRoom === FILTER_ALL || selectedRoom === FILTER_BUY}
              organizeMode={organizeMode}
              onDecrement={store.stepDown}
              onIncrement={store.stepUp}
              onSetLevel={store.updateLevel}
              onEdit={(selected) => {
                setEditingItem(selected);
                setEditorOpen(true);
              }}
            />
          )}
        />
      ) : (
        <ToBuyView
          items={data.items}
          roomNames={roomNames}
          homeName={data.name}
          bottomPadding={bottomBarHeight + 24}
          onMarkBought={store.markBought}
          onMarkManyBought={store.markManyBought}
          onGoHome={() => setTab("home")}
        />
      )}

      <UndoToast
        toast={store.toast}
        bottomOffset={bottomBarHeight + 10}
        onUndo={store.undoLast}
        onBumpPlusOne={store.bumpToastPlusOne}
      />

      <View
        style={[
          styles.tabBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        <Pressable
          onPress={() => setTab("home")}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === "home" }}
          style={[
            styles.tabBtn,
            tab === "home" ? styles.tabBtnActive : null,
          ]}
        >
          <HomeNavIcon
            size={21}
            color={tab === "home" ? colors.accent : colors.inkMuted}
          />
          <Text
            style={[
              styles.tabText,
              tab === "home" ? styles.tabTextActive : null,
            ]}
          >
            {t.tabHome}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab("buy")}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === "buy" }}
          style={[
            styles.tabBtn,
            tab === "buy" ? styles.tabBtnActive : null,
          ]}
        >
          <BasketNavIcon
            size={21}
            color={tab === "buy" ? colors.accent : colors.inkMuted}
          />
          <Text
            style={[
              styles.tabText,
              tab === "buy" ? styles.tabTextActive : null,
            ]}
          >
            {t.tabBuy}
          </Text>
          {toBuyCount > 0 ? (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{toBuyCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <ItemEditorModal
        visible={editorOpen}
        rooms={data.rooms}
        editingItem={editingItem}
        defaultRoomId={defaultEditorRoom}
        onClose={() => {
          setEditorOpen(false);
          setEditingItem(null);
        }}
        onCreate={store.addItem}
        onUpdate={store.editItem}
        onDelete={store.deleteItem}
        onAddRoom={store.addRoom}
      />

      <MembersInviteModal
        visible={peopleOpen}
        apiBase={store.apiBase}
        user={store.user}
        role={store.role}
        activeHomeId={store.activeHomeId}
        homeName={data.name}
        households={store.households}
        members={store.members}
        invitations={store.invitations}
        onClose={() => setPeopleOpen(false)}
        onCreateInvite={store.createInvite}
        onRevokeInvite={store.revokeInvite}
        onAcceptInvite={store.acceptInvite}
        onUpdateMemberRole={store.updateMemberRole}
        onRemoveMember={store.removeMember}
        onSelectHome={store.selectHome}
        onCreateHome={store.createHome}
        onLogout={store.logout}
      />
    </View>
  );
}

function ItemSpacer() {
  return <View style={{ height: 10 }} />;
}

function FilterChip({
  label,
  selected,
  onPress,
  styles,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected ? styles.chipActive : null]}
    >
      <Text style={[styles.chipText, selected ? styles.chipTextActive : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  loadingText: { fontSize: 14, color: colors.inkMuted },
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerLeft: { flex: 1, minWidth: 0 },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.3,
  },
  syncNote: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.lowInk,
    marginTop: 2,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  organizeBtn: {
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  organizeBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  organizeBtnText: { fontSize: 12, fontWeight: "700", color: colors.ink },
  organizeBtnTextActive: { color: colors.inkInverse },
  listContent: { paddingHorizontal: 16, paddingTop: 14 },
  listHeader: { gap: 12, marginBottom: 14 },
  itemSpacer: { height: 12 },
  inviteBanner: {
    backgroundColor: colors.plentyBg,
    borderWidth: 1,
    borderColor: colors.plentyBorder,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  inviteBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.plentyInk,
  },
  inviteAcceptBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: colors.plentyDot,
    justifyContent: "center",
  },
  inviteAcceptText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  summaryBanner: {
    minHeight: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: "rgba(200,90,50,0.28)",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerPressed: { opacity: 0.85 },
  summaryLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.accent },
  summaryText: { fontSize: 14, fontWeight: "700", color: colors.ink },
  summaryLink: { fontSize: 12, fontWeight: "700", color: colors.accent },
  organizeBox: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
  },
  organizeHint: { fontSize: 12, fontWeight: "600", color: colors.inkMuted },
  organizeBtns: { flexDirection: "row", gap: 8 },
  addItemBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addItemText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  addRoomBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addRoomText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  roomForm: { gap: 6 },
  roomRow: { flexDirection: "row", gap: 8 },
  roomInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.ink,
  },
  saveRoomBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: colors.ink,
    justifyContent: "center",
    alignItems: "center",
  },
  saveRoomText: { color: colors.inkInverse, fontSize: 14, fontWeight: "600" },
  roomError: { fontSize: 12, color: colors.outInk, fontWeight: "600" },
  filterStrip: { gap: 8, paddingRight: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.inkMuted },
  chipTextActive: { color: colors.inkInverse },
  emptyCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: RADIUS.lg,
    paddingVertical: 36,
    paddingHorizontal: 22,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 22, fontWeight: "700", color: colors.ink },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
    textAlign: "center",
    marginBottom: 6,
  },
  emptyPrimaryBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  emptyPrimaryText: { color: colors.white, fontSize: 14, fontWeight: "700" },
  emptySecondaryBtn: {
    width: "100%",
    minHeight: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  emptySecondaryText: { color: colors.ink, fontSize: 14, fontWeight: "600" },
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 10,
  },
  tabBtn: {
    flex: 1,
    minHeight: 54,
    borderRadius: RADIUS.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: "transparent",
  },
  tabBtnActive: {
    backgroundColor: colors.accentSoft,
    borderColor: "rgba(200,90,50,0.28)",
  },
  tabText: { fontSize: 14, fontWeight: "600", color: colors.inkMuted },
  tabTextActive: { color: colors.accent, fontWeight: "700" },
  tabBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  searchWrap: {
    marginTop: 10,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 8,
  },
  searchClearBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  });
}
