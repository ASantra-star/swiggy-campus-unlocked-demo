import snacks from "@/assets/snacks.jpg.asset.json";
import biryani from "@/assets/biryani.jpg.asset.json";
import pizza from "@/assets/pizza.jpg.asset.json";
import chinese from "@/assets/chinese.jpg.asset.json";
import dessert from "@/assets/dessert.jpg.asset.json";
import bowl from "@/assets/bowl.jpg.asset.json";
import type {
  Assumptions,
  CampusState,
  Category,
  CravePrefs,
  Daypart,
  DeliveryWindow,
  HistoryRecord,
  Order,
  Restaurant,
} from "./types";

export const DAYPARTS: { id: Daypart; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "evening", label: "Evening snacks" },
  { id: "dinner", label: "Dinner" },
  { id: "latenight", label: "Late night" },
];
export const DP_LABEL: Record<string, string> = Object.fromEntries(
  DAYPARTS.map((d) => [d.id, d.label]),
);
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const CATEGORIES: Category[] = [
  "Snacks",
  "Biryani",
  "Pizza",
  "Chinese",
  "North Indian",
  "Desserts",
  "Healthy",
  "Beverages",
];
export const OCCASIONS = ["Regular day", "Exam week", "Fest / event", "Birthday", "Late study"];

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  fixedRouteCost: 1200,
  pickupCost: 300,
  netRevenuePerOrder: 120,
  variableCostPerOrder: 45,
  merchantMinimum: 10,
  routeCapacity: 40,
  campusDropCapacity: 35,
  operationalBuffer: 0,
};

const m = (
  id: string,
  name: string,
  category: string,
  price: number,
  veg: boolean,
  description: string,
  tags: Category[],
) => ({ id, name, category, price, veg, description, tags });

export const RESTAURANTS: Restaurant[] = [
  {
    id: "chai-adda",
    name: "Chai Adda Express (demo)",
    cuisine: "Street food · Snacks · Beverages",
    rating: 4.3,
    image: snacks.url,
    etaLabel: "Batch window",
    primaryCategory: "Snacks",
    menu: [
      m("ca1", "Samosa (2 pcs)", "Snacks", 40, true, "Crisp pastry, spiced potato filling", ["Snacks"]),
      m("ca2", "Vada Pav", "Snacks", 45, true, "Mumbai-style with dry garlic chutney", ["Snacks"]),
      m("ca3", "Paneer Kathi Roll", "Rolls", 120, true, "Tandoori paneer, onions, mint mayo", ["Snacks"]),
      m("ca4", "Chicken Kathi Roll", "Rolls", 140, false, "Smoky chicken tikka in paratha", ["Snacks"]),
      m("ca5", "Masala Chai", "Beverages", 30, true, "Cutting chai, ginger and cardamom", ["Beverages"]),
      m("ca6", "Cold Coffee", "Beverages", 90, true, "Thick, chilled, lightly sweet", ["Beverages"]),
    ],
  },
  {
    id: "biryani-baithak",
    name: "Biryani Baithak (demo)",
    cuisine: "Biryani · Mughlai",
    rating: 4.4,
    image: biryani.url,
    etaLabel: "Batch window",
    primaryCategory: "Biryani",
    menu: [
      m("bb1", "Veg Dum Biryani", "Biryani", 190, true, "Seasonal veg, saffron rice, raita", ["Biryani"]),
      m("bb2", "Chicken Dum Biryani", "Biryani", 240, false, "Slow-cooked, served with salan", ["Biryani"]),
      m("bb3", "Egg Biryani", "Biryani", 200, false, "Two masala eggs, fragrant rice", ["Biryani"]),
      m("bb4", "Paneer Tikka (6 pcs)", "Starters", 180, true, "Charred, with green chutney", ["North Indian"]),
      m("bb5", "Chicken Seekh Kebab", "Starters", 210, false, "Minced, spiced, skewered", ["North Indian"]),
    ],
  },
  {
    id: "slice-campus",
    name: "Slice Republic (demo)",
    cuisine: "Pizza · Fast food",
    rating: 4.1,
    image: pizza.url,
    etaLabel: "Batch window",
    primaryCategory: "Pizza",
    menu: [
      m("sr1", "Margherita (7 in)", "Pizza", 179, true, "Tomato, mozzarella, basil", ["Pizza"]),
      m("sr2", "Farmhouse (7 in)", "Pizza", 229, true, "Capsicum, onion, mushroom, corn", ["Pizza"]),
      m("sr3", "Chicken Tikka Pizza", "Pizza", 259, false, "Tikka chunks, onion, mint drizzle", ["Pizza"]),
      m("sr4", "Garlic Bread Sticks", "Sides", 99, true, "With cheesy dip", ["Snacks"]),
      m("sr5", "Peri Peri Fries", "Sides", 89, true, "Crinkle-cut, spicy", ["Snacks"]),
    ],
  },
  {
    id: "wok-street",
    name: "Wok Street (demo)",
    cuisine: "Indo-Chinese",
    rating: 4.0,
    image: chinese.url,
    etaLabel: "Batch window",
    primaryCategory: "Chinese",
    menu: [
      m("ws1", "Veg Hakka Noodles", "Noodles", 150, true, "Wok-tossed, crunchy veg", ["Chinese"]),
      m("ws2", "Chicken Hakka Noodles", "Noodles", 180, false, "With shredded chicken", ["Chinese"]),
      m("ws3", "Chilli Paneer (dry)", "Starters", 190, true, "Peppers, onions, soy glaze", ["Chinese"]),
      m("ws4", "Veg Momos (8 pcs)", "Momos", 110, true, "Steamed, with red chutney", ["Chinese", "Snacks"]),
      m("ws5", "Chicken Momos (8 pcs)", "Momos", 130, false, "Steamed, with red chutney", ["Chinese", "Snacks"]),
    ],
  },
  {
    id: "sweet-truth",
    name: "Sugar Rush Desserts (demo)",
    cuisine: "Desserts · Bakery",
    rating: 4.5,
    image: dessert.url,
    etaLabel: "Batch window",
    primaryCategory: "Desserts",
    menu: [
      m("st1", "Gulab Jamun (2 pcs)", "Indian sweets", 70, true, "Warm, soaked in syrup", ["Desserts"]),
      m("st2", "Choco Fudge Brownie", "Bakes", 110, true, "With a scoop of vanilla", ["Desserts"]),
      m("st3", "Red Velvet Jar", "Bakes", 140, true, "Layered cake, cream cheese", ["Desserts"]),
    ],
  },
  {
    id: "bowl-co",
    name: "The Good Bowl (demo)",
    cuisine: "Healthy · North Indian",
    rating: 4.2,
    image: bowl.url,
    etaLabel: "Batch window",
    primaryCategory: "Healthy",
    menu: [
      m("gb1", "Rajma Chawal Bowl", "Bowls", 160, true, "Slow-cooked rajma, jeera rice, salad", ["North Indian", "Healthy"]),
      m("gb2", "Dal Makhani Bowl", "Bowls", 170, true, "Creamy dal, rice, pickled onion", ["North Indian"]),
      m("gb3", "Grilled Chicken Salad", "Salads", 210, false, "Greens, quinoa, lemon dressing", ["Healthy"]),
      m("gb4", "Butter Chicken Bowl", "Bowls", 220, false, "Classic gravy, rice, onion", ["North Indian"]),
    ],
  },
];

const checks = { campusDropStaffed: true, insulatedCratesReady: true, merchantsConfirmedPrep: true, collectionPermission: true };

export const DEFAULT_WINDOWS: DeliveryWindow[] = [
  { id: "lunch", name: "Lunch", daypart: "lunch", dayLabel: "Today", timeLabel: "1:00 – 1:45 PM", cutoffLabel: "11:45 AM", collectionLabel: "1:00 – 1:45 PM", restaurantIds: ["biryani-baithak", "bowl-co", "slice-campus"], opened: true, cutoffPassed: false, operationalHold: false, opsChecks: { ...checks }, fulfilmentStage: 1 },
  { id: "evening", name: "Evening snacks", daypart: "evening", dayLabel: "Today", timeLabel: "5:30 – 6:15 PM", cutoffLabel: "4:15 PM", collectionLabel: "5:30 – 6:15 PM", restaurantIds: ["chai-adda", "wok-street", "slice-campus", "sweet-truth"], opened: true, cutoffPassed: false, operationalHold: false, opsChecks: { ...checks }, fulfilmentStage: 1 },
  { id: "dinner", name: "Dinner", daypart: "dinner", dayLabel: "Today", timeLabel: "8:30 – 9:15 PM", cutoffLabel: "7:00 PM", collectionLabel: "8:30 – 9:15 PM", restaurantIds: ["biryani-baithak", "wok-street", "bowl-co"], opened: true, cutoffPassed: false, operationalHold: false, opsChecks: { ...checks }, fulfilmentStage: 1 },
  { id: "latenight", name: "Late-night cravings", daypart: "latenight", dayLabel: "Today", timeLabel: "11:00 – 11:30 PM", cutoffLabel: "9:45 PM", collectionLabel: "11:00 – 11:30 PM", restaurantIds: ["slice-campus", "sweet-truth", "chai-adda"], opened: false, cutoffPassed: false, operationalHold: false, opsChecks: { ...checks }, fulfilmentStage: 1 },
];

/** Deterministic PRNG so seeded demo data is identical on server and client. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rnd: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  const last = items[items.length - 1];
  if (!last) throw new Error("empty");
  return last[0];
}

export const SEED_HISTORY: HistoryRecord[] = (() => {
  const rnd = mulberry(42);
  const rows: HistoryRecord[] = [];
  const dpWeights: Record<Daypart, number> = { breakfast: 1, lunch: 3, evening: 5, dinner: 4, latenight: 3 };
  const catByDp: Record<Daypart, [Category, number][]> = {
    breakfast: [["Snacks", 4], ["Beverages", 4], ["Healthy", 2]],
    lunch: [["North Indian", 4], ["Biryani", 3], ["Healthy", 2], ["Pizza", 1]],
    evening: [["Snacks", 5], ["Chinese", 3], ["Beverages", 3], ["Pizza", 2], ["Desserts", 1]],
    dinner: [["Biryani", 4], ["North Indian", 3], ["Chinese", 3], ["Pizza", 2]],
    latenight: [["Pizza", 4], ["Desserts", 3], ["Snacks", 3], ["Beverages", 2]],
  };
  for (let week = 0; week < 8; week++) {
    for (let wd = 0; wd < 7; wd++) {
      const weekend = wd >= 5;
      const n = Math.round((weekend ? 16 : 10) + rnd() * 6);
      for (let i = 0; i < n; i++) {
        const dp = pickWeighted(rnd, Object.entries(dpWeights).map(([k, w]) => [k as Daypart, weekend && k === "latenight" ? w + 2 : w]));
        const category = pickWeighted(rnd, catByDp[dp]);
        const occasion = pickWeighted(rnd, [["Regular day", 6], ["Exam week", week === 2 || week === 3 ? 4 : 1], ["Fest / event", week === 5 ? 4 : 0.5], ["Birthday", 1], ["Late study", dp === "latenight" ? 3 : 0.5]]);
        rows.push({
          week,
          weekday: wd,
          daypart: dp,
          category,
          occasion,
          basket: Math.round(140 + rnd() * 260),
          cancelled: rnd() < (dp === "latenight" ? 0.16 : 0.07),
          repeat: rnd() < 0.42,
        });
      }
    }
  }
  return rows;
})();

const rec = (pairs: [string, number][]) => Object.fromEntries(pairs);
export const SEED_CRAVE: CravePrefs = {
  cuisine: rec([["North Indian", 34], ["Indo-Chinese", 29], ["Street food", 31], ["Italian", 18], ["South Indian", 14], ["Continental", 4]]),
  category: rec([["Snacks", 38], ["Biryani", 24], ["Pizza", 21], ["Chinese", 22], ["Desserts", 15], ["Healthy", 9], ["Beverages", 12], ["North Indian", 19]]),
  diet: rec([["Vegetarian", 52], ["Non-vegetarian", 41], ["Eggetarian", 7]]),
  occasion: rec([["Regular day", 40], ["Exam week", 22], ["Fest / event", 15], ["Birthday", 9], ["Late study", 18]]),
  day: rec([["Mon", 9], ["Tue", 8], ["Wed", 12], ["Thu", 10], ["Fri", 19], ["Sat", 24], ["Sun", 18]]),
  timeWindow: rec([["Lunch", 18], ["Evening snacks", 37], ["Dinner", 31], ["Late night", 26]]),
  dietary: rec([["None", 78], ["Jain", 6], ["Gluten-free", 3], ["Vegan", 4]]),
  suggestions: 11,
  total: 100,
};

function seedOrders(): Order[] {
  // 12 simulated confirmed orders in the evening window to start the demo at 12/20.
  const base = 1765600000000;
  return Array.from({ length: 12 }, (_, i) => simulatedOrder("evening", i + 1, base + i * 60000));
}

export function simulatedOrder(windowId: string, seq: number, createdAt: number): Order {
  const r = RESTAURANTS[seq % RESTAURANTS.length] ?? RESTAURANTS[0]!;
  const item = r.menu[seq % r.menu.length] ?? r.menu[0]!;
  const subtotal = item.price * 2;
  return {
    id: `SCU-SIM-${String(seq).padStart(3, "0")}`,
    windowId,
    restaurantId: r.id,
    items: [{ itemId: item.id, name: item.name, price: item.price, qty: 2 }],
    subtotal,
    fees: 35,
    total: subtotal + 35,
    status: "confirmed",
    placedBeforeCutoff: true,
    createdAt,
    otp: String(1000 + ((seq * 7919) % 9000)),
    collected: false,
    simulated: true,
  };
}

export const STATE_VERSION = 1;
export function seedState(): CampusState {
  return {
    version: STATE_VERSION,
    assumptions: { ...DEFAULT_ASSUMPTIONS },
    windows: DEFAULT_WINDOWS.map((w) => ({ ...w, opsChecks: { ...w.opsChecks } })),
    selectedWindowId: "evening",
    cart: [],
    cartWindowId: "evening",
    orders: seedOrders(),
    crave: JSON.parse(JSON.stringify(SEED_CRAVE)) as CravePrefs,
    historyAdded: [],
    notifyRequests: [],
    orderSeq: 100,
  };
}

export function findItem(itemId: string) {
  for (const r of RESTAURANTS) {
    const it = r.menu.find((i) => i.id === itemId);
    if (it) return { restaurant: r, item: it };
  }
  return null;
}
