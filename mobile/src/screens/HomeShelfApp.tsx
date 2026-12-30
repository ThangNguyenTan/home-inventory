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
import { countItemsToBuy, needsBuying } from "../domain/stock";
import type { HouseholdItem } from "../domain/types";
import { useLocale } from "../i18n/LocaleContext";
import { formatMessage, getLocalizedRoomName } from "../i18n/translations";
import { useAuthHouseholdStore } from "../store/useAuthHouseholdStore";
import { COLORS, RADIUS } from "../theme/tokens";
import { AuthScreen } from "../components/AuthScreen";
import {
  BasketNavIcon,
  HomeNavIcon,
  PlusIcon,
  ShareIcon,
  SlidersIcon,
} from "../components/HouseholdIcons";
import { ItemCard } from "../components/ItemCard";
import { ItemEditorModal } from "../components/ItemEditorModal";
import { LanguageToggle } from "../components/LanguageToggle";
import { MembersInviteModal } from "../components/MembersInviteModal";
import { ToBuyView } from "../components/ToBuyView";
import { UndoToast } from "../components/UndoToast";

type TabId = "home" | "buy";
const FILTER_ALL = "all";
const FILTER_BUY = "need-to-buy";

export function HomeShelfApp() {
  const insets = useSafeAreaInsets();
  const { locale, t } = useLocale();
  const isVi = locale === "vi";
  const store = useAuthHouseholdStore(locale);

  const [tab, setTab] = useState<TabId>("home");
  const [selectedRoom, setSelectedRoom] = useState<string>(FILTER_ALL);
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
    if (selectedRoom === FILTER_ALL) return sorted;
    if (selectedRoom === FILTER_BUY) return sorted.filter(needsBuying);
    return sorted.filter((item) => item.roomId === selectedRoom);
  }, [selectedRoom, store.data]);

  if (store.hydrating) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.accent} />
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
              <PlusIcon size={17} color={COLORS.white} />
              <Text style={styles.addItemText}>{t.addItem}</Text>
            </Pressable>
            <Pressable
              onPress={() => setShowRoomAdder((prev) => !prev)}
              style={styles.addRoomBtn}
            >
              <PlusIcon size={17} color={COLORS.ink} />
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
                  placeholderTextColor={COLORS.inkMuted}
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
          />
          <FilterChip
            label={
              toBuyCount > 0
                ? formatMessage(t.filterToBuyCount, { count: toBuyCount })
                : t.filterLowOut
            }
            selected={selectedRoom === FILTER_BUY}
            onPress={() => setSelectedRoom(FILTER_BUY)}
          />
          {data.rooms.map((room) => (
            <FilterChip
              key={room.id}
              label={roomNames[room.id] ?? room.name}
              selected={selectedRoom === room.id}
              onPress={() => setSelectedRoom(room.id)}
            />
          ))}
        </ScrollView>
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
          <LanguageToggle />
          <Pressable
            onPress={() => setPeopleOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={isVi ? "Người nhà và mời thêm" : "People and invites"}
            style={styles.headerBtn}
          >
            <ShareIcon size={17} color={COLORS.ink} />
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
              color={organizeMode ? COLORS.white : COLORS.ink}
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
                  {selectedRoom === FILTER_BUY
                    ? t.nothingHereBuy
                    : t.nothingHereRoom}
                </Text>
                <Pressable
                  onPress={() => setSelectedRoom(FILTER_ALL)}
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
          bottomPadding={bottomBarHeight + 24}
          onMarkBought={store.markBought}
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
            color={tab === "home" ? COLORS.accent : COLORS.inkMuted}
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
            color={tab === "buy" ? COLORS.accent : COLORS.inkMuted}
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
  return <View style={styles.itemSpacer} />;
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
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

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  loadingText: { fontSize: 14, color: COLORS.inkMuted },
  screen: { flex: 1, backgroundColor: COLORS.canvas },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.canvas,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  headerLeft: { flex: 1, minWidth: 0 },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  syncNote: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.lowInk,
    marginTop: 2,
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  organizeBtn: {
    minHeight: 44,
    paddingHorizontal: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  organizeBtnActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  organizeBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.ink },
  organizeBtnTextActive: { color: COLORS.white },
  listContent: { paddingHorizontal: 16, paddingTop: 14 },
  listHeader: { gap: 12, marginBottom: 14 },
  itemSpacer: { height: 12 },
  inviteBanner: {
    backgroundColor: COLORS.plentyBg,
    borderWidth: 1,
    borderColor: COLORS.plentyBorder,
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
    color: COLORS.plentyInk,
  },
  inviteAcceptBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.plentyDot,
    justifyContent: "center",
  },
  inviteAcceptText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  summaryBanner: {
    minHeight: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: "rgba(200,90,50,0.28)",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerPressed: { opacity: 0.85 },
  summaryLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.accent },
  summaryText: { fontSize: 14, fontWeight: "700", color: COLORS.ink },
  summaryLink: { fontSize: 12, fontWeight: "700", color: COLORS.accent },
  organizeBox: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
  },
  organizeHint: { fontSize: 12, fontWeight: "600", color: COLORS.inkMuted },
  organizeBtns: { flexDirection: "row", gap: 8 },
  addItemBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addItemText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
  addRoomBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  addRoomText: { color: COLORS.ink, fontSize: 14, fontWeight: "600" },
  roomForm: { gap: 6 },
  roomRow: { flexDirection: "row", gap: 8 },
  roomInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.ink,
  },
  saveRoomBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.ink,
    justifyContent: "center",
    alignItems: "center",
  },
  saveRoomText: { color: COLORS.white, fontSize: 14, fontWeight: "600" },
  roomError: { fontSize: 12, color: COLORS.outInk, fontWeight: "600" },
  filterStrip: { gap: 8, paddingRight: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  chipActive: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  chipText: { fontSize: 13, fontWeight: "600", color: COLORS.inkMuted },
  chipTextActive: { color: COLORS.white },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingVertical: 36,
    paddingHorizontal: 22,
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: { fontSize: 22, fontWeight: "700", color: COLORS.ink },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.inkMuted,
    textAlign: "center",
    marginBottom: 6,
  },
  emptyPrimaryBtn: {
    width: "100%",
    minHeight: 48,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  emptyPrimaryText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
  emptySecondaryBtn: {
    width: "100%",
    minHeight: 46,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  emptySecondaryText: { color: COLORS.ink, fontSize: 14, fontWeight: "600" },
  tabBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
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
    backgroundColor: COLORS.accentSoft,
    borderColor: "rgba(200,90,50,0.28)",
  },
  tabText: { fontSize: 14, fontWeight: "600", color: COLORS.inkMuted },
  tabTextActive: { color: COLORS.accent, fontWeight: "700" },
  tabBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBadgeText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
});
