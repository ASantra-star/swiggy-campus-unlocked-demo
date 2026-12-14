import { createFileRoute, Link } from "@tanstack/react-router";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, PageHeader } from "@/components/campus/bits";
import { Journey } from "@/components/campus/Journey";
import { ThresholdPanel, WindowCard } from "@/components/campus/panels";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/campus/head";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/unlock/")({
  head: () => pageHead("Campus Unlock", "Scheduled delivery windows that unlock when confirmed eligible orders meet a dynamic threshold."),
  component: Unlock,
});

function Unlock() {
  const { state } = useCampus();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Proposed service · demo" title="Campus Unlock" actions={<Button asChild variant="outline"><Link to="/demo">Demo Controls</Link></Button>}>
        Order for a scheduled window. A delivery run is considered only when confirmed eligible orders meet the threshold <b>and</b> operational checks pass.
      </PageHeader>
      <Journey active="/unlock" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <BatchTracker />
        <div className="space-y-3">
          <Explainer>What counts: orders confirmed in demo checkout, for this window, before cutoff, within capacity, and not cancelled. What never counts: cart items, failed orders, cancellations, CraveSignal preferences, MessMate forecasts, shares and notifications.</Explainer>
          <div className="card-surface p-4 text-sm"><b>Statuses:</b> Window not opened → Collecting → Nearly unlocked → Unlocked. Also: Deadline missed, Capacity reached, Operational hold, Not economically viable.</div>
        </div>
      </div>
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="text-xl font-extrabold">Delivery windows</h2><DemoTag>Editable in Demo Controls</DemoTag></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {state.windows.map((w) => <WindowCard key={w.id} windowId={w.id} selected={w.id === state.selectedWindowId} />)}
        </div>
      </section>
      <ThresholdPanel />
    </div>
  );
}
