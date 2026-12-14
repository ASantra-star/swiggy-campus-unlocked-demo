import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { LocalCampusAdapter } from "./mcp-adapter";
import type { OpResult } from "./ops";
import { seedState, STATE_VERSION } from "./seed";
import type { CampusState } from "./types";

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

  const adapter = useMemo(() => new LocalCampusAdapter(() => ref.current, commit), [commit]);
  const value = useMemo(() => ({ state, hydrated, run, adapter }), [state, hydrated, run, adapter]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCampus() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCampus must be inside CampusProvider");
  return c;
}
