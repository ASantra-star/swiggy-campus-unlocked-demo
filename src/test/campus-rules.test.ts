import { describe, expect, it } from "vitest";
import { batchView, computeThreshold } from "@/lib/campus/engine";
import * as ops from "@/lib/campus/ops";
import { DEFAULT_ASSUMPTIONS, seedState } from "@/lib/campus/seed";

describe("threshold engine", () => {
  it("defaults to the illustrative 20-order threshold", () => {
    expect(computeThreshold(DEFAULT_ASSUMPTIONS).threshold).toBe(20);
  });
  it("reports non-viable when contribution is zero or negative", () => {
    const t = computeThreshold({ ...DEFAULT_ASSUMPTIONS, variableCostPerOrder: 120 });
    expect(t.threshold).toBeNull();
    expect(t.reason).toBe("Not economically viable under the current assumptions.");
  });
  it("uses the merchant minimum when it is higher", () => {
    expect(computeThreshold({ ...DEFAULT_ASSUMPTIONS, merchantMinimum: 25 }).threshold).toBe(25);
  });
  it("is infeasible when requirement exceeds capacity", () => {
    expect(computeThreshold({ ...DEFAULT_ASSUMPTIONS, campusDropCapacity: 15 }).feasible).toBe(false);
  });
});

describe("quick order", () => {
  it("one-tap order raises the batch by exactly one and gets a batch position", () => {
    const s0 = seedState();
    const r = ops.quickOrder(s0, "evening", "ca2", 1, 1_797_000_000_000);
    expect(r.ok).toBe(true);
    expect(batchView(r.state, "evening")?.count).toBe(13);
    expect(ops.batchPosition(r.state, r.value!)).toBe(13);
  });
});

describe("eligibility", () => {
  it("counts a placed order and reverses it on cancel", () => {
    let s = seedState();
    expect(batchView(s, "evening")?.count).toBe(12);
    s = ops.addToCart(s, "ca2").state;
    expect(batchView(s, "evening")?.count).toBe(12); // cart never counts
    const r = ops.placeOrder(s, 1);
    s = r.state;
    expect(batchView(s, "evening")?.count).toBe(13);
    s = ops.cancelOrder(s, r.value!.id).state;
    expect(batchView(s, "evening")?.count).toBe(12);
  });
  it("CraveSignal submissions never change the batch", () => {
    const s = ops.submitCrave(seedState(), { cuisine: "Street food", category: "Snacks", diet: "Vegetarian", occasion: "Regular day", day: "Fri", timeWindow: "Evening snacks" }).state;
    expect(batchView(s, "evening")?.count).toBe(12);
    expect(s.crave.total).toBe(101);
  });
  it("threshold met with operational hold does not approve dispatch", () => {
    let s = ops.simSetCount(seedState(), "evening", 20, 1).state;
    expect(batchView(s, "evening")?.dispatchApproved).toBe(true);
    s = ops.updateWindow(s, "evening", { operationalHold: true }).state;
    const v = batchView(s, "evening");
    expect(v?.thresholdMet).toBe(true);
    expect(v?.dispatchApproved).toBe(false);
    expect(v?.status).toBe("operational_hold");
  });
  it("orders beyond capacity are not counted", () => {
    const s = ops.simSetCount(ops.setAssumptions(seedState(), { campusDropCapacity: 22 }).state, "evening", 30, 1).state;
    expect(batchView(s, "evening")?.count).toBe(22);
  });
});
