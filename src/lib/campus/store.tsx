import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { batchView, eligibleOrders, orderStage } from "./engine";
import { LocalCampusAdapter } from "./mcp-adapter";
import * as ops from "./ops";
import type { OpResult } from "./ops";
import { seedState, STATE_VERSION } from "./seed";
import type { CampusState } from "./types";

/** How many other students collect automatically once the delivery arrives. */
const AUTO_COLLECT_MAX = 5;
const KEY = "swiggy-campus-unlock-demo";

interface Store {
  state: CampusState;
  hydrated: boolean;
  /** Run a pure op; shows its error as a toast and returns the result. */
  run: <T>(op: (s: CampusState) => OpResult<T>, success?: string) => OpResult<T>;
  adapter: LocalCampusAdapter;
}

const Ctx = createContext<Store | null>(null);

export function CampusProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CampusState>(seedState);
  const [hydrated, setHydrated] = useState(false);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CampusState;
        if (parsed.version === STATE_VERSION) {
          ref.current = parsed;
          setState(parsed);
        }
      }
    } catch {
      /* storage unavailable: keep seed */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, hydrated]);

  const commit = useCallback((s: CampusState) => {
    ref.current = s;
    setState(s);
  }, []);

  const run = useCallback(
    <T,>(op: (s: CampusState) => OpResult<T>, success?: string) => {
      const r = op(ref.current);
      if (r.ok) commit(r.state);
      if (r.error) toast[r.ok ? "warning" : "error"](r.error);
      else if (r.ok && success) toast.success(success);
      return r;
    },
    [commit],
  );

  const tick = useRef(0);
  // Live simulation: once the student has an active order, classmates keep joining
  // the batch and an approved run moves through preparation, dispatch and arrival.
  useEffect(() => {
    if (!hydrated) return;
    const id = setInterval(() => {
      const s = ref.current;
      if (!s.autoplay) return;
      tick.current += 1;
      let next = s;
      for (const w of s.windows) {
        const mine = next.orders.some((o) => o.windowId === w.id && !o.simulated && o.status === "confirmed" && !o.collected);
        if (!mine) continue;
        const v = batchView(next, w.id);
        if (!v) continue;
        if (v.canOrder && !v.thresholdMet) {
          const k = Math.min(v.remaining ?? 1, Math.random() < 0.3 ? 2 : 1);
          const r = ops.simAdd(next, w.id, k, Date.now());
          if (r.ok) next = r.state;
          if (r.ok && (batchView(next, w.id)?.thresholdMet ?? false)) toast.success(`${w.name} batch unlocked — the run is on.`);
        } else if (v.dispatchApproved && w.fulfilmentStage < 7 && tick.current % 3 === 0) {
          const r = ops.advanceFulfilment(next, w.id);
          if (r.ok) next = r.state;
          if (r.ok && (batchView(next, w.id)?.window.fulfilmentStage ?? 0) >= 7) toast.success(`Your ${w.name} order is ready for collection at CampusDrop.`);
        } else if (v.dispatchApproved && w.fulfilmentStage >= 7) {
          // At CampusDrop a few other students arrive: their OTPs are typed in, then verified.
          const manifest = () => eligibleOrders(next.orders, w.id, v.threshold.capacity).filter((o) => o.simulated);
          for (const o of manifest().filter((x) => x.otpFilled && !x.collected)) {
            const r = ops.collectOrder(next, o.id, o.otp, Date.now());
            if (r.ok) next = r.state;
          }
          const room = AUTO_COLLECT_MAX - manifest().filter((x) => x.collected || x.otpFilled).length;
          for (const o of manifest().filter((x) => !x.collected && !x.otpFilled && orderStage(next, x) === 7).slice(0, Math.min(room, 2))) {
            const r = ops.fillOtp(next, o.id);
            if (r.ok) next = r.state;
          }
        }
      }
      if (next !== s) commit(next);
    }, 1700);
    return () => clearInterval(id);
  }, [hydrated, commit]);

  const adapter = useMemo(() => new LocalCampusAdapter(() => ref.current, commit), [commit]);
  const value = useMemo(() => ({ state, hydrated, run, adapter }), [state, hydrated, run, adapter]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCampus() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCampus must be inside CampusProvider");
  return c;
}
