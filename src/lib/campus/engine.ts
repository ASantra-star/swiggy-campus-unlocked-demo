import type {
  Assumptions,
  BatchStatus,
  CampusState,
  DeliveryWindow,
  HistoryRecord,
  Order,
} from "./types";

export interface ThresholdResult {
  contribution: number;
  fixedCosts: number;
  economicMinimum: number | null;
  merchantMinimum: number;
  withBuffer: number | null;
  capacity: number;
  threshold: number | null;
  viable: boolean;
  feasible: boolean;
  bindingConstraint: "economic" | "merchant" | "none";
  reason: string;
}

/** Minimum orders = CEILING(fixed costs / (net revenue − variable cost)), then max with merchant minimum, plus buffer, checked against capacity. */
export function computeThreshold(a: Assumptions): ThresholdResult {
  const fixedCosts = a.fixedRouteCost + a.pickupCost;
  const contribution = a.netRevenuePerOrder - a.variableCostPerOrder;
  const capacity = Math.min(a.routeCapacity, a.campusDropCapacity);
  const base = {
    contribution,
    fixedCosts,
    merchantMinimum: a.merchantMinimum,
    capacity,
  };
  if (contribution <= 0) {
    return {
      ...base,
      economicMinimum: null,
      withBuffer: null,
      threshold: null,
      viable: false,
      feasible: false,
      bindingConstraint: "none",
      reason: "Not economically viable under the current assumptions.",
    };
  }
  const economicMinimum = Math.ceil(fixedCosts / contribution);
  const higher = Math.max(economicMinimum, a.merchantMinimum);
  const withBuffer = higher + Math.max(0, a.operationalBuffer);
  const binding = economicMinimum >= a.merchantMinimum ? "economic" : "merchant";
  if (capacity <= 0) {
    return {
      ...base,
      economicMinimum,
      withBuffer,
      threshold: null,
      viable: true,
      feasible: false,
      bindingConstraint: binding,
      reason: "Route or CampusDrop capacity is zero, so no run can be dispatched.",
    };
  }
  if (withBuffer > capacity) {
    return {
      ...base,
      economicMinimum,
      withBuffer,
      threshold: null,
      viable: true,
      feasible: false,
      bindingConstraint: binding,
      reason: `The run needs ${withBuffer} orders but capacity allows only ${capacity} (min of route ${a.routeCapacity} and CampusDrop ${a.campusDropCapacity}). Infeasible under these assumptions.`,
    };
  }
  return {
    ...base,
    economicMinimum,
    withBuffer,
    threshold: withBuffer,
    viable: true,
    feasible: true,
    bindingConstraint: binding,
    reason:
      binding === "economic"
        ? "The economic break-even is the binding requirement."
        : "The merchant minimum is higher than economic break-even, so it binds.",
  };
}

/** Orders that may count: confirmed, not cancelled/failed, for this window, before cutoff. */
export function candidateOrders(orders: Order[], windowId: string): Order[] {
  return orders
    .filter((o) => o.windowId === windowId && o.status === "confirmed" && o.placedBeforeCutoff)
    .sort((x, y) => x.createdAt - y.createdAt);
}

/** Eligible = candidates within permitted capacity (first come, first counted). */
export function eligibleOrders(orders: Order[], windowId: string, capacity: number): Order[] {
  return candidateOrders(orders, windowId).slice(0, Math.max(0, capacity));
}

export interface BatchView {
  window: DeliveryWindow;
  threshold: ThresholdResult;
  count: number;
  target: number | null;
  remaining: number | null;
  progress: number;
  status: BatchStatus;
  canOrder: boolean;
  thresholdMet: boolean;
  opsReady: boolean;
  dispatchApproved: boolean;
  explanation: string;
}

export function opsReady(w: DeliveryWindow): boolean {
  const c = w.opsChecks;
  return (
    !w.operationalHold &&
    c.campusDropStaffed &&
    c.insulatedCratesReady &&
    c.merchantsConfirmedPrep &&
    c.collectionPermission
  );
}

export function batchView(state: CampusState, windowId: string): BatchView | null {
  const w = state.windows.find((x) => x.id === windowId);
  if (!w) return null;
  const t = computeThreshold(state.assumptions);
  const count = eligibleOrders(state.orders, w.id, t.capacity).length;
  const target = t.threshold;
  const remaining = target === null ? null : Math.max(0, target - count);
  const progress = target ? Math.min(100, Math.round((count / target) * 100)) : 0;
  const thresholdMet = target !== null && count >= target;
  const ready = opsReady(w);
  let status: BatchStatus;
  let explanation: string;
  if (!w.opened) {
    status = "not_opened";
    explanation = "This window has not opened for orders yet. You can ask to be notified.";
  } else if (!t.viable || !t.feasible) {
    status = "not_viable";
    explanation = t.reason;
  } else if (w.operationalHold) {
    status = "operational_hold";
    explanation =
      "An operational check is on hold. Orders are kept, but the run cannot be dispatched until it clears.";
  } else if (count >= t.capacity) {
    status = "capacity_reached";
    explanation = `Capacity of ${t.capacity} orders is full. New orders cannot join this window.`;
  } else if (thresholdMet) {
    status = "unlocked";
    explanation = ready
      ? "Threshold achieved and operational checks pass. Dispatch is approved (demo)."
      : "Threshold achieved. Dispatch still waits for operational checks.";
  } else if (w.cutoffPassed) {
    status = "deadline_missed";
    explanation =
      "Cutoff passed before the threshold was met. Demo orders would be cancelled and refunded in full; try a later window.";
  } else if (target !== null && count >= Math.ceil(target * 0.8)) {
    status = "nearly";
    explanation = `Only ${remaining} more confirmed orders needed.`;
  } else {
    status = "collecting";
    explanation = `Collecting confirmed orders. ${remaining ?? "—"} more needed to unlock.`;
  }
  const canOrder =
    w.opened && !w.cutoffPassed && t.feasible && count < t.capacity && status !== "not_viable";
  return {
    window: w,
    threshold: t,
    count,
    target,
    remaining,
    progress,
    status,
    canOrder,
    thresholdMet,
    opsReady: ready,
    dispatchApproved: thresholdMet && ready && status === "unlocked",
    explanation,
  };
}

export const STATUS_META: Record<BatchStatus, { label: string; tone: string }> = {
  not_opened: { label: "Window not opened", tone: "muted" },
  collecting: { label: "Collecting orders", tone: "info" },
  nearly: { label: "Nearly unlocked", tone: "warn" },
  unlocked: { label: "Unlocked · threshold achieved", tone: "success" },
  deadline_missed: { label: "Deadline missed", tone: "danger" },
  capacity_reached: { label: "Capacity reached", tone: "warn" },
  operational_hold: { label: "Operational hold", tone: "danger" },
  not_viable: { label: "Not economically viable", tone: "danger" },
};

export const TIMELINE = [
  "Order confirmed",
  "Added to batch",
  "Threshold achieved",
  "Operational checks",
  "Preparation",
  "Dispatched",
  "Arrived at CampusDrop",
  "Ready for collection",
  "Collected",
] as const;

/** Index into TIMELINE reached by an order. */
export function orderStage(state: CampusState, order: Order): number {
  if (order.status !== "confirmed") return -1;
  if (order.collected) return 8;
  const v = batchView(state, order.windowId);
  if (!v) return 0;
  const counted = eligibleOrders(state.orders, order.windowId, v.threshold.capacity).some(
    (o) => o.id === order.id,
  );
  if (!counted) return 0;
  if (!v.thresholdMet) return 1;
  if (!v.dispatchApproved) return 2;
  return Math.max(3, Math.min(7, v.window.fulfilmentStage));
}

export function canCancel(state: CampusState, order: Order): boolean {
  return order.status === "confirmed" && !order.collected && orderStage(state, order) < 4;
}

export const FEE_DELIVERY = 25;
export const FEE_PLATFORM = 10;
export function cartFees(subtotal: number): number {
  return subtotal > 0 ? FEE_DELIVERY + FEE_PLATFORM : 0;
}

// ---- MessMate descriptive analytics ----
export interface HistoryFilter {
  weekday: number | "all";
  daypart: string | "all";
  weeks: number;
  category: string | "all";
}

export function filterHistory(rows: HistoryRecord[], f: HistoryFilter): HistoryRecord[] {
  return rows.filter(
    (r) =>
      r.week < f.weeks &&
      (f.weekday === "all" || r.weekday === f.weekday) &&
      (f.daypart === "all" || r.daypart === f.daypart) &&
      (f.category === "all" || r.category === f.category),
  );
}

export function countBy<T extends string | number>(
  rows: HistoryRecord[],
  key: (r: HistoryRecord) => T,
  onlyConfirmed = true,
): Map<T, number> {
  const m = new Map<T, number>();
  for (const r of rows) {
    if (onlyConfirmed && r.cancelled) continue;
    const k = key(r);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export interface Recommendation {
  title: string;
  evidence: string;
  kind: "window" | "menu" | "review" | "insufficient";
}

export const MIN_SAMPLE = 20;

export function recommend(rows: HistoryRecord[], dpLabels: Record<string, string>): Recommendation[] {
  const confirmed = rows.filter((r) => !r.cancelled);
  if (confirmed.length < MIN_SAMPLE) {
    return [
      {
        kind: "insufficient",
        title: "Insufficient demo data to recommend a window.",
        evidence: `Only ${confirmed.length} confirmed demo orders match these filters (need at least ${MIN_SAMPLE}).`,
      },
    ];
  }
  const out: Recommendation[] = [];
  const byDp = [...countBy(rows, (r) => r.daypart)].sort((a, b) => b[1] - a[1]);
  const top = byDp[0];
  if (top) {
    const share = Math.round((top[1] / confirmed.length) * 100);
    out.push({
      kind: "window",
      title: `Test a ${dpLabels[top[0]] ?? top[0]} delivery window`,
      evidence: `${top[1]} of ${confirmed.length} confirmed demo orders (${share}%) fall in ${dpLabels[top[0]] ?? top[0]} for the selected filters.`,
    });
  }
  const byCat = [...countBy(rows, (r) => r.category)].sort((a, b) => b[1] - a[1]);
  const topCat = byCat[0];
  if (topCat) {
    out.push({
      kind: "menu",
      title: `Feature ${topCat[0]} in the curated menu`,
      evidence: `${topCat[0]} leads with ${topCat[1]} confirmed demo orders in this selection.`,
    });
  }
  const cancelRate = rows.length ? rows.filter((r) => r.cancelled).length / rows.length : 0;
  if (cancelRate > 0.12) {
    out.push({
      kind: "review",
      title: "Flag this window for review",
      evidence: `Cancellation rate is ${Math.round(cancelRate * 100)}%, above the 12% review rule.`,
    });
  }
  return out;
}

/** Aggregate counts below this are suppressed as "insufficient data". */
export const PRIVACY_MIN = 5;
