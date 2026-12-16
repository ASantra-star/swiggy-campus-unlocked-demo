import { Bike, Check, Crosshair, MapPin, Maximize2, Minus, Phone, Plus, Star } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ambientVehicles, buildCity, buildRoute, dAt, locate, nodeAt, simulate, type City, type P, type Route } from "@/lib/campus/citymap";
import { batchView } from "@/lib/campus/engine";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

const CITY: City = buildCity();
const HUB_NODE = nodeAt(CITY, 1, 7).id;
const CAMPUS_NODE = nodeAt(CITY, 10, 3).id;
const SPOT_NODES = [nodeAt(CITY, 2, 2).id, nodeAt(CITY, 4, 1).id, nodeAt(CITY, 6, 4).id, nodeAt(CITY, 8, 6).id];
const VEHICLES = ambientVehicles(CITY);

const FOLLOW_ZOOM = 1.9;

// Remembers when each window's rider started so the map keeps its place when you leave and return.
const clocks = new Map<string, number>();

type Ui = { d: number; t: number; moving: boolean };

function halo(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = "#3b372d", stroke = "rgba(255,255,255,0.92)") {
  ctx.lineWidth = 3.5; ctx.lineJoin = "round"; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

function polyPath(ctx: CanvasRenderingContext2D | Path2D, pts: P[]) {
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
}

/** Live map: the delivery partner collects from each merchant, then rides to CampusDrop along the roads. */
export function DeliveryMap({ windowId, className }: { windowId: string; className?: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  const stage = v?.window.fulfilmentStage ?? 1;
  const merchants = useMemo(() => (v?.window.restaurantIds ?? []).slice(0, SPOT_NODES.length).flatMap((id, i) => {
    const r = RESTAURANTS.find((x) => x.id === id);
    return r ? [{ r, node: SPOT_NODES[i]! }] : [];
  }), [v?.window.restaurantIds]);
  const route: Route = useMemo(() => buildRoute(CITY, [HUB_NODE, ...merchants.map((m) => m.node), CAMPUS_NODE]), [merchants]);
  const prof = useMemo(() => simulate(route, merchants.length, { speed: 380, dwell: 0.7 }), [route, merchants.length]);
  const lastPickD = route.stopD[merchants.length] ?? 0;

  const [follow, setFollow] = useState(true);
  const [ui, setUi] = useState<Ui>({ d: 0, t: 0, moving: false });
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ stage, follow, route, prof, lastPickD, key: windowId, merchants, zoomMul: 1 });
  live.current = { ...live.current, stage, follow, route, prof, lastPickD, key: windowId, merchants };

  useEffect(() => {
    const cv = canvas.current;
    const box = wrap.current;
    if (!cv || !box) return undefined;
    const ctx = cv.getContext("2d");
    if (!ctx) return undefined;
    let raf = 0;
    let last = 0;
    let lastUi = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth; h = box.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Static road geometry, built once.
    const localRoads = new Path2D();
    const arterialRoads = new Path2D();
    for (const e of CITY.edges) polyPath(e.arterial ? arterialRoads : localRoads, e.pts);
    const tones = ["#e6e1d6", "#e1dbcf", "#ebe7dd"];
    const bTone = tones.map(() => new Path2D());
    for (const b of CITY.buildings) bTone[b.tone]!.rect(b.r.x, b.r.y, b.r.w, b.r.h);

    const cam = { cx: CITY.W * 0.5, cy: CITY.H * 0.5, z: 0.6 };
    let heading = 0;
    let wasMoving = false;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 30 || w === 0) return;
      last = now;
      const s = live.current;
      if (s.stage < 4) clocks.delete(s.key);
      else if (!clocks.has(s.key)) clocks.set(s.key, s.stage >= 6 ? Date.now() - (s.prof.end + 1) * 1000 : Date.now());
      const t = clocks.has(s.key) ? (Date.now() - clocks.get(s.key)!) / 1000 : 0;
      const cap = s.stage >= 6 ? s.route.total : s.stage === 5 ? s.route.total * 0.96 : s.stage === 4 ? s.lastPickD : 0;
      const d = Math.min(dAt(s.prof, t), cap);
      const { p, heading: hd } = locate(s.route, d);
      const moving = s.stage >= 4 && d < cap - 0.5 && d > 0.5;
      const dh = ((hd - heading + 540) % 360) - 180;
      heading += dh * 0.35;
      wasMoving = moving;

      // Camera: follow the rider, or fit the whole route.
      const xs = s.route.pts.map((q) => q[0]);
      const ys = s.route.pts.map((q) => q[1]);
      const bx0 = Math.min(...xs) - 90; const bx1 = Math.max(...xs) + 120;
      const by0 = Math.min(...ys) - 90; const by1 = Math.max(...ys) + 90;
      const fitZ = Math.min(w / (bx1 - bx0), h / (by1 - by0));
      const following = s.follow && s.stage >= 4 && s.stage < 6;
      const tz = (following ? FOLLOW_ZOOM : fitZ) * s.zoomMul;
      const tx = following ? p[0] : (bx0 + bx1) / 2;
      const ty = following ? p[1] : (by0 + by1) / 2;
      const k = following ? 0.18 : 0.08;
      cam.cx += (tx - cam.cx) * k; cam.cy += (ty - cam.cy) * k; cam.z += (tz - cam.z) * 0.1;
      const z = cam.z;
      const proj = (x: number, y: number): P => [w / 2 + (x - cam.cx) * z, h / 2 + (y - cam.cy) * z];

      // ---- world layer ----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#f1eee6"; ctx.fillRect(0, 0, w, h);
      ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - cam.cx * z), dpr * (h / 2 - cam.cy * z));
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      // parks
      ctx.fillStyle = "#cfe4bd";
      for (const pk of CITY.parks) { ctx.beginPath(); ctx.roundRect(pk.x, pk.y, pk.w, pk.h, 8); ctx.fill(); }
      ctx.fillStyle = "#b8d8a4";
      for (const [tx2, ty2] of CITY.trees) { ctx.beginPath(); ctx.arc(tx2, ty2, 3.4, 0, Math.PI * 2); ctx.fill(); }
      // river
      ctx.beginPath(); polyPath(ctx, CITY.river.pts); ctx.strokeStyle = "#9fcbe9"; ctx.lineWidth = CITY.river.width + 6; ctx.stroke();
      ctx.beginPath(); polyPath(ctx, CITY.river.pts); ctx.strokeStyle = "#acd5f2"; ctx.lineWidth = CITY.river.width; ctx.stroke();
      // campus
      const cp = CITY.campus;
      ctx.fillStyle = "#fbe4d3"; ctx.strokeStyle = "#efb98f"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(cp.x, cp.y, cp.w, cp.h, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f0c8a8";
      for (const b of CITY.campusBuildings) ctx.fillRect(b.x, b.y, b.w, b.h);
      // buildings
      bTone.forEach((path, i) => { ctx.fillStyle = tones[i]!; ctx.fill(path); });
      // roads: local, then arterial on top
      ctx.strokeStyle = "#d8d2c2"; ctx.lineWidth = 11; ctx.stroke(localRoads);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8; ctx.stroke(localRoads);
      ctx.strokeStyle = "#e3c36a"; ctx.lineWidth = 17; ctx.stroke(arterialRoads);
      ctx.strokeStyle = "#fff0b5"; ctx.lineWidth = 13; ctx.stroke(arterialRoads);
      // route: travelled (grey) and remaining (orange)
      const idx = s.route.cum.findIndex((c) => c >= d);
      const cut = idx < 0 ? s.route.pts.length : idx;
      const done: P[] = [...s.route.pts.slice(0, cut), p];
      const rest: P[] = [p, ...s.route.pts.slice(cut)];
      ctx.beginPath(); polyPath(ctx, rest); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 10; ctx.stroke();
      ctx.beginPath(); polyPath(ctx, rest); ctx.strokeStyle = "#fc8019"; ctx.lineWidth = 6.5; ctx.stroke();
      ctx.beginPath(); polyPath(ctx, done); ctx.strokeStyle = "rgba(150,144,128,0.85)"; ctx.lineWidth = 5; ctx.stroke();
      // street labels
      ctx.font = "600 9px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const l of CITY.labels) { ctx.save(); ctx.translate(l.x, l.y); ctx.rotate((l.angle * Math.PI) / 180); halo(ctx, l.text, 0, 0, "#7d776a"); ctx.restore(); }
      // ambient traffic
      const time = now / 1000;
      for (const vh of VEHICLES) {
        const q = locate(vh.route, (vh.offset + time * vh.speed) % vh.route.total);
        ctx.save(); ctx.translate(q.p[0], q.p[1]); ctx.rotate((q.heading * Math.PI) / 180);
        ctx.fillStyle = vh.color; ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(-4.5, -2.4, 9, 4.8, 2); ctx.fill(); ctx.stroke(); ctx.restore();
      }

      // ---- screen layer (markers keep a steady size) ----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "700 11px system-ui, sans-serif";
      const hubN = CITY.nodes[HUB_NODE]!;
      const [hx, hy] = proj(hubN.x, hubN.y);
      ctx.beginPath(); ctx.arc(hx, hy, 8, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = "#6b7280"; ctx.stroke();
      halo(ctx, "Partner hub", hx, hy + 20);
      s.merchants.forEach((m, i) => {
        const n = CITY.nodes[m.node]!;
        const [mx, my] = proj(n.x, n.y);
        const done2 = s.stage >= 4 && t >= (s.prof.pickDone[i] ?? 1e9) && d >= (s.route.stopD[i + 1] ?? 0) - 1;
        const at = s.stage >= 4 && !done2 && Math.abs(d - (s.route.stopD[i + 1] ?? -1e9)) < 2;
        if (at) { ctx.beginPath(); ctx.arc(mx, my, 20 + 6 * Math.sin(now / 150), 0, Math.PI * 2); ctx.fillStyle = "rgba(252,128,25,0.25)"; ctx.fill(); }
        ctx.beginPath(); ctx.arc(mx, my, 13, 0, Math.PI * 2); ctx.fillStyle = done2 ? "#1ba672" : "#fff"; ctx.fill();
        ctx.lineWidth = 3.5; ctx.strokeStyle = done2 ? "#1ba672" : "#fc8019"; ctx.stroke();
        ctx.font = "800 13px system-ui, sans-serif"; ctx.fillStyle = done2 ? "#fff" : "#fc8019"; ctx.fillText(done2 ? "✓" : String(i + 1), mx, my + 0.5);
        ctx.font = "700 11px system-ui, sans-serif"; halo(ctx, m.r.name, mx, my + 25);
      });
      const cn2 = CITY.nodes[CAMPUS_NODE]!;
      const [cx2, cy2] = proj(cn2.x, cn2.y);
      ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.bezierCurveTo(cx2 - 22, cy2 - 22, cx2 - 21, cy2 - 40, cx2, cy2 - 46);
      ctx.bezierCurveTo(cx2 + 21, cy2 - 40, cx2 + 22, cy2 - 22, cx2, cy2); ctx.fillStyle = "#fc8019"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.font = "16px system-ui, sans-serif"; ctx.fillStyle = "#fff"; ctx.fillText("📦", cx2, cy2 - 26);
      ctx.font = "800 11px system-ui, sans-serif"; halo(ctx, "CampusDrop · XLRI Delhi-NCR", cx2, cy2 + 14, "#b4531b");
      // rider
      const [rx, ry] = proj(p[0], p[1]);
      if (moving) { ctx.beginPath(); ctx.arc(rx, ry, 20 + 7 * Math.sin(now / 220), 0, Math.PI * 2); ctx.fillStyle = "rgba(252,128,25,0.22)"; ctx.fill(); }
      ctx.beginPath(); ctx.arc(rx, ry, 14, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = "#fc8019"; ctx.stroke();
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(((heading + 90) * Math.PI) / 180);
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.5); ctx.lineTo(-6.5, 7); ctx.closePath(); ctx.fillStyle = "#fc8019"; ctx.fill(); ctx.restore();

      if (now - lastUi > 120) { lastUi = now; setUi({ d, t, moving: wasMoving }); }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  if (!v) return null;
  const { total } = route;
  const arrived = stage >= 6 && ui.d >= total - 1;
  const pickedUp = merchants.map((_, i) => stage >= 4 && ui.t >= (prof.pickDone[i] ?? 1e9) && ui.d >= (route.stopD[i + 1] ?? 0) - 1);
  const atStop = merchants.findIndex((_, i) => stage >= 4 && !pickedUp[i] && Math.abs(ui.d - (route.stopD[i + 1] ?? -1e9)) < 2);
  const remaining = Math.max(0, total - ui.d);
  const etaMin = Math.max(arrived ? 0 : 1, Math.ceil((remaining / total) * 14));
  const speed = ui.moving ? Math.round(22 + 6 * Math.sin(ui.t * 1.9)) : 0;
  const status = stage < 4 ? "Waiting for the batch to unlock"
    : arrived ? "Arrived at CampusDrop"
    : atStop >= 0 ? `Picking up at ${merchants[atStop]!.r.name}`
    : ui.d < lastPickD - 1 ? `Heading to ${merchants[pickedUp.filter(Boolean).length]?.r.name ?? "merchant"}`
    : "On the way to CampusDrop";
  const setZoom = (f: number) => { live.current.zoomMul = Math.max(0.6, Math.min(2.4, live.current.zoomMul * f)); };

  return (
    <section className={cn("card-surface overflow-hidden", className)} aria-label="Live delivery map">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Bike className="size-5 text-primary" aria-hidden />Live delivery</h2>
          <p className="text-sm text-muted-foreground">{status}{stage >= 4 && !arrived ? ` · arriving in about ${etaMin} min` : ""}</p>
        </div>
        <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", arrived ? "bg-success-soft text-success" : stage < 4 ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary")}>
          {stage >= 4 && !arrived && <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-primary" /></span>}
          {arrived ? (stage >= 7 ? "Ready for collection" : "Arrived at CampusDrop") : stage < 4 ? "Not dispatched" : "Live · updated just now"}
        </span>
      </div>
      <div ref={wrap} className="relative h-[22rem] w-full overflow-hidden bg-[#f1eee6] sm:h-[27rem]">
        <canvas ref={canvas} className="absolute inset-0 size-full" role="img" aria-label="Map showing the delivery partner's live position on the roads between the merchants and CampusDrop" />
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="rounded-full bg-card/95 px-2.5 py-1 shadow">{speed} km/h</span>
          <span className="rounded-full bg-card/95 px-2.5 py-1 shadow">{(remaining * 0.0042).toFixed(1)} km left</span>
        </div>
        <button type="button" onClick={() => setFollow((f) => !f)} className="absolute right-3 top-3 flex min-h-9 items-center gap-1.5 rounded-full bg-card/95 px-3 text-xs font-bold shadow" aria-pressed={follow}>
          {follow ? <><Maximize2 className="size-3.5" aria-hidden />Full route</> : <><Crosshair className="size-3.5" aria-hidden />Follow rider</>}
        </button>
        <div className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-lg bg-card shadow">
          <button type="button" aria-label="Zoom in" onClick={() => setZoom(1.25)} className="grid size-9 place-items-center border-b hover:bg-muted"><Plus className="size-4" /></button>
          <button type="button" aria-label="Zoom out" onClick={() => setZoom(0.8)} className="grid size-9 place-items-center hover:bg-muted"><Minus className="size-4" /></button>
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-card/90 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground shadow">N ↑</div>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5">
        <ol className="space-y-1.5 text-sm">
          {merchants.map((m, i) => (
            <li key={m.r.id} className="flex items-center gap-2">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold", pickedUp[i] ? "bg-success text-primary-foreground" : "bg-muted text-muted-foreground")}>{pickedUp[i] ? <Check className="size-3" aria-hidden /> : i + 1}</span>
              <span className="min-w-0 truncate"><b>{m.r.name}</b> <span className="text-muted-foreground">· {pickedUp[i] ? "picked up" : atStop === i ? "handing over now" : stage < 4 ? "pickup scheduled" : "on the route"}</span></span>
            </li>
          ))}
          <li className="flex items-center gap-2">
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", arrived ? "bg-success text-primary-foreground" : "bg-muted text-muted-foreground")}><MapPin className="size-3" aria-hidden /></span>
            <span><b>CampusDrop</b> <span className="text-muted-foreground">· {arrived ? "arrived, ready for collection" : `${v.window.timeLabel.split("–")[0]?.trim()} arrival`}</span></span>
          </li>
        </ol>
        <div className="flex items-center gap-3 rounded-xl bg-muted p-3 text-sm">
          <span className="grid size-10 place-items-center rounded-full bg-primary-soft text-lg" aria-hidden>🧑‍🍳</span>
          <span>
            <b className="block">Ravi K.</b>
            <span className="flex items-center gap-1 text-xs text-muted-foreground"><Star className="size-3 fill-current text-primary" aria-hidden />4.8 · Delivery partner</span>
          </span>
          <Phone className="ml-2 size-4 text-muted-foreground" aria-label="Call partner" />
        </div>
      </div>
    </section>
  );
}
