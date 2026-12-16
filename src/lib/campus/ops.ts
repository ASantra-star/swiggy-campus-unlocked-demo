// Pure state transitions shared by the UI store, Operations console and the MCP adapter.
import { batchView, cartFees, candidateOrders, computeThreshold, orderStage } from "./engine";
import { findItem, simulatedOrder, seedState, DEFAULT_ASSUMPTIONS } from "./seed";
import type { Assumptions, CampusState, Category, DeliveryWindow, Order } from "./types";

export type OpResult<T = undefined> = { state: CampusState; ok: boolean; error?: string; value?: T };

const ok = <T,>(state: CampusState, value?: T): OpResult<T> =>
  value === undefined ? { state, ok: true } : { state, ok: true, value };
const fail = <T,>(state: CampusState, error: string): OpResult<T> => ({ state, ok: false, error });

export function addToCart(s: CampusState, itemId: string): OpResult {
  const found = findItem(itemId);
  if (!found) return fail(s, "Item not found.");
  const otherRestaurant = s.cart.find((l) => l.restaurantId !== found.restaurant.id);
  const cart = otherRestaurant ? [] : [...s.cart];
  const line = cart.find((l) => l.itemId === itemId);
  if (line) line.qty = Math.min(10, line.qty + 1);
  else cart.push({ itemId, restaurantId: found.restaurant.id, qty: 1 });
  return ok({ ...s, cart: cart.map((l) => ({ ...l })) });
}

export function setQty(s: CampusState, itemId: string, qty: number): OpResult {
  const q = Math.max(0, Math.min(10, Math.floor(qty)));
  const cart = s.cart
    .map((l) => (l.itemId === itemId ? { ...l, qty: q } : l))
    .filter((l) => l.qty > 0);
  return ok({ ...s, cart });
}

export function cartTotals(s: CampusState) {
  const lines = s.cart.flatMap((l) => {
    const f = findItem(l.itemId);
    return f ? [{ ...l, item: f.item, restaurant: f.restaurant }] : [];
  });
  const subtotal = lines.reduce((t, l) => t + l.item.price * l.qty, 0);
  const fees = cartFees(subtotal);
  return { lines, subtotal, fees, total: subtotal + fees, count: lines.reduce((t, l) => t + l.qty, 0) };
}

function weekdayIndex(now: number) {
  return (new Date(now).getDay() + 6) % 7;
}

export function placeOrder(s: CampusState, now: number): OpResult<Order> {
  const totals = cartTotals(s);
  if (totals.lines.length === 0) return fail(s, "Your cart is empty.");
  const v = batchView(s, s.cartWindowId);
  if (!v) return fail(s, "Choose a delivery window.");
  if (!v.canOrder) return fail(s, `This window is not accepting orders: ${v.explanation}`);
  const restaurant = totals.lines[0]!.restaurant;
  if (!v.window.restaurantIds.includes(restaurant.id))
    return fail(s, `${restaurant.name} is not on the ${v.window.name} menu. Pick another window.`);
  const seq = s.orderSeq + 1;
  const order: Order = {
    id: `SCU-${String(seq).padStart(4, "0")}`,
    windowId: v.window.id,
    restaurantId: restaurant.id,
    items: totals.lines.map((l) => ({ itemId: l.itemId, name: l.item.name, price: l.item.price, qty: l.qty })),
    subtotal: totals.subtotal,
    fees: totals.fees,
    total: totals.total,
    status: "confirmed",
    placedBeforeCutoff: true,
    createdAt: now,
    otp: String(1000 + ((seq * 7919 + now) % 9000)),
    collected: false,
    simulated: false,
  };
  const topTag: Category = totals.lines[0]!.item.tags[0] ?? restaurant.primaryCategory;
  return ok(
    {
      ...s,
      orderSeq: seq,
      cart: [],
      orders: [...s.orders, order],
      historyAdded: [
        ...s.historyAdded,
        { week: 0, weekday: weekdayIndex(now), daypart: v.window.daypart, category: topTag, occasion: "Regular day", basket: totals.subtotal, cancelled: false, repeat: s.orders.some((o) => !o.simulated) },
      ],
    },
    order,
  );
}

export function cancelOrder(s: CampusState, orderId: string): OpResult {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail(s, "Order not found.");
  if (o.status !== "confirmed" || o.collected) return fail(s, "This order can no longer be cancelled.");
  if (orderStage(s, o) >= 4) return fail(s, "Preparation has started, so this order cannot be cancelled.");
  return ok({ ...s, orders: s.orders.map((x) => (x.id === orderId ? { ...x, status: "cancelled" as const } : x)) });
}

export function collectOrder(s: CampusState, orderId: string, otp: string, now: number): OpResult {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail(s, "Order not found.");
  if (o.collected) return fail(s, "Already collected.");
  if (orderStage(s, o) < 7) return fail(s, "This order is not ready for collection yet.");
  if (otp.trim() !== o.otp) return fail(s, "OTP does not match. Check the code on the student's order.");
  return ok({ ...s, orders: s.orders.map((x) => (x.id === orderId ? { ...x, collected: true, collectedAt: now } : x)) });
}

export function updateWindow(s: CampusState, id: string, patch: Partial<DeliveryWindow>): OpResult {
  if (!s.windows.some((w) => w.id === id)) return fail(s, "Window not found.");
  return ok({ ...s, windows: s.windows.map((w) => (w.id === id ? { ...w, ...patch, opsChecks: { ...w.opsChecks, ...(patch.opsChecks ?? {}) } } : w)) });
}

export function setAssumptions(s: CampusState, patch: Partial<Assumptions>): OpResult {
  const next = { ...s.assumptions, ...patch };
  for (const [k, v] of Object.entries(next)) {
    if (!Number.isFinite(v) || v < 0) return fail(s, `${k} must be a number of 0 or more.`);
  }
  return ok({ ...s, assumptions: next });
}

export const resetAssumptions = (s: CampusState): OpResult => ok({ ...s, assumptions: { ...DEFAULT_ASSUMPTIONS } });

/** Sets the window so that exactly n confirmed eligible orders count, using simulated orders. */
export function simSetCount(s: CampusState, windowId: string, n: number, now: number): OpResult {
  const real = candidateOrders(s.orders, windowId).filter((o) => !o.simulated).length;
  const others = s.orders.filter((o) => !(o.windowId === windowId && o.simulated));
  const need = Math.max(0, n - real);
  let seq = s.orderSeq;
  const sims = Array.from({ length: need }, (_, i) => simulatedOrder(windowId, ++seq, now - (need - i) * 1000));
  const st = { ...s, orderSeq: seq, orders: [...others, ...sims] };
  return real > n ? { state: st, ok: true, error: `${real} of your orders already count, so the batch cannot go below ${real}.` } : ok(st);
}

export function simAdd(s: CampusState, windowId: string, k: number, now: number): OpResult {
  const v = batchView(s, windowId);
  if (!v) return fail(s, "Window not found.");
  if (!v.window.opened) return fail(s, "Open the window first.");
  if (v.window.cutoffPassed) return fail(s, "Cutoff passed: new orders do not count.");
  if (v.count >= v.threshold.capacity) return fail(s, "Capacity reached: no more orders can count.");
  let seq = s.orderSeq;
  const add = Array.from({ length: Math.min(k, v.threshold.capacity - v.count) }, (_, i) => simulatedOrder(windowId, ++seq, now + i));
  return ok({ ...s, orderSeq: seq, orders: [...s.orders, ...add] });
}

export function simCancelOne(s: CampusState, windowId: string): OpResult {
  const list = candidateOrders(s.orders, windowId).filter((o) => !o.collected);
  const last = list[list.length - 1];
  if (!last) return fail(s, "No confirmed order to cancel in this window.");
  return ok({ ...s, orders: s.orders.map((o) => (o.id === last.id ? { ...o, status: "cancelled" as const } : o)) });
}

export function resetBatch(s: CampusState, windowId: string): OpResult {
  const r = simSetCount(s, windowId, 0, 0).state;
  return updateWindow(
    { ...r, orders: r.orders.map((o) => (o.windowId === windowId && !o.simulated && o.status === "confirmed" ? { ...o, status: "cancelled" as const } : o)) },
    windowId,
    { operationalHold: false, cutoffPassed: false, opened: true, fulfilmentStage: 1, opsChecks: { campusDropStaffed: true, insulatedCratesReady: true, merchantsConfirmedPrep: true, collectionPermission: true } },
  );
}

export function advanceFulfilment(s: CampusState, windowId: string): OpResult {
  const v = batchView(s, windowId);
  if (!v) return fail(s, "Window not found.");
  if (!v.dispatchApproved) return fail(s, v.thresholdMet ? "Operational checks must pass before dispatch." : "Threshold not achieved yet.");
  const next = Math.max(4, Math.min(7, v.window.fulfilmentStage + 1));
  return updateWindow(s, windowId, { fulfilmentStage: next });
}

/** Demo: run the batch through to ready-for-collection, then collect the earliest waiting order. */
export function simulateCollection(s: CampusState, windowId: string, now: number): OpResult<string> {
  const v = batchView(s, windowId);
  if (!v) return fail(s, "Window not found.");
  if (!v.dispatchApproved) return fail(s, v.thresholdMet ? "Clear the operational hold first." : "The batch must reach its threshold first.");
  let st = updateWindow(s, windowId, { fulfilmentStage: 7 }).state;
  const next = candidateOrders(st.orders, windowId).find((o) => !o.collected && orderStage(st, o) === 7);
  if (!next) return fail(st, "Every counted order is already collected.");
  st = collectOrder(st, next.id, next.otp, now).state;
  return ok(st, next.id);
}

export function submitCrave(
  s: CampusState,
  p: { cuisine: string; category: string; diet: string; occasion: string; day: string; timeWindow: string; dietary?: string; suggestion?: string },
): OpResult {
  for (const k of ["cuisine", "category", "diet", "occasion", "day", "timeWindow"] as const) {
    if (!p[k]) return fail(s, "Please answer every required question.");
  }
  const c = JSON.parse(JSON.stringify(s.crave)) as CampusState["crave"];
  const inc = (r: Record<string, number>, k: string) => (r[k] = (r[k] ?? 0) + 1);
  inc(c.cuisine, p.cuisine);
  inc(c.category, p.category);
  inc(c.diet, p.diet);
  inc(c.occasion, p.occasion);
  inc(c.day, p.day);
  inc(c.timeWindow, p.timeWindow);
  inc(c.dietary, p.dietary || "None");
  if (p.suggestion?.trim()) c.suggestions += 1; // free text is counted, never stored or displayed
  c.total += 1;
  return ok({ ...s, crave: c });
}

export function notifyMe(s: CampusState, windowId: string): OpResult {
  if (s.notifyRequests.includes(windowId)) return ok(s);
  return ok({ ...s, notifyRequests: [...s.notifyRequests, windowId] });
}

export const resetDemo = (): OpResult => ok(seedState());
export { computeThreshold };

/** One-tap demo order: puts a single dish in a fresh cart for this window and confirms it. */
export function quickOrder(s: CampusState, windowId: string, itemId: string, qty: number, now: number): OpResult<Order> {
  const found = findItem(itemId);
  if (!found) return fail(s, "Item not found.");
  const base: CampusState = { ...s, cart: [{ itemId, restaurantId: found.restaurant.id, qty: Math.max(1, Math.min(10, qty)) }], cartWindowId: windowId, selectedWindowId: windowId };
  return placeOrder(base, now);
}

/** Position of an order within its window's counted batch (1-based), or null if it does not count. */
export function batchPosition(s: CampusState, order: Order): number | null {
  const v = batchView(s, order.windowId);
  if (!v) return null;
  const idx = candidateOrders(s.orders, order.windowId).slice(0, v.threshold.capacity).findIndex((o) => o.id === order.id);
  return idx < 0 ? null : idx + 1;
}

export function setFlags(s: CampusState, patch: Partial<Pick<CampusState, "autoplay" | "showLabels">>): OpResult {
  return ok({ ...s, ...patch });
}

/** Marks an order's OTP as entered at CampusDrop (verification follows). */
export function fillOtp(s: CampusState, orderId: string): OpResult {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o || o.collected) return fail(s, "Order not available.");
  return ok({ ...s, orders: s.orders.map((x) => (x.id === orderId ? { ...x, otpFilled: true } : x)) });
}

export function rateOrder(s: CampusState, orderId: string, stars: number): OpResult {
  const o = s.orders.find((x) => x.id === orderId);
  if (!o) return fail(s, "Order not found.");
  if (!o.collected) return fail(s, "You can rate an order once it is collected.");
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return fail(s, "Choose 1 to 5 stars.");
  return ok({ ...s, orders: s.orders.map((x) => (x.id === orderId ? { ...x, rating: stars } : x)) });
}
