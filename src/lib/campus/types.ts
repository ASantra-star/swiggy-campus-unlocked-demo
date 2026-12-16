export type Daypart = "breakfast" | "lunch" | "evening" | "dinner" | "latenight";
export type Category =
  | "Snacks"
  | "Biryani"
  | "Pizza"
  | "Chinese"
  | "North Indian"
  | "Desserts"
  | "Healthy"
  | "Beverages";

export interface Assumptions {
  fixedRouteCost: number;
  pickupCost: number;
  netRevenuePerOrder: number;
  variableCostPerOrder: number;
  merchantMinimum: number;
  routeCapacity: number;
  campusDropCapacity: number;
  operationalBuffer: number;
}

export interface OpsChecks {
  campusDropStaffed: boolean;
  insulatedCratesReady: boolean;
  merchantsConfirmedPrep: boolean;
  collectionPermission: boolean;
}

export interface DeliveryWindow {
  id: string;
  name: string;
  daypart: Daypart;
  dayLabel: string;
  timeLabel: string;
  cutoffLabel: string;
  collectionLabel: string;
  restaurantIds: string[];
  opened: boolean;
  cutoffPassed: boolean;
  operationalHold: boolean;
  opsChecks: OpsChecks;
  /** 1 collecting … 7 ready for collection. Advanced only after dispatch approval. */
  fulfilmentStage: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  veg: boolean;
  description: string;
  tags: Category[];
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  image: string;
  etaLabel: string;
  primaryCategory: Category;
  menu: MenuItem[];
}

export interface CartLine {
  itemId: string;
  restaurantId: string;
  qty: number;
}

export type OrderStatus = "confirmed" | "cancelled" | "failed";

export interface Order {
  id: string;
  windowId: string;
  restaurantId: string;
  items: { itemId: string; name: string; price: number; qty: number }[];
  subtotal: number;
  fees: number;
  total: number;
  status: OrderStatus;
  placedBeforeCutoff: boolean;
  createdAt: number;
  otp: string;
  collected: boolean;
  collectedAt?: number;
  /** The OTP has been typed in at CampusDrop and is being verified. */
  otpFilled?: boolean;
  /** Star rating (1-5) given after collection. */
  rating?: number;
  /** Simulated by Operations console rather than placed through checkout. */
  simulated: boolean;
}

export interface CravePrefs {
  cuisine: Record<string, number>;
  category: Record<string, number>;
  diet: Record<string, number>;
  occasion: Record<string, number>;
  day: Record<string, number>;
  timeWindow: Record<string, number>;
  dietary: Record<string, number>;
  suggestions: number;
  total: number;
}

export interface HistoryRecord {
  week: number; // 0 = most recent week
  weekday: number; // 0 Mon … 6 Sun
  daypart: Daypart;
  category: Category;
  occasion: string;
  basket: number;
  cancelled: boolean;
  repeat: boolean;
}

export interface CampusState {
  version: number;
  assumptions: Assumptions;
  windows: DeliveryWindow[];
  selectedWindowId: string;
  cart: CartLine[];
  cartWindowId: string;
  orders: Order[];
  crave: CravePrefs;
  historyAdded: HistoryRecord[];
  notifyRequests: string[];
  orderSeq: number;
  /** Classmates join and the run progresses on their own after you order. */
  autoplay: boolean;
  /** Show presenter labels (Demo tags, illustrative notes). Off = looks like a live app. */
  showLabels: boolean;
}

export type BatchStatus =
  | "not_opened"
  | "collecting"
  | "nearly"
  | "unlocked"
  | "deadline_missed"
  | "capacity_reached"
  | "operational_hold"
  | "not_viable";
