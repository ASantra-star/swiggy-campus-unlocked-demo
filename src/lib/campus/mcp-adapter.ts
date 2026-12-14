/**
 * MCP adapter interface for Swiggy Campus Unlock.
 *
 * A direct MCP connection is not wired in this prototype (all data is local demo
 * state). This interface describes the tools an MCP server would expose, and
 * LocalCampusAdapter implements it against the same pure functions the UI uses,
 * so a future MCP server can swap in without touching the screens.
 */
import { batchView, computeThreshold } from "./engine";
import * as ops from "./ops";
import type { Assumptions, CampusState, Order } from "./types";
import type { BatchView, ThresholdResult } from "./engine";

export interface CampusUnlockAdapter {
  listWindows(): BatchView[];
  getBatch(windowId: string): BatchView | null;
  getThreshold(): ThresholdResult;
  listOrders(): Order[];
  placeDemoOrder(): { ok: boolean; order?: Order; error?: string };
  cancelOrder(orderId: string): { ok: boolean; error?: string };
  collectOrder(orderId: string, otp: string): { ok: boolean; error?: string };
  updateAssumptions(patch: Partial<Assumptions>): { ok: boolean; error?: string };
  getCraveAggregates(): CampusState["crave"];
}

export const MCP_TOOL_CATALOG = [
  { name: "list_windows", description: "List demo delivery windows with batch progress and status", readOnly: true },
  { name: "get_batch", description: "Get one window's confirmed eligible count, threshold and status", readOnly: true },
  { name: "get_threshold", description: "Show the dynamic threshold calculation", readOnly: true },
  { name: "list_orders", description: "List demo orders and their status", readOnly: true },
  { name: "get_crave_aggregates", description: "Aggregate CraveSignal counts (no individual responses)", readOnly: true },
  { name: "place_demo_order", description: "Place the current cart as a simulated order", readOnly: false },
  { name: "cancel_order", description: "Cancel a demo order and reverse its batch contribution", readOnly: false },
  { name: "collect_order", description: "Mark a demo order collected with its demo OTP", readOnly: false },
  { name: "update_assumptions", description: "Change illustrative cost assumptions", readOnly: false },
] as const;

export class LocalCampusAdapter implements CampusUnlockAdapter {
  constructor(
    private get: () => CampusState,
    private set: (s: CampusState) => void,
  ) {}
  private apply<T>(r: ops.OpResult<T>) {
    if (r.ok) this.set(r.state);
    return r;
  }
  listWindows() {
    const s = this.get();
    return s.windows.flatMap((w) => batchView(s, w.id) ?? []);
  }
  getBatch(id: string) {
    return batchView(this.get(), id);
  }
  getThreshold() {
    return computeThreshold(this.get().assumptions);
  }
  listOrders() {
    return this.get().orders;
  }
  getCraveAggregates() {
    return this.get().crave;
  }
  placeDemoOrder() {
    const r = this.apply(ops.placeOrder(this.get(), Date.now()));
    return r.ok ? { ok: true, ...(r.value ? { order: r.value } : {}) } : { ok: false, error: r.error ?? "Failed" };
  }
  cancelOrder(id: string) {
    return pick(this.apply(ops.cancelOrder(this.get(), id)));
  }
  collectOrder(id: string, otp: string) {
    return pick(this.apply(ops.collectOrder(this.get(), id, otp, Date.now())));
  }
  updateAssumptions(p: Partial<Assumptions>) {
    return pick(this.apply(ops.setAssumptions(this.get(), p)));
  }
}

function pick(r: { ok: boolean; error?: string }) {
  return r.error ? { ok: r.ok, error: r.error } : { ok: r.ok };
}
