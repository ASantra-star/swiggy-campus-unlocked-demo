import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, PageHeader, VegMark, rupee } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { batchView, countBy, filterHistory } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { DAYPARTS, DP_LABEL, RESTAURANTS, SEED_HISTORY } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/intelligence")({
  head: () => pageHead("Campus Intelligence", "How MessMate (WHEN), CraveSignal (WHAT), confirmed orders and CampusDrop connect."),
  component: Intel,
});

function Intel() {
  const { state } = useCampus();
  const rows = filterHistory([...SEED_HISTORY, ...state.historyAdded], { weekday: "all", daypart: "all", weeks: 4, category: "all" });
  const dp = [...countBy(rows, (r) => r.daypart)].sort((a, b) => b[1] - a[1])[0];
  const when = dp?.[0] ?? "evening";
  const what = Object.entries(state.crave.category).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Snacks";
  const win = state.windows.find((w) => w.daypart === when) ?? state.windows[0];
  const v = win ? batchView(state, win.id) : null;
  const items = (win?.restaurantIds ?? []).flatMap((id) => {
    const r = RESTAURANTS.find((x) => x.id === id);
    return r ? r.menu.filter((m) => m.tags.some((t) => t === what)).map((m) => ({ r, m })) : [];
  });
  const fallback = items.length ? items : (win?.restaurantIds ?? []).flatMap((id) => RESTAURANTS.find((x) => x.id === id)?.menu.slice(0, 1).map((m) => ({ r: RESTAURANTS.find((x) => x.id === id)!, m })) ?? []);
  const Step = ({ n, t, children }: { n: string; t: string; children: React.ReactNode }) => (
    <section className="card-surface p-4 sm:p-5"><div className="mb-1 text-[11px] font-black tracking-wider text-primary">{n}</div><h2 className="mb-2 text-lg font-extrabold">{t}</h2>{children}</section>
  );
  const Arrow = () => <ArrowDown className="mx-auto size-5 text-primary" aria-hidden />;
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <PageHeader eyebrow="Combined view" title="Campus Intelligence" actions={<DemoTag />}>The end-to-end logic, computed live from the shared demo state.</PageHeader>
      <Step n="1 · MESSMATE — WHEN" t={`${DP_LABEL[when] ?? when} looks strongest`}><p className="text-sm text-muted-foreground">{dp?.[1] ?? 0} confirmed demo orders in the last 4 weeks fall in this daypart — the most of {DAYPARTS.length}.</p><Button asChild variant="link" className="px-0"><Link to="/messmate" search={{ dp: when }}>Open in MessMate →</Link></Button></Step>
      <Arrow />
      <Step n="2 · CRAVESIGNAL — WHAT" t={`Students want ${what}`}><p className="text-sm text-muted-foreground">{state.crave.category[what] ?? 0} of {state.crave.total} voluntary signals pick {what}.</p><Button asChild variant="link" className="px-0"><Link to="/cravesignal">Add a signal →</Link></Button></Step>
      <Arrow />
      <Step n="3 · MENU CURATION" t={`Suggested ${win?.name ?? ""} menu`}>
        <ul className="divide-y rounded-xl border">{fallback.slice(0, 5).map(({ r, m }) => <li key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-3 text-sm"><VegMark veg={m.veg} /><span className="truncate">{m.name} · <span className="text-muted-foreground">{r.name.replace(" (demo)", "")}</span></span><b>{rupee(m.price)}</b></li>)}</ul>
        <div className="mt-2"><Explainer>This suggestion does not create orders or unlock a batch.</Explainer></div>
      </Step>
      <Arrow />
      <Step n="4 · CAMPUS UNLOCK — CONFIRMED DEMAND" t="Only confirmed eligible orders count">{win && <BatchTracker windowId={win.id} />}{win && <Button asChild className="mt-3 min-h-11"><Link to="/unlock/$windowId" params={{ windowId: win.id }}>Order in this window</Link></Button>}</Step>
      <Arrow />
      <Step n="5 · THRESHOLD ENGINE" t={v?.dispatchApproved ? "Run approved (demo)" : v?.thresholdMet ? "Threshold met — awaiting ops checks" : "Run not yet viable"}><p className="text-sm text-muted-foreground">{v?.explanation}</p><Button asChild variant="link" className="px-0"><Link to="/unlock">See the calculation →</Link></Button></Step>
      <Arrow />
      <Step n="6 · CAMPUSDROP — COLLECTION" t="Safe, staffed handover (proposed)"><p className="text-sm text-muted-foreground">Orders arrive sealed and labelled; students collect with a demo OTP.</p><Button asChild variant="link" className="px-0"><Link to="/campusdrop">Open CampusDrop →</Link></Button></Step>
    </div>
  );
}
