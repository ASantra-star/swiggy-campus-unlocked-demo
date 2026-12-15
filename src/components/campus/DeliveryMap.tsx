import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { Bike, Check, Crosshair, MapPin, Maximize2, Phone, Star } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { batchView } from "@/lib/campus/engine";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

type LL = [number, number];

// XLRI Delhi-NCR, Aurangpur / Dadri Toe, Jhajjar (approximate), and pickup points nearby.
const CAMPUS: LL = [28.5247, 76.7233];
const CAMPUS_DROP: LL = [28.5252, 76.7222];
const HUB: LL = [28.5428, 76.6962];
const SPOTS: LL[] = [[28.5342, 76.7128], [28.5301, 76.7032], [28.5168, 76.7086], [28.5123, 76.719]];

const RIDE_SECONDS = 12; // simulated time to complete the whole route
const DWELL = 0.9;
const FOLLOW_ZOOM = 15;

const COS = Math.cos((CAMPUS[0] * Math.PI) / 180);
const meters = (a: LL, b: LL) => Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 111320 * COS);

function buildRoute(stops: LL[]) {
  const cum = [0];
  for (let i = 1; i < stops.length; i++) cum.push(cum[i - 1]! + meters(stops[i - 1]!, stops[i]!));
  return { pts: stops, cum, total: cum[cum.length - 1]! };
}
type Route = ReturnType<typeof buildRoute>;

function locate(route: Route, d: number): { p: LL; bearing: number } {
  const { pts, cum, total } = route;
  const dd = Math.max(0, Math.min(total, d));
  let i = 1;
  while (i < pts.length - 1 && cum[i]! < dd) i++;
  const a = pts[i - 1]!;
  const b = pts[i]!;
  const len = cum[i]! - cum[i - 1]!;
  const f = len === 0 ? 0 : (dd - cum[i - 1]!) / len;
  const bearing = (Math.atan2((b[1] - a[1]) * COS, b[0] - a[0]) * 180) / Math.PI;
  return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], bearing };
}

function traveled(route: Route, d: number): LL[] {
  const out: LL[] = [route.pts[0]!];
  for (let i = 1; i < route.pts.length; i++) {
    if (route.cum[i]! <= d) out.push(route.pts[i]!);
    else break;
  }
  out.push(locate(route, d).p);
  return out;
}

function timeline(route: Route, nMerchants: number) {
  const speed = route.total / (RIDE_SECONDS - DWELL * nMerchants > 4 ? RIDE_SECONDS - DWELL * nMerchants : 4);
  const events: { t0: number; t1: number; d0: number; d1: number }[] = [];
  const pickDone: number[] = [];
  let t = 0;
  let d = 0;
  for (let i = 1; i <= nMerchants; i++) {
    const target = route.cum[i]!;
    const tt = (target - d) / speed;
    events.push({ t0: t, t1: t + tt, d0: d, d1: target });
    t += tt;
    d = target;
    events.push({ t0: t, t1: t + DWELL, d0: d, d1: d });
    t += DWELL;
    pickDone.push(t);
  }
  events.push({ t0: t, t1: t + (route.total - d) / speed, d0: d, d1: route.total });
  return { events, pickDone, end: t + (route.total - d) / speed };
}
type Timeline = ReturnType<typeof timeline>;

function dAt(tl: Timeline, t: number) {
  for (const e of tl.events) if (t <= e.t1) return e.t1 === e.t0 ? e.d1 : e.d0 + ((e.d1 - e.d0) * (t - e.t0)) / (e.t1 - e.t0);
  return tl.events[tl.events.length - 1]!.d1;
}

// Remembers when each window's rider started so the map keeps its place when you leave and return.
const clocks = new Map<string, number>();

const pinHtml = (label: string, done: boolean, name?: string) =>
  `<div class="sw-pin ${done ? "sw-pin-done" : ""}"><span>${done ? "✓" : label}</span></div>${name ? `<div class="sw-pin-label">${name}</div>` : ""}`;

type Ui = { d: number; t: number; moving: boolean };

/** Live map: the delivery partner collects from each merchant, then rides to CampusDrop. */
export function DeliveryMap({ windowId, className }: { windowId: string; className?: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  const stage = v?.window.fulfilmentStage ?? 1;
  const merchants = useMemo(() => (v?.window.restaurantIds ?? []).slice(0, SPOTS.length).flatMap((id, i) => {
    const r = RESTAURANTS.find((x) => x.id === id);
    return r ? [{ r, pt: SPOTS[i]! }] : [];
  }), [v?.window.restaurantIds]);
  const route = useMemo(() => buildRoute([HUB, ...merchants.map((m) => m.pt), CAMPUS_DROP]), [merchants]);
  const tl = useMemo(() => timeline(route, merchants.length), [route, merchants.length]);
  const lastPickD = route.cum[merchants.length] ?? 0;

  const [follow, setFollow] = useState(true);
  const [ui, setUi] = useState<Ui>({ d: 0, t: 0, moving: false });
  const mapEl = useRef<HTMLDivElement>(null);
  const live = useRef({ stage, follow, route, tl, lastPickD, key: windowId, merchants });
  live.current = { stage, follow, route, tl, lastPickD, key: windowId, merchants };

  useEffect(() => {
    const el = mapEl.current;
    if (!el) return undefined;
    let raf = 0;
    let dead = false;
    let map: Leaflet.Map | null = null;
    void import("leaflet").then((L) => {
      if (dead || !mapEl.current) return;
      map = L.map(mapEl.current, { zoomControl: false, scrollWheelZoom: false, attributionControl: true, zoomSnap: 0.25 });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
        subdomains: "abcd",
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);
      const s0 = live.current;
      const bounds = L.latLngBounds(s0.route.pts);
      map.fitBounds(bounds, { padding: [40, 40] });

      L.polyline(s0.route.pts, { color: "#9aa0a6", weight: 5, opacity: 0.8, dashArray: "2 9", lineCap: "round" }).addTo(map);
      const trail = L.polyline([HUB], { color: "#fc8019", weight: 6, opacity: 0.95, lineCap: "round", lineJoin: "round" }).addTo(map);

      const mk = (ll: LL, html: string, size: [number, number], anchor: [number, number]) => L.marker(ll, { icon: L.divIcon({ className: "", html, iconSize: size, iconAnchor: anchor }), keyboard: false }).addTo(map!);
      mk(HUB, `<div class="sw-hub"></div><div class="sw-pin-label">Partner hub</div>`, [20, 20], [10, 10]);
      const mMarkers = s0.merchants.map((m, i) => mk(m.pt, pinHtml(String(i + 1), false, m.r.name), [30, 30], [15, 15]));
      const pickedState = s0.merchants.map(() => false);
      mk(CAMPUS_DROP, `<div class="sw-drop"><span>📦</span></div><div class="sw-pin-label sw-drop-label">CampusDrop · XLRI Delhi-NCR</div>`, [40, 46], [20, 44]);
      const rider = L.marker(HUB, { icon: L.divIcon({ className: "", html: `<div class="sw-rider"><i class="sw-rider-pulse"></i><div class="sw-rider-dot"><svg viewBox="0 0 24 24" width="22" height="22" class="sw-rider-arrow"><path d="M12 3 L19 20 L12 16 L5 20 Z" fill="#fc8019"/></svg></div></div>`, iconSize: [40, 40], iconAnchor: [20, 20] }), zIndexOffset: 1000, keyboard: false }).addTo(map);

      let heading = 0;
      let wasFollowing = false;
      let lastUi = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const s = live.current;
        if (s.stage < 5) clocks.delete(s.key);
        else if (!clocks.has(s.key)) clocks.set(s.key, s.stage >= 7 ? Date.now() - (s.tl.end + 1) * 1000 : Date.now());
        const t = clocks.has(s.key) ? (Date.now() - clocks.get(s.key)!) / 1000 : 0;
        const cap = s.stage >= 7 ? s.route.total : s.stage === 6 ? s.route.total * 0.96 : s.stage === 5 ? s.lastPickD : 0;
        const d = Math.min(dAt(s.tl, t), cap);
        const { p, bearing } = locate(s.route, d);
        const moving = s.stage >= 5 && d < cap - 1;
        const following = s.follow && s.stage >= 5 && s.stage < 7;
        // Move the camera first, then place the rider and trail, so they never lag the view.
        if (following) {
          if (!wasFollowing) map!.setView(p, FOLLOW_ZOOM, { animate: false });
          else {
            const pt = map!.latLngToContainerPoint(p);
            const size = map!.getSize();
            map!.panBy([pt.x - size.x / 2, pt.y - size.y / 2], { animate: false });
          }
        } else if (wasFollowing) {
          map!.fitBounds(L.latLngBounds(s.route.pts), { padding: [40, 40], animate: true });
        }
        wasFollowing = following;
        rider.setLatLng(p);
        trail.setLatLngs(traveled(s.route, d));
        const dh = ((bearing - heading + 540) % 360) - 180;
        heading += dh * 0.2;
        const arrow = rider.getElement()?.querySelector<SVGElement>(".sw-rider-arrow");
        if (arrow) arrow.style.transform = `rotate(${heading}deg)`;
        const pulse = rider.getElement()?.querySelector<HTMLElement>(".sw-rider-pulse");
        if (pulse) pulse.style.display = moving ? "block" : "none";
        s.merchants.forEach((m, i) => {
          const done = s.stage >= 5 && t >= (s.tl.pickDone[i] ?? 1e9) && d >= (s.route.cum[i + 1] ?? 0) - 1;
          if (done !== pickedState[i]) {
            pickedState[i] = done;
            mMarkers[i]!.setIcon(L.divIcon({ className: "", html: pinHtml(String(i + 1), done, m.r.name), iconSize: [30, 30], iconAnchor: [15, 15] }));
          }
        });
        const now = performance.now();
        if (now - lastUi > 120) {
          lastUi = now;
          setUi({ d, t, moving });
        }
      };
      raf = requestAnimationFrame(loop);
    });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      map?.remove();
    };
  }, []);

  if (!v) return null;
  const { total } = route;
  const arrived = stage >= 7 && ui.d >= total - 1;
  const pickedUp = merchants.map((_, i) => stage >= 5 && ui.t >= (tl.pickDone[i] ?? 1e9) && ui.d >= (route.cum[i + 1] ?? 0) - 1);
  const atStop = merchants.findIndex((_, i) => stage >= 5 && !pickedUp[i] && Math.abs(ui.d - (route.cum[i + 1] ?? -1e9)) < 2);
  const remaining = Math.max(0, total - ui.d);
  const etaMin = Math.max(arrived ? 0 : 1, Math.ceil((remaining / total) * 14));
  const speed = ui.moving ? Math.round(24 + 5 * Math.sin(ui.t * 1.7)) : 0;
  const status = stage < 5 ? "Waiting for the batch to unlock"
    : arrived ? "Arrived at CampusDrop"
    : atStop >= 0 ? `Picking up at ${merchants[atStop]!.r.name}`
    : ui.d < lastPickD - 1 ? `Heading to ${merchants[pickedUp.filter(Boolean).length]?.r.name ?? "merchant"}`
    : "On the way to CampusDrop";

  return (
    <section className={cn("card-surface overflow-hidden", className)} aria-label="Live delivery map">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 pb-3 sm:p-5 sm:pb-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><Bike className="size-5 text-primary" aria-hidden />Live delivery</h2>
          <p className="text-sm text-muted-foreground">{status}{stage >= 5 && !arrived ? ` · arriving in about ${etaMin} min` : ""}</p>
        </div>
        <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", arrived ? "bg-success-soft text-success" : stage < 5 ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary")}>
          {stage >= 5 && !arrived && <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-primary" /></span>}
          {arrived ? "Ready for collection" : stage < 5 ? "Not dispatched" : "Live · updated just now"}
        </span>
      </div>
      <div className="relative z-0 bg-[#e8eaed]">
        <div ref={mapEl} className="h-[22rem] w-full sm:h-[26rem]" role="application" aria-label="Map of the delivery partner's live position near XLRI Delhi-NCR" />
        <div className="pointer-events-none absolute left-3 top-3 z-[500] flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="rounded-full bg-card/95 px-2.5 py-1 shadow">{speed} km/h</span>
          <span className="rounded-full bg-card/95 px-2.5 py-1 shadow">{(remaining / 1000).toFixed(1)} km left</span>
        </div>
        <button type="button" onClick={() => setFollow((f) => !f)} className="absolute right-3 top-3 z-[500] flex min-h-9 items-center gap-1.5 rounded-full bg-card/95 px-3 text-xs font-bold shadow" aria-pressed={follow}>
          {follow ? <><Maximize2 className="size-3.5" aria-hidden />Full route</> : <><Crosshair className="size-3.5" aria-hidden />Follow rider</>}
        </button>
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-5">
        <ol className="space-y-1.5 text-sm">
          {merchants.map((m, i) => (
            <li key={m.r.id} className="flex items-center gap-2">
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold", pickedUp[i] ? "bg-success text-primary-foreground" : "bg-muted text-muted-foreground")}>{pickedUp[i] ? <Check className="size-3" aria-hidden /> : i + 1}</span>
              <span className="min-w-0 truncate"><b>{m.r.name}</b> <span className="text-muted-foreground">· {pickedUp[i] ? "picked up" : atStop === i ? "handing over now" : stage < 5 ? "pickup scheduled" : "on the route"}</span></span>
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
