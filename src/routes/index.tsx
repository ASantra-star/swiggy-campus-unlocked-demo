import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Brain, Lightbulb, Search, ShoppingBag, UtensilsCrossed, Wine } from "lucide-react";
import { useState } from "react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, Pill, StatusBadge, rupee } from "@/components/campus/bits";
import { Journey } from "@/components/campus/Journey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { batchView, countBy, filterHistory, recommend } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { CATEGORIES, DP_LABEL, RESTAURANTS, SEED_HISTORY } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/")({
  head: () => pageHead("Home", "Swiggy Campus Unlock demo for XLRI Delhi-NCR: scheduled windows that unlock when enough confirmed orders arrive."),
  component: Home,
});

function Home() {
  const { state } = useCampus();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const rows = [...SEED_HISTORY, ...state.historyAdded];
  const rec = recommend(filterHistory(rows, { weekday: "all", daypart: "all", weeks: 4, category: "all" }), DP_LABEL)[0];
  const topCats = [...countBy(rows, (r) => r.category)].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const recent = [...state.orders].filter((o) => !o.simulated).reverse().slice(0, 3);
  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-primary-foreground/20 px-3 py-1 text-xs font-bold">XLRI Delhi-NCR · Aurangpur, Jhajjar</span>
              <span className="rounded-full bg-primary-foreground px-3 py-1 text-xs font-bold text-primary">Proposed service · Demo</span>
            </div>
            <h1 className="text-3xl font-black leading-tight sm:text-5xl">Your campus, unlocked for delivery.</h1>
            <p className="mt-3 max-w-xl text-sm opacity-95 sm:text-base">
              The mess, cafeteria and campus outlets already feed XLRI. What's limited is external delivery — a dedicated run only makes sense when enough students order together. Campus Unlock batches confirmed orders into scheduled windows.
            </p>
            <form className="relative mt-5 max-w-xl" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/food", search: { q: q.trim() || undefined } }); }}>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search biryani, momos, pizza…" aria-label="Search food" className="min-h-12 rounded-2xl border-0 bg-card pl-11 text-foreground" />
            </form>
          </div>
          <BatchTracker className="text-foreground" />
        </div>
      </section>

      <section aria-label="How it works">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold">How Campus Unlock works</h2><Link to="/intelligence" className="text-sm font-bold text-primary">See the full logic →</Link></div>
        <Journey />
      </section>

      <section aria-label="Swiggy services" className="grid gap-3 sm:grid-cols-3">
        {[
          { to: "/food" as const, t: "Food", d: "Curated campus menus", i: UtensilsCrossed },
          { to: "/instamart" as const, t: "Instamart", d: "Existing Swiggy service", i: ShoppingBag },
          { to: "/dineout" as const, t: "Dineout", d: "Existing Swiggy service", i: Wine },
        ].map((c) => (
          <Link key={c.to} to={c.to} className="card-surface grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4 hover:border-primary">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary"><c.i className="size-6" aria-hidden /></span>
            <span className="min-w-0"><b className="block">{c.t}</b><span className="text-xs text-muted-foreground">{c.d}</span></span>
            <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
      </section>

      <section aria-label="Delivery windows">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold">Today's delivery windows</h2><DemoTag>Demo windows</DemoTag>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {state.windows.map((w) => {
            const v = batchView(state, w.id);
            if (!v) return null;
            return (
              <Link key={w.id} to="/unlock/$windowId" params={{ windowId: w.id }} className="card-surface p-4 hover:border-primary">
                <div className="mb-1 font-bold">{w.name}</div>
                <div className="mb-2 text-xs text-muted-foreground">{w.timeLabel}</div>
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${v.progress}%` }} /></div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs"><b className="tabular-nums">{v.count}/{v.target ?? "—"}</b><StatusBadge status={v.status} /></div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card-surface p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2"><Brain className="size-5 text-primary" aria-hidden /><h2 className="text-lg font-extrabold">MessMate insight</h2><DemoTag /></div>
          {rec && <><p className="font-bold">{rec.title}</p><p className="mt-1 text-sm text-muted-foreground">{rec.evidence}</p></>}
          <Explainer>Descriptive pattern from seeded demo orders — not a forecast and not an order.</Explainer>
          <Button asChild variant="link" className="px-0"><Link to="/messmate">Explore MessMate →</Link></Button>
        </section>
        <section className="card-surface p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2"><Lightbulb className="size-5 text-primary" aria-hidden /><h2 className="text-lg font-extrabold">What are you craving?</h2></div>
          <p className="text-sm text-muted-foreground">Tell us what you'd like delivered. It shapes menus and merchant outreach. It's voluntary, aggregate-only, and never counts as an order.</p>
          <Button asChild className="mt-3 min-h-11"><Link to="/cravesignal">Share a CraveSignal</Link></Button>
        </section>
      </div>

      <section aria-label="Suggested categories">
        <h2 className="mb-3 text-xl font-extrabold">Popular on campus <span className="text-sm font-medium text-muted-foreground">(demo orders)</span></h2>
        <div className="flex flex-wrap gap-2">
          {topCats.map(([c, n]) => (
            <Link key={c} to="/food" search={{ cat: c }} className="min-h-11 rounded-full border bg-card px-4 py-2.5 text-sm font-semibold hover:border-primary">{c} <span className="text-muted-foreground">· {n}</span></Link>
          ))}
          {CATEGORIES.length === 0 && null}
        </div>
      </section>

      <section aria-label="Offers and ecosystem" className="grid gap-3 md:grid-cols-3">
        <div className="card-surface p-4"><Pill tone="warn">Swiggy One · existing</Pill><p className="mt-2 text-sm">Members could get the illustrative delivery fee waived on Campus Unlock orders (proposal).</p></div>
        <div className="card-surface p-4"><Pill tone="info">Group ordering · existing</Pill><p className="mt-2 text-sm">Share a window with your hostel wing. Shares never count as orders.</p></div>
        <div className="card-surface p-4"><Pill tone="success">Offer · demo</Pill><p className="mt-2 text-sm">First Campus Unlock order: illustrative ₹25 off. No real payment is taken.</p></div>
      </section>

      <section aria-label="Recent orders">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">Your recent orders</h2><Link to="/orders" className="text-sm font-bold text-primary">All orders →</Link></div>
        {recent.length === 0 ? (
          <div className="card-surface p-6 text-center text-sm text-muted-foreground">No demo orders yet. <Link to="/unlock" className="font-bold text-primary">Pick a window</Link> to place one.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {recent.map((o) => (
              <Link key={o.id} to="/orders/$orderId" params={{ orderId: o.id }} className="card-surface p-4 hover:border-primary">
                <div className="text-xs text-muted-foreground">{o.id}</div>
                <div className="font-bold">{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name}</div>
                <div className="text-sm">{rupee(o.total)} · <span className="capitalize">{o.collected ? "collected" : o.status}</span></div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
