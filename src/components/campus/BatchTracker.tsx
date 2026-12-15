import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, ShieldAlert, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { batchView, candidateOrders } from "@/lib/campus/engine";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";
import { DemoTag, StatusBadge } from "./bits";

/** Flashes "+n" whenever the count rises, so a new order is visible on screen. */
function useCountPulse(count: number) {
  const prev = useRef(count);
  const [pulse, setPulse] = useState<{ n: number; key: number } | null>(null);
  useEffect(() => {
    const diff = count - prev.current;
    prev.current = count;
    if (diff > 0) {
      setPulse({ n: diff, key: Date.now() });
      const t = setTimeout(() => setPulse(null), 1800);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [count]);
  return pulse;
}

export function BatchTracker({ windowId, compact = false, className }: { windowId?: string; compact?: boolean; className?: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId ?? state.selectedWindowId);
  const pulse = useCountPulse(v?.count ?? 0);
  if (!v) return null;
  const target = v.target;
  const mine = candidateOrders(state.orders, v.window.id).filter((o) => !o.simulated).length;
  const ticks = target ? Array.from({ length: Math.min(target, 40) }, (_, i) => i) : [];
  const bar = (
    <div className="relative" role="progressbar" aria-valuemin={0} aria-valuemax={target ?? 0} aria-valuenow={v.count} aria-label="Batch progress">
      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out", v.thresholdMet ? "from-success/70 to-success" : "from-primary/70 to-primary")} style={{ width: `${v.progress}%` }} />
      </div>
    </div>
  );
  const pulseBadge = pulse && (
    <span key={pulse.key} className="ml-1 inline-block animate-bounce rounded-full bg-success px-2 py-0.5 text-xs font-black text-primary-foreground" aria-live="polite">+{pulse.n}</span>
  );
  if (compact) {
    return (
      <Link to="/unlock/$windowId" params={{ windowId: v.window.id }} className={cn("card-surface block p-3", className)} data-testid="batch-compact">
        <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <span className="truncate text-sm font-bold">{v.window.name}</span>
          <span className="text-sm font-extrabold tabular-nums" data-testid="batch-count">{v.count}/{target ?? "—"}{pulseBadge}</span>
        </div>
        {bar}
        <div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge status={v.status} /></div>
      </Link>
    );
  }
  return (
    <section className={cn("card-surface p-4 sm:p-5", className)} aria-label={`${v.window.name} batch tracker`}>
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-lg font-extrabold">{v.window.name} batch</h3>
            <DemoTag>Illustrative threshold</DemoTag>
          </div>
          <p className="text-xs text-muted-foreground">{v.window.dayLabel} · {v.window.timeLabel} · cutoff {v.window.cutoffLabel}</p>
        </div>
        <StatusBadge status={v.status} />
      </div>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
        <span className="text-5xl font-black tabular-nums leading-none" data-testid="batch-count">{v.count}</span>
        <span className="text-lg font-bold text-muted-foreground">/ {target ?? "—"} confirmed orders</span>
        {pulseBadge}
      </div>
      {bar}
      {ticks.length > 0 && (
        <div className="mt-1.5 flex gap-px" aria-hidden>
          {ticks.map((i) => <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", i < v.count ? (v.thresholdMet ? "bg-success" : "bg-primary") : "bg-border")} />)}
        </div>
      )}
      {mine > 0 && <p className="mt-2 text-xs font-semibold text-primary">{mine} of these {mine === 1 ? "is" : "are"} yours</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-lg bg-muted p-2"><Users className="mx-auto mb-0.5 size-4" aria-hidden /><b className="block text-base">{v.remaining ?? "—"}</b>more needed</div>
        <div className="rounded-lg bg-muted p-2"><Clock className="mx-auto mb-0.5 size-4" aria-hidden /><b className="block text-base">{v.progress}%</b>progress</div>
        <div className={cn("rounded-lg p-2", v.dispatchApproved ? "bg-success-soft text-success" : "bg-muted")}>
          {v.dispatchApproved ? <CheckCircle2 className="mx-auto mb-0.5 size-4" aria-hidden /> : <ShieldAlert className="mx-auto mb-0.5 size-4" aria-hidden />}
          <b className="block text-base">{v.dispatchApproved ? "Approved" : v.thresholdMet ? "Ops check" : "Not yet"}</b>dispatch
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{v.explanation}</p>
    </section>
  );
}
