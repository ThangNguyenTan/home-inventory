import type { HouseholdItem, IconId, ShopTag, StockStatus } from "@/lib/domain/types";

export type Locale = "en" | "vi";

export interface Messages {
  appName: string;
  switchLanguageAria: string;
  switchToDarkAria: string;
  switchToLightAria: string;
  // Welcome screen
  openingSaved: string;
  sharedBadge: string;
  welcomeSubtitle: string;
  previewToothpaste: string;
  previewTissues: string;
  previewBrushes: string;
  startStarter: string;
  startingStarter: string;
  startBlank: string;
  startingBlank: string;
  showJoin: string;
  hideJoin: string;
  joinLabel: string;
  joinPlaceholder: string;
  joinOpen: string;
  joinErrorInvalid: string;
  createError: string;
  // Navigation & header
  navAria: string;
  tabHome: string;
  tabBuy: string;
  share: string;
  shareAria: string;
  organize: string;
  done: string;
  offlineSavedChangesSingular: string;
  offlineSavedChangesPlural: string;
  offlineCached: string;
  // Summary & filters
  itemsToBuySingular: string;
  itemsToBuyPlural: string;
  openToBuy: string;
  filterByRoomAria: string;
  filterAll: string;
  filterLowOut: string;
  filterToBuyCount: string;
  // Organize bar
  organizeHint: string;
  addItem: string;
  addRoom: string;
  roomNameLabel: string;
  roomNamePlaceholder: string;
  save: string;
  roomNameRequired: string;
  roomAddError: string;
  // Loading / Not found / Error / Empty
  loadingList: string;
  notFoundTitle: string;
  notFoundBody: string;
  goToStart: string;
  loadErrorTitle: string;
  loadErrorFallback: string;
  tryAgain: string;
  emptyShelfTitle: string;
  emptyShelfBody: string;
  addFirstItem: string;
  loadStarterItems: string;
  loadingStarter: string;
  nothingHereTitle: string;
  nothingHereBuy: string;
  nothingHereRoom: string;
  showAllItems: string;
  // Status labels
  statusPlenty: string;
  statusLow: string;
  statusOut: string;
  // Item card
  leftAtHome: string;
  edit: string;
  editItemAria: string;
  useOneAria: string;
  addOneAria: string;
  stockLevelAria: string;
  // To buy view
  allStockedTitle: string;
  allStockedBody: string;
  backToHome: string;
  outNowHeading: string;
  almostOutHeading: string;
  bought: string;
  markBoughtAria: string;
  homeFallback: string;
  // Item editor sheet
  editorTitleEdit: string;
  editorTitleAdd: string;
  close: string;
  itemNameLabel: string;
  itemNamePlaceholder: string;
  itemNameRequired: string;
  roomLabel: string;
  newRoom: string;
  newRoomNameLabel: string;
  add: string;
  pictureLabel: string;
  selectedItemAlt: string;
  addPhoto: string;
  changePhoto: string;
  useIcon: string;
  photoError: string;
  trackingLabel: string;
  trackingCount: string;
  trackingLevel: string;
  leftRightNow: string;
  unitWord: string;
  unitPlaceholder: string;
  warnAtOrBelow: string;
  usualFullAmount: string;
  saving: string;
  saveChanges: string;
  addToHome: string;
  saveItemError: string;
  removeItem: string;
  removeItemError: string;
  confirmDeletePrompt: string;
  keepIt: string;
  yesRemove: string;
  // Share sheet
  shareTitle: string;
  qrAria: string;
  preparingCode: string;
  shareStep1: string;
  shareStep2Prefix: string;
  shareStep2Bold: string;
  shareStep2Suffix: string;
  shareStep3: string;
  copyPrivateLink: string;
  privateLinkCopied: string;
  copyError: string;
  resetPrivateLink: string;
  resetWarning: string;
  cancel: string;
  resetLink: string;
  resetting: string;
  resetError: string;
  // Toast
  undo: string;
  toastCountLeft: string;
  toastLevelSet: string;
  toastRestockedLevel: string;
  toastRestockedCount: string;
  toastRestockedMany: string;
  searchPlaceholder: string;
  clearSearchAria: string;
  noSearchMatches: string;
  buyNoteLabel: string;
  buyNotePlaceholder: string;
  shopTagLabel: string;
  shopTagAny: string;
  allStores: string;
  sendList: string;
  listCopied: string;
  inCartAria: string;
  finishShopping: string;
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    appName: "Home Shelf",
    switchLanguageAria: "Switch language to Vietnamese",
    switchToDarkAria: "Switch to dark mode",
    switchToLightAria: "Switch to light mode",
    openingSaved: "Opening your Home Shelf...",
    sharedBadge: "Shared home list, no password",
    welcomeSubtitle:
      "Keep track of toothpaste, tissues, napkins, and everyday items so you never run out unexpectedly.",
    previewToothpaste: "Toothpaste",
    previewTissues: "Tissues",
    previewBrushes: "Brushes",
    startStarter: "Start with Starter Home Items",
    startingStarter: "Setting up your home...",
    startBlank: "Start Blank",
    startingBlank: "Creating blank list...",
    showJoin: "Join with partner link or code",
    hideJoin: "Hide join box",
    joinLabel: "Partner private link or code",
    joinPlaceholder: "Paste private link or code",
    joinOpen: "Open",
    joinErrorInvalid: "Paste the full private link or code from your partner.",
    createError: "Could not start your home list. Please try again.",
    navAria: "Main navigation",
    tabHome: "At Home",
    tabBuy: "To Buy",
    share: "Share",
    shareAria: "Share with partner",
    organize: "Organize",
    done: "Done",
    offlineSavedChangesSingular: "Offline: {count} change saved here",
    offlineSavedChangesPlural: "Offline: {count} changes saved here",
    offlineCached: "Offline: showing saved list",
    itemsToBuySingular: "{count} item to buy",
    itemsToBuyPlural: "{count} items to buy",
    openToBuy: "Open To Buy",
    filterByRoomAria: "Filter by room",
    filterAll: "All",
    filterLowOut: "Low / Out",
    filterToBuyCount: "To Buy ({count})",
    organizeHint:
      "Organize mode is on. Tap Edit on any item to change it, or add something new.",
    addItem: "Add Item",
    addRoom: "Add Room",
    roomNameLabel: "Room name",
    roomNamePlaceholder: "Hall Closet",
    save: "Save",
    roomNameRequired: "Enter a room name.",
    roomAddError: "Could not add room.",
    loadingList: "Loading your Home Shelf...",
    notFoundTitle: "Link not found",
    notFoundBody:
      "This private link may have been reset or mistyped. Ask your partner for the latest link, or start a new Home Shelf.",
    goToStart: "Go to Start",
    loadErrorTitle: "Could not load your list",
    loadErrorFallback:
      "Could not reach your home list. Check your connection and try again.",
    tryAgain: "Try Again",
    emptyShelfTitle: "Your shelf is empty",
    emptyShelfBody:
      "Add your first household item, or load 8 common starters like toothpaste, tissues, and napkins.",
    addFirstItem: "Add First Item",
    loadStarterItems: "Load 8 Starter Items",
    loadingStarter: "Loading...",
    nothingHereTitle: "Nothing here yet",
    nothingHereBuy: "Everything at home has plenty left right now.",
    nothingHereRoom: "No items are saved in this room yet.",
    showAllItems: "Show All Items",
    statusPlenty: "Plenty",
    statusLow: "Almost Out",
    statusOut: "Out",
    leftAtHome: "left at home",
    edit: "Edit",
    editItemAria: "Edit {name}",
    useOneAria: "Use 1 {name}",
    addOneAria: "Add 1 {name}",
    stockLevelAria: "{name} stock level",
    allStockedTitle: "All stocked up",
    allStockedBody:
      "Nothing is out or running low right now. When you mark an item low at home, it shows up here automatically.",
    backToHome: "Back to At Home",
    outNowHeading: "Out Now ({count})",
    almostOutHeading: "Almost Out ({count})",
    bought: "Bought",
    markBoughtAria: "Mark {name} as bought",
    homeFallback: "Home",
    editorTitleEdit: "Edit Item",
    editorTitleAdd: "Add Home Item",
    close: "Close",
    itemNameLabel: "Item name",
    itemNamePlaceholder: "Toothpaste, Paper Towels...",
    itemNameRequired: "Give this item a name.",
    roomLabel: "Room",
    newRoom: "New room",
    newRoomNameLabel: "New room name",
    add: "Add",
    pictureLabel: "Picture",
    selectedItemAlt: "Selected item",
    addPhoto: "Add Photo",
    changePhoto: "Change Photo",
    useIcon: "Use Icon",
    photoError: "Could not use that photo.",
    trackingLabel: "How should we track this?",
    trackingCount: "Count backups",
    trackingLevel: "Simple level",
    leftRightNow: "Left right now",
    unitWord: "Unit word",
    unitPlaceholder: "tube, box, roll",
    warnAtOrBelow: "Warn when at or below",
    usualFullAmount: "Usual full amount",
    saving: "Saving...",
    saveChanges: "Save Changes",
    addToHome: "Add to Home",
    saveItemError: "Could not save item.",
    removeItem: "Remove Item",
    removeItemError: "Could not remove item.",
    confirmDeletePrompt: "Remove {name} from your home list?",
    keepIt: "Keep it",
    yesRemove: "Yes, remove",
    shareTitle: "Share with Partner",
    qrAria: "QR code to open this Home Shelf on another phone",
    preparingCode: "Preparing code...",
    shareStep1: "Point her phone camera at this code.",
    shareStep2Prefix: "Tap the browser menu and choose ",
    shareStep2Bold: "Add to Home Screen",
    shareStep2Suffix: ".",
    shareStep3: "Done. No password or login needed.",
    copyPrivateLink: "Copy Private Link",
    privateLinkCopied: "Private Link Copied",
    copyError:
      "Could not copy automatically. Long-press the link below to copy it.",
    resetPrivateLink: "Safety: Reset Private Link",
    resetWarning:
      "The old link will stop working right away. Any other phone will need to scan the new code.",
    cancel: "Cancel",
    resetLink: "Reset Link",
    resetting: "Resetting...",
    resetError: "Could not reset link.",
    undo: "Undo",
    toastCountLeft: "{name}: {count} left",
    toastLevelSet: "{name}: {status}",
    toastRestockedLevel: "Restocked {name} to Plenty",
    toastRestockedCount: "Restocked {name} ({count} now)",
    toastRestockedMany: "Restocked {count} items",
    searchPlaceholder: "Search items or notes...",
    clearSearchAria: "Clear search",
    noSearchMatches: "No items match your search.",
    buyNoteLabel: "Buying note (optional)",
    buyNotePlaceholder: "Brand, size, or scent...",
    shopTagLabel: "Where to buy (optional)",
    shopTagAny: "Any store",
    allStores: "All stores",
    sendList: "Send List",
    listCopied: "List Copied",
    inCartAria: "Toggle {name} in cart",
    finishShopping: "Finish Shopping ({count} in cart)",
  },
  vi: {
    appName: "Home Shelf",
    switchLanguageAria: "Chuyển ngôn ngữ sang tiếng Anh",
    switchToDarkAria: "Chuyển sang chế độ tối",
    switchToLightAria: "Chuyển sang chế độ sáng",
    openingSaved: "Đang mở Home Shelf của nhà mình...",
    sharedBadge: "Danh sách chung, không cần mật khẩu",
    welcomeSubtitle:
      "Theo dõi kem đánh răng, khăn giấy, bàn chải và đồ dùng hằng ngày để nhà mình không bao giờ hết bất ngờ.",
    previewToothpaste: "Kem đánh răng",
    previewTissues: "Khăn giấy",
    previewBrushes: "Bàn chải",
    startStarter: "Bắt đầu với 8 món cơ bản",
    startingStarter: "Đang tạo danh sách...",
    startBlank: "Tạo danh sách trống",
    startingBlank: "Đang tạo...",
    showJoin: "Vào bằng link hoặc mã của nhà mình",
    hideJoin: "Ẩn ô nhập link",
    joinLabel: "Link hoặc mã riêng của nhà mình",
    joinPlaceholder: "Dán link riêng hoặc mã",
    joinOpen: "Mở",
    joinErrorInvalid: "Hãy dán đầy đủ link riêng hoặc mã từ người nhà.",
    createError: "Chưa tạo được danh sách. Bạn thử lại nhé.",
    navAria: "Điều hướng chính",
    tabHome: "Ở nhà",
    tabBuy: "Cần mua",
    share: "Chia sẻ",
    shareAria: "Chia sẻ cho người nhà",
    organize: "Sửa",
    done: "Xong",
    offlineSavedChangesSingular: "Ngoại tuyến: đã lưu {count} thay đổi",
    offlineSavedChangesPlural: "Ngoại tuyến: đã lưu {count} thay đổi",
    offlineCached: "Ngoại tuyến: đang xem bản đã lưu",
    itemsToBuySingular: "Cần mua {count} món",
    itemsToBuyPlural: "Cần mua {count} món",
    openToBuy: "Xem danh sách",
    filterByRoomAria: "Lọc theo phòng",
    filterAll: "Tất cả",
    filterLowOut: "Sắp hết",
    filterToBuyCount: "Cần mua ({count})",
    organizeHint:
      "Đang bật chế độ sửa. Chạm Sửa trên từng món để chỉnh, hoặc thêm món mới.",
    addItem: "Thêm món",
    addRoom: "Thêm phòng",
    roomNameLabel: "Tên phòng",
    roomNamePlaceholder: "Tủ ngoài hành lang",
    save: "Lưu",
    roomNameRequired: "Hãy nhập tên phòng.",
    roomAddError: "Chưa thêm được phòng.",
    loadingList: "Đang tải đồ trong nhà...",
    notFoundTitle: "Không tìm thấy link",
    notFoundBody:
      "Link riêng này có thể đã được đổi mới hoặc nhập sai. Hãy hỏi người nhà link mới nhất, hoặc tạo danh sách mới.",
    goToStart: "Về trang đầu",
    loadErrorTitle: "Chưa tải được danh sách",
    loadErrorFallback:
      "Chưa kết nối được danh sách của nhà mình. Bạn kiểm tra mạng rồi thử lại nhé.",
    tryAgain: "Thử lại",
    emptyShelfTitle: "Danh sách đang trống",
    emptyShelfBody:
      "Thêm món đồ đầu tiên, hoặc tải sẵn 8 món cơ bản như kem đánh răng, khăn giấy rút và khăn giấy ăn.",
    addFirstItem: "Thêm món đầu tiên",
    loadStarterItems: "Tải 8 món cơ bản",
    loadingStarter: "Đang tải...",
    nothingHereTitle: "Chưa có món nào ở đây",
    nothingHereBuy: "Tất cả đồ ở nhà đều đang còn nhiều.",
    nothingHereRoom: "Phòng này chưa có món nào được lưu.",
    showAllItems: "Xem tất cả",
    statusPlenty: "Còn nhiều",
    statusLow: "Sắp hết",
    statusOut: "Hết",
    leftAtHome: "còn ở nhà",
    edit: "Sửa",
    editItemAria: "Sửa {name}",
    useOneAria: "Dùng 1 {name}",
    addOneAria: "Thêm 1 {name}",
    stockLevelAria: "Mức còn của {name}",
    allStockedTitle: "Đã đủ đồ dùng",
    allStockedBody:
      "Hiện không có món nào sắp hết hay đã hết. Khi đánh dấu sắp hết ở nhà, món đó sẽ tự hiện ở đây.",
    backToHome: "Quay lại Ở nhà",
    outNowHeading: "Đã hết ({count})",
    almostOutHeading: "Sắp hết ({count})",
    bought: "Đã mua",
    markBoughtAria: "Đánh dấu đã mua {name}",
    homeFallback: "Nhà",
    editorTitleEdit: "Sửa món đồ",
    editorTitleAdd: "Thêm món mới",
    close: "Đóng",
    itemNameLabel: "Tên món",
    itemNamePlaceholder: "Kem đánh răng, Khăn giấy bếp...",
    itemNameRequired: "Hãy nhập tên món đồ.",
    roomLabel: "Phòng",
    newRoom: "Thêm phòng",
    newRoomNameLabel: "Tên phòng mới",
    add: "Thêm",
    pictureLabel: "Hình ảnh",
    selectedItemAlt: "Ảnh món đã chọn",
    addPhoto: "Thêm ảnh",
    changePhoto: "Đổi ảnh",
    useIcon: "Dùng biểu tượng",
    photoError: "Không dùng được ảnh này.",
    trackingLabel: "Theo dõi theo cách nào?",
    trackingCount: "Đếm số lượng",
    trackingLevel: "Chọn mức còn",
    leftRightNow: "Hiện đang còn",
    unitWord: "Đơn vị",
    unitPlaceholder: "tuýp, hộp, cuộn",
    warnAtOrBelow: "Báo sắp hết khi còn từ",
    usualFullAmount: "Số lượng mua đầy",
    saving: "Đang lưu...",
    saveChanges: "Lưu thay đổi",
    addToHome: "Thêm vào nhà",
    saveItemError: "Chưa lưu được món này.",
    removeItem: "Xóa món này",
    removeItemError: "Chưa xóa được món này.",
    confirmDeletePrompt: "Xóa {name} khỏi danh sách nhà mình?",
    keepIt: "Giữ lại",
    yesRemove: "Xóa luôn",
    shareTitle: "Chia sẻ cho người nhà",
    qrAria: "Mã QR để mở Home Shelf trên điện thoại khác",
    preparingCode: "Đang tạo mã...",
    shareStep1: "Mở camera điện thoại và quét mã này.",
    shareStep2Prefix: "Mở menu trình duyệt rồi chọn ",
    shareStep2Bold: "Thêm vào màn hình chính",
    shareStep2Suffix: ".",
    shareStep3: "Xong. Không cần mật khẩu hay đăng nhập.",
    copyPrivateLink: "Chép link riêng",
    privateLinkCopied: "Đã chép link riêng",
    copyError:
      "Chưa tự chép được. Bạn nhấn giữ đường link bên dưới để chép nhé.",
    resetPrivateLink: "An toàn: Đổi link riêng mới",
    resetWarning:
      "Link cũ sẽ ngừng hoạt động ngay. Điện thoại khác sẽ cần quét mã mới.",
    cancel: "Hủy",
    resetLink: "Đổi link",
    resetting: "Đang đổi...",
    resetError: "Chưa đổi được link riêng.",
    undo: "Hoàn tác",
    toastCountLeft: "{name}: còn {count}",
    toastLevelSet: "{name}: {status}",
    toastRestockedLevel: "Đã mua {name}, giờ còn nhiều",
    toastRestockedCount: "Đã mua {name} (giờ còn {count})",
    toastRestockedMany: "Đã bổ sung {count} món",
    searchPlaceholder: "Tìm món đồ hoặc ghi chú...",
    clearSearchAria: "Xóa tìm kiếm",
    noSearchMatches: "Không tìm thấy món phù hợp.",
    buyNoteLabel: "Ghi chú mua (tùy chọn)",
    buyNotePlaceholder: "Ví dụ: Colgate 150g, không mùi...",
    shopTagLabel: "Nơi mua (tùy chọn)",
    shopTagAny: "Bất kỳ",
    allStores: "Tất cả nơi mua",
    sendList: "Gửi danh sách",
    listCopied: "Đã chép danh sách",
    inCartAria: "Đánh dấu {name} đã bỏ giỏ",
    finishShopping: "Xong mua sắm ({count} trong giỏ)",
  },
};

export const SHOP_TAG_LABELS_BY_LOCALE: Record<Locale, Record<ShopTag, string>> = {
  en: {
    supermarket: "Supermarket",
    pharmacy: "Pharmacy",
    online: "Online",
    market: "Local Market",
  },
  vi: {
    supermarket: "Siêu thị",
    pharmacy: "Nhà thuốc",
    online: "Đặt online",
    market: "Chợ",
  },
};

export const ICON_LABELS_BY_LOCALE: Record<Locale, Record<IconId, string>> = {
  en: {
    toothpaste: "Toothpaste",
    tissues: "Tissues",
    napkins: "Napkins",
    toothbrush: "Toothbrush",
    "toilet-paper": "Toilet paper",
    "hand-soap": "Hand soap",
    "dish-soap": "Dish soap",
    shampoo: "Shampoo",
    laundry: "Laundry",
    "trash-bags": "Trash bags",
    "paper-towels": "Paper towels",
    sponge: "Sponge",
    mouthwash: "Mouthwash",
    "cotton-swabs": "Cotton swabs",
    batteries: "Batteries",
    box: "Other item",
  },
  vi: {
    toothpaste: "Kem đánh răng",
    tissues: "Khăn giấy rút",
    napkins: "Khăn giấy ăn",
    toothbrush: "Bàn chải",
    "toilet-paper": "Giấy vệ sinh",
    "hand-soap": "Nước rửa tay",
    "dish-soap": "Nước rửa chén",
    shampoo: "Dầu gội",
    laundry: "Nước giặt",
    "trash-bags": "Túi rác",
    "paper-towels": "Khăn giấy bếp",
    sponge: "Miếng rửa chén",
    mouthwash: "Nước súc miệng",
    "cotton-swabs": "Tăm bông",
    batteries: "Pin",
    box: "Đồ khác",
  },
};

const DEFAULT_ROOMS_VI: Record<string, { en: string; vi: string }> = {
  bathroom: { en: "Bathroom", vi: "Phòng tắm" },
  kitchen: { en: "Kitchen", vi: "Nhà bếp" },
  bedroom: { en: "Bedroom", vi: "Phòng ngủ" },
  laundry: { en: "Laundry", vi: "Giặt giũ" },
};

const DEFAULT_ITEMS_VI: Record<string, { en: string; vi: string }> = {
  "item-toothpaste": { en: "Toothpaste", vi: "Kem đánh răng" },
  "item-tissues": { en: "Facial Tissues", vi: "Khăn giấy rút" },
  "item-napkins": { en: "Napkins", vi: "Khăn giấy ăn" },
  "item-toothbrushes": { en: "Toothbrushes", vi: "Bàn chải đánh răng" },
  "item-toilet-paper": { en: "Toilet Paper", vi: "Giấy vệ sinh" },
  "item-hand-soap": { en: "Hand Soap", vi: "Nước rửa tay" },
  "item-dish-soap": { en: "Dish Soap", vi: "Nước rửa chén" },
  "item-laundry": { en: "Laundry Detergent", vi: "Nước giặt" },
};

const UNIT_MAP_VI: Record<string, string> = {
  tube: "tuýp",
  box: "hộp",
  pack: "gói",
  brush: "cây",
  roll: "cuộn",
  bottle: "chai",
  bag: "túi",
  piece: "cái",
  bar: "bánh",
};

export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) =>
    key in values ? String(values[key]) : "",
  );
}

export function getLocalizedStatusLabel(
  status: StockStatus,
  locale: Locale,
): string {
  const t = MESSAGES[locale];
  switch (status) {
    case "plenty":
      return t.statusPlenty;
    case "low":
      return t.statusLow;
    case "out":
      return t.statusOut;
  }
}

export function getLocalizedRoomName(
  room: { id: string; name: string },
  locale: Locale,
): string {
  if (locale === "vi") {
    const mapped = DEFAULT_ROOMS_VI[room.id];
    if (mapped && room.name === mapped.en) {
      return mapped.vi;
    }
  }
  return room.name;
}

export function getLocalizedItemName(
  item: { id: string; name: string },
  locale: Locale,
): string {
  if (locale === "vi") {
    const mapped = DEFAULT_ITEMS_VI[item.id];
    if (mapped && item.name === mapped.en) {
      return mapped.vi;
    }
  }
  return item.name;
}

export function formatLocalizedQuantity(
  item: Pick<HouseholdItem, "quantity" | "unitLabel">,
  locale: Locale,
): string {
  const unit = item.unitLabel.trim();
  if (!unit) {
    return `${item.quantity}`;
  }
  if (locale === "vi") {
    const mappedUnit = UNIT_MAP_VI[unit.toLowerCase()] ?? unit;
    return `${item.quantity} ${mappedUnit}`;
  }
  if (item.quantity === 1) {
    return `1 ${unit}`;
  }
  const lower = unit.toLowerCase();
  if (lower.endsWith("s")) {
    return `${item.quantity} ${unit}`;
  }
  if (lower.endsWith("x") || lower.endsWith("ch") || lower.endsWith("sh")) {
    return `${item.quantity} ${unit}es`;
  }
  return `${item.quantity} ${unit}s`;
}
