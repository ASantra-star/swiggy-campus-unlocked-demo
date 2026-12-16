/**
 * A self-contained city map: a jittered road network with arterials, a river, parks and
 * buildings, plus road routing and a vehicle speed profile. No tiles, keys or network calls.
 */
export type P = [number, number];
export interface MapNode { id: number; x: number; y: number; col: number; row: number }
export interface MapEdge { a: number; b: number; pts: P[]; arterial: boolean; len: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface City {
  W: number; H: number;
  nodes: MapNode[]; edges: MapEdge[];
  adj: { to: number; edge: MapEdge; rev: boolean }[][];
  river: { pts: P[]; width: number };
  parks: Rect[]; trees: P[]; buildings: { r: Rect; tone: number }[]; campus: Rect; campusBuildings: Rect[];
  labels: { text: string; x: number; y: number; angle: number }[];
  cols: number; rows: number;
}

const COLS = 12;
const ROWS = 9;
const SX = 120;
const SY = 110;
const OX = 80;
const OY = 80;

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARTERIAL_ROWS = new Set([3]);
const ARTERIAL_COLS = new Set([6]);
const isArterial = (c1: number, r1: number, c2: number, r2: number) =>
  (r1 === r2 && ARTERIAL_ROWS.has(r1)) || (c1 === c2 && ARTERIAL_COLS.has(c1));
const isRing = (c1: number, r1: number, c2: number, r2: number) =>
  (r1 === r2 && (r1 === 0 || r1 === ROWS - 1)) || (c1 === c2 && (c1 === 0 || c1 === COLS - 1));

const plen = (pts: P[]) => pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]), 0);

export function buildCity(seed = 11): City {
  const rand = rng(seed);
  const W = OX * 2 + (COLS - 1) * SX;
  const H = OY * 2 + (ROWS - 1) * SY;
  const nodes: MapNode[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const straight = ARTERIAL_ROWS.has(r) || ARTERIAL_COLS.has(c);
      const j = straight ? 6 : 24;
      const jx = ARTERIAL_COLS.has(c) ? 0 : (rand() - 0.5) * 2 * j;
      const jy = ARTERIAL_ROWS.has(r) ? 0 : (rand() - 0.5) * 2 * j;
      nodes.push({ id: r * COLS + c, x: OX + c * SX + jx, y: OY + r * SY + jy, col: c, row: r });
    }
  }
  const at = (c: number, r: number) => nodes[r * COLS + c]!;

  type Cand = { a: number; b: number; protectedEdge: boolean; arterial: boolean; diag: boolean };
  const cands: Cand[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c < COLS - 1) cands.push({ a: at(c, r).id, b: at(c + 1, r).id, protectedEdge: isRing(c, r, c + 1, r) || isArterial(c, r, c + 1, r), arterial: isArterial(c, r, c + 1, r), diag: false });
      if (r < ROWS - 1) cands.push({ a: at(c, r).id, b: at(c, r + 1).id, protectedEdge: isRing(c, r, c, r + 1) || isArterial(c, r, c, r + 1), arterial: isArterial(c, r, c, r + 1), diag: false });
      if (c < COLS - 1 && r < ROWS - 1 && rand() < 0.07 && !ARTERIAL_ROWS.has(r) && !ARTERIAL_ROWS.has(r + 1)) {
        cands.push({ a: at(c, r).id, b: at(c + 1, r + 1).id, protectedEdge: false, arterial: false, diag: true });
      }
    }
  }
  const connected = (list: Cand[]) => {
    const adj = new Map<number, number[]>();
    for (const e of list) { (adj.get(e.a) ?? adj.set(e.a, []).get(e.a)!).push(e.b); (adj.get(e.b) ?? adj.set(e.b, []).get(e.b)!).push(e.a); }
    const seen = new Set<number>([0]);
    const q = [0];
    while (q.length) for (const n of adj.get(q.pop()!) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); }
    return seen.size === nodes.length;
  };
  let kept = [...cands];
  const removable = kept.filter((e) => !e.protectedEdge && !e.diag).sort(() => rand() - 0.5);
  for (const e of removable.slice(0, Math.floor(removable.length * 0.16))) {
    const next = kept.filter((x) => x !== e);
    if (connected(next)) kept = next;
  }

  const edges: MapEdge[] = kept.map((e) => {
    const A = nodes[e.a]!;
    const B = nodes[e.b]!;
    let pts: P[] = [[A.x, A.y], [B.x, B.y]];
    if (!e.arterial && !e.diag && rand() < 0.3) {
      const mx = (A.x + B.x) / 2;
      const my = (A.y + B.y) / 2;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const L = Math.hypot(dx, dy) || 1;
      const off = (rand() < 0.5 ? -1 : 1) * (12 + rand() * 14);
      const cx = mx + (-dy / L) * off;
      const cy = my + (dx / L) * off;
      pts = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return [(1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * cx + t * t * B.x, (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * cy + t * t * B.y] as P;
      });
    }
    return { a: e.a, b: e.b, pts, arterial: e.arterial, len: plen(pts) };
  });
  const adj: City["adj"] = nodes.map(() => []);
  for (const e of edges) {
    adj[e.a]!.push({ to: e.b, edge: e, rev: false });
    adj[e.b]!.push({ to: e.a, edge: e, rev: true });
  }

  const riverY = (x: number) => H * 0.6 + Math.sin(x / 230) * 38;
  const river = { pts: Array.from({ length: 41 }, (_, i) => { const x = -60 + ((W + 120) * i) / 40; return [x, riverY(x)] as P; }), width: 44 };

  const campusNode = at(10, 3);
  const campus: Rect = { x: at(10, 2).x + 16, y: at(10, 2).y + 14, w: at(11, 2).x - at(10, 2).x - 32, h: campusNode.y - at(10, 2).y - 28 };
  const campusBuildings: Rect[] = [
    { x: campus.x + 8, y: campus.y + 8, w: 26, h: 18 }, { x: campus.x + 42, y: campus.y + 10, w: 20, h: 26 },
    { x: campus.x + 10, y: campus.y + 36, w: 30, h: 14 }, { x: campus.x + 48, y: campus.y + 44, w: 18, h: 14 },
  ];

  const parks: Rect[] = [];
  const trees: P[] = [];
  const buildings: City["buildings"] = [];
  const hasDiagonal = (c: number, r: number) => edges.some((e) => e.pts.length === 2 && ((nodes[e.a]!.col === c && nodes[e.a]!.row === r && nodes[e.b]!.col === c + 1 && nodes[e.b]!.row === r + 1)));
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const tl = at(c, r); const tr = at(c + 1, r); const bl = at(c, r + 1); const br = at(c + 1, r + 1);
      const x0 = Math.max(tl.x, bl.x) + 15; const x1 = Math.min(tr.x, br.x) - 15;
      const y0 = Math.max(tl.y, tr.y) + 15; const y1 = Math.min(bl.y, br.y) - 15;
      if (x1 - x0 < 30 || y1 - y0 < 26) continue;
      if (c === 10 && r === 2) continue; // campus
      if (hasDiagonal(c, r)) continue;
      const cy = (y0 + y1) / 2;
      const cx = (x0 + x1) / 2;
      if (Math.abs(cy - riverY(cx)) < river.width / 2 + (y1 - y0) / 2) continue; // river
      if (rand() < 0.1) {
        parks.push({ x: x0 - 4, y: y0 - 4, w: x1 - x0 + 8, h: y1 - y0 + 8 });
        for (let i = 0; i < 9; i++) trees.push([x0 + rand() * (x1 - x0), y0 + rand() * (y1 - y0)]);
        continue;
      }
      const cols = 2 + Math.floor(rand() * 2);
      const rws = 2;
      const cw = (x1 - x0) / cols;
      const ch = (y1 - y0) / rws;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rws; j++) {
        if (rand() < 0.14) continue;
        const pad = 2 + rand() * 4;
        buildings.push({ r: { x: x0 + i * cw + pad, y: y0 + j * ch + pad, w: cw - pad * 2, h: ch - pad * 2 }, tone: Math.floor(rand() * 3) });
      }
    }
  }

  const labels = [
    { text: "Jhajjar Road", x: at(3, 3).x + SX / 2, y: at(3, 3).y - 6, angle: 0 },
    { text: "Jhajjar Road", x: at(8, 3).x + SX / 2, y: at(8, 3).y - 6, angle: 0 },
    { text: "NH 352", x: at(6, 1).x + 7, y: at(6, 1).y + SY / 2, angle: 90 },
    { text: "NH 352", x: at(6, 6).x + 7, y: at(6, 6).y + SY / 2, angle: 90 },
    { text: "Ring Road", x: at(4, 0).x + SX / 2, y: at(4, 0).y - 6, angle: 0 },
    { text: "Ring Road", x: at(5, 8).x + SX / 2, y: at(5, 8).y - 6, angle: 0 },
    { text: "Canal Road", x: at(0, 4).x + 7, y: at(0, 4).y + SY / 2, angle: 90 },
    { text: "Yamuna Nagar Link", x: W * 0.28, y: riverY(W * 0.28) + 4, angle: -4 },
  ];

  return { W, H, nodes, edges, adj, river, parks, trees, buildings, campus, campusBuildings, labels, cols: COLS, rows: ROWS };
}

export const nodeAt = (city: City, col: number, row: number) => city.nodes[row * city.cols + col]!;

export function shortestPath(city: City, from: number, to: number): P[] {
  const n = city.nodes.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<{ node: number; edge: MapEdge; rev: boolean } | null>(n).fill(null);
  const done = new Array<boolean>(n).fill(false);
  dist[from] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!done[i] && (u === -1 || dist[i]! < dist[u]!)) u = i;
    if (u === -1 || dist[u] === Infinity) break;
    done[u] = true;
    if (u === to) break;
    for (const { to: v, edge, rev } of city.adj[u]!) {
      const nd = dist[u]! + edge.len * (edge.arterial ? 0.85 : 1);
      if (nd < dist[v]!) { dist[v] = nd; prev[v] = { node: u, edge, rev }; }
    }
  }
  const legs: P[][] = [];
  let cur = to;
  while (cur !== from) {
    const p = prev[cur];
    if (!p) break;
    legs.push(p.rev ? [...p.edge.pts].reverse() : p.edge.pts);
    cur = p.node;
  }
  const pts: P[] = [[city.nodes[from]!.x, city.nodes[from]!.y]];
  for (const leg of legs.reverse()) for (const pt of leg.slice(1)) pts.push(pt);
  return pts;
}

export interface Route { pts: P[]; cum: number[]; total: number; stopD: number[] }

/** A road route through the given nodes in order. stopD[i] is the distance at which stop i is reached. */
export function buildRoute(city: City, nodeIds: number[]): Route {
  const pts: P[] = [[city.nodes[nodeIds[0]!]!.x, city.nodes[nodeIds[0]!]!.y]];
  const stopIdx = [0];
  for (let i = 1; i < nodeIds.length; i++) {
    const leg = shortestPath(city, nodeIds[i - 1]!, nodeIds[i]!);
    for (const p of leg.slice(1)) pts.push(p);
    stopIdx.push(pts.length - 1);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  return { pts, cum, total: cum[cum.length - 1]!, stopD: stopIdx.map((i) => cum[i]!) };
}

export function locate(route: Route, d: number): { p: P; heading: number } {
  const { pts, cum, total } = route;
  const dd = Math.max(0, Math.min(total, d));
  let lo = 1;
  let hi = pts.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid]! < dd) lo = mid + 1; else hi = mid; }
  const a = pts[lo - 1]!;
  const b = pts[lo]!;
  const len = cum[lo]! - cum[lo - 1]!;
  const f = len === 0 ? 0 : (dd - cum[lo - 1]!) / len;
  return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], heading: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI };
}

export interface Profile { ts: number[]; ds: number[]; end: number; pickDone: number[] }

/** Drives the route like a scooter: slows for turns, stops at each pickup, then continues. */
export function simulate(route: Route, pickups: number, opts: { speed?: number; dwell?: number } = {}): Profile {
  const SPEED = opts.speed ?? 300;
  const DWELL = opts.dwell ?? 0.9;
  const ACC = 650;
  const BRAKE = 900;
  const dt = 0.04;
  const stops = route.stopD.slice(1);
  const corners: { d: number; ang: number }[] = [];
  for (let i = 1; i < route.pts.length - 1; i++) {
    const a = route.pts[i - 1]!; const b = route.pts[i]!; const c = route.pts[i + 1]!;
    const h1 = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const h2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let da = Math.abs(((h2 - h1) * 180) / Math.PI);
    if (da > 180) da = 360 - da;
    if (da > 35) corners.push({ d: route.cum[i]!, ang: da });
  }
  const ts = [0];
  const ds = [0];
  const pickDone: number[] = [];
  let t = 0; let d = 0; let v = 0; let si = 0; let dwell = 0;
  for (let it = 0; it < 40000 && si < stops.length; it++) {
    if (dwell > 0) {
      dwell -= dt; v = 0;
      if (dwell <= 0) { pickDone.push(t); si++; }
    } else {
      let f = 1;
      for (const c of corners) { const ahead = c.d - d; if (ahead > -6 && ahead < 55) f = Math.min(f, 0.3 + 0.7 * Math.max(0, ahead) / 55); }
      const dist = stops[si]! - d;
      if (dist < 90) f = Math.min(f, Math.max(0.1, dist / 90));
      const target = SPEED * f;
      v += Math.max(-BRAKE * dt, Math.min(ACC * dt, target - v));
      d += v * dt;
      if (stops[si]! - d <= 1.2) {
        d = stops[si]!; v = 0;
        if (si < pickups) dwell = DWELL; else { si++; }
      }
    }
    t += dt;
    ts.push(t); ds.push(d);
  }
  return { ts, ds, end: t, pickDone };
}

export function dAt(p: Profile, t: number) {
  if (t <= 0) return 0;
  if (t >= p.end) return p.ds[p.ds.length - 1]!;
  let lo = 0;
  let hi = p.ts.length - 1;
  while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (p.ts[mid]! <= t) lo = mid; else hi = mid; }
  const f = (t - p.ts[lo]!) / (p.ts[hi]! - p.ts[lo]! || 1);
  return p.ds[lo]! + (p.ds[hi]! - p.ds[lo]!) * f;
}

/** Ambient traffic: each vehicle loops along a random walk of roads. */
export function ambientVehicles(city: City, count = 18, seed = 5) {
  const rand = rng(seed);
  return Array.from({ length: count }, () => {
    let node = Math.floor(rand() * city.nodes.length);
    const pts: P[] = [[city.nodes[node]!.x, city.nodes[node]!.y]];
    let lastEdge: MapEdge | null = null;
    for (let i = 0; i < 14; i++) {
      const opts = city.adj[node]!.filter((o) => o.edge !== lastEdge);
      const pick = (opts.length ? opts : city.adj[node]!)[Math.floor(rand() * (opts.length || city.adj[node]!.length))]!;
      for (const p of (pick.rev ? [...pick.edge.pts].reverse() : pick.edge.pts).slice(1)) pts.push(p);
      lastEdge = pick.edge; node = pick.to;
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
    return { route: { pts, cum, total: cum[cum.length - 1]!, stopD: [] } as Route, speed: 28 + rand() * 40, offset: rand() * cum[cum.length - 1]!, color: ["#6b7a90", "#c8725a", "#5f9a7e", "#d4a64a", "#8a7fb0"][Math.floor(rand() * 5)]! };
  });
}
