import { describe, expect, it } from "vitest";
import { buildCity, buildRoute, dAt, locate, nodeAt, simulate } from "@/lib/campus/citymap";

describe("city map", () => {
  const city = buildCity();
  const ids = [nodeAt(city, 1, 7), nodeAt(city, 2, 2), nodeAt(city, 4, 1), nodeAt(city, 6, 4), nodeAt(city, 8, 6), nodeAt(city, 10, 3)].map((n) => n.id);
  const route = buildRoute(city, ids);
  it("routes along roads through every stop", () => {
    expect(route.total).toBeGreaterThan(1000);
    expect(route.stopD).toHaveLength(ids.length);
    expect(route.stopD.every((d, i) => i === 0 || d > route.stopD[i - 1]!)).toBe(true);
  });
  it("drives the route in a sensible time, stopping at each pickup", () => {
    const prof = simulate(route, 4);
    expect(prof.end).toBeGreaterThan(8);
    expect(prof.end).toBeLessThan(26);
    expect(prof.pickDone).toHaveLength(4);
    let last = -1;
    for (let t = 0; t <= prof.end; t += 0.25) { const d = dAt(prof, t); expect(d).toBeGreaterThanOrEqual(last); last = d; }
    expect(dAt(prof, prof.end + 5)).toBeCloseTo(route.total, 0);
    expect(locate(route, route.total).p).toEqual(route.pts[route.pts.length - 1]);
  });
});
