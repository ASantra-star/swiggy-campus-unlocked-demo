import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, ShieldAlert, Users } from "lucide-react";
import { batchView } from "@/lib/campus/engine";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";
import { DemoTag, StatusBadge } from "./bits";

export function BatchTracker({ windowId, compact = false, className }: { windowId?: string; compact?: boolean; className?: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId ?? state.selectedWindowId);
  if (!v) return null;
  const target = v.target;
  const bar = (
    <div className="h-3 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={target ?? 0} aria-valuenow={v.count} aria-label="Batch progress">
      <div className={cn("h-full rounded-full transition-all duration-500", v.thresholdMet ? "bg-success" : "bg-primary")} style={{ width: `${v.progress}%` }} />
    </div>
  );
  if (compact) {
    return (
      <Link to="/unlock/$windowId" params={{ windowId: v.window.id }} className={cn("card-surface block p-3", className)} data-testid="batch-compact">
        <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <span className="truncate text-sm font-bold">{v.window.name} batch</span>
          <span className="text-sm font-extrabold tabular-nums" data-testid="batch-count">
            {v.count}/{target ?? "—"}
          </span>
        </div>
        {bar}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={v.status} />
        </div>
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
          <p className="text-xs text-muted-foreground">
            {v.window.dayLabel} · {v.window.timeLabel} · cutoff {v.window.cutoffLabel}
          </p>
        </div>
        <StatusBadge status={v.status} />
      </div>
      <div className="mb-2 flex items-baseline gap-2">
        <span className="text-4xl font-black tabular-nums" data-testid="batch-count">{v.count}</span>
        <span className="text-lg font-bold text-muted-foreground">/ {target ?? "—"} confirmed eligible orders</span>
      </div>
      {bar}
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
