import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, Info, UtensilsCrossed } from "lucide-react";
import { z } from "zod";
import { DemoTag, Explainer, PageHeader, Stat, rupee } from "@/components/campus/bits";
import { BarViz, ChartCard, DonutViz, TrendViz, type Datum } from "@/components/campus/charts";
import { Journey } from "@/components/campus/Journey";
import { countBy, filterHistory, recommend } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { CATEGORIES, DAYPARTS, DP_LABEL, OCCASIONS, SEED_HISTORY, WEEKDAYS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/messmate")({
  validateSearch: z.object({
    day: z.union([z.string(), z.number()]).optional(),
    dp: z.string().optional(),
    weeks: z.number().optional(),
    cat: z.string().optional(),
    compare: z.boolean().optional(),
    metric: z.string().optional(),
  }),
  head: () => pageHead("MessMate", "Descriptive demand patterns from past orders that suggest WHEN a delivery window may be useful."),
  component: MessMate,
});

function Seg<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="min-w-0">
      <div className="mb-1 text-xs font-bold text-muted-foreground">{label}</div>
      <div className="flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label={label}>
        {options.map((o) => (
          <button key={String(o.v)} aria-pressed={value === o.v} onClick={() => onChange(o.v)} className={cn("min-h-10 shrink-0 rounded-full border px-3 text-xs font-semibold", value === o.v ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{o.l}</button>
        ))}
      </div>
    </div>
  );
}

function MessMate() {
  const s = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state } = useCampus();
  const day = s.day === undefined ? "all" : String(s.day);
  const dp = s.dp ?? "all";
  const weeks = [2, 4, 8].includes(s.weeks ?? 4) ? (s.weeks ?? 4) : 4;
  const cat = s.cat ?? "all";
  const metric = s.metric === "index" ? "index" : "count";
  const set = (patch: Record<string, unknown>) => void navigate({ to: ".", search: (p) => ({ ...p, ...patch }), replace: true });

  const all = [...SEED_HISTORY, ...state.historyAdded];
  const f = { weekday: day === "all" ? ("all" as const) : Number(day), daypart: dp, weeks, category: cat };
  const rows = filterHistory(all, f);
  const confirmed = rows.filter((r) => !r.cancelled);
  const toIndex = (d: Datum[]) => {
    if (metric === "count") return d;
    const avg = d.reduce((t, x) => t + x.value, 0) / (d.length || 1);
    return d.map((x) => ({ ...x, value: avg ? Math.round((x.value / avg) * 100) : 0 }));
  };
  const unit = metric === "index" ? "Demand index (100 = avg)" : "Confirmed orders";

  // Weekday chart ignores the weekday filter so the comparison stays visible.
  const wdRows = filterHistory(all, { ...f, weekday: "all" });
  const wd = countBy(wdRows, (r) => r.weekday);
  const weekdayData = toIndex(WEEKDAYS.map((n, i) => ({ name: n, value: wd.get(i) ?? 0, highlight: day === "all" || Number(day) === i })));
  const dpRows = filterHistory(all, { ...f, daypart: "all" });
  const dpc = countBy(dpRows, (r) => r.daypart);
  const dpData = toIndex(DAYPARTS.map((d) => ({ name: d.label.replace(" snacks", ""), value: dpc.get(d.id) ?? 0, highlight: dp === "all" || dp === d.id })));
  const compareData: Datum[] = DAYPARTS.map((d) => {
    const wk = dpRows.filter((r) => !r.cancelled && r.daypart === d.id && r.weekday < 5).length / 5;
    const we = dpRows.filter((r) => !r.cancelled && r.daypart === d.id && r.weekday >= 5).length / 2;
    return { name: d.label.replace(" snacks", ""), value: Math.round(wk / weeks * 10) / 10, value2: Math.round(we / weeks * 10) / 10 };
  });
  const catRows = filterHistory(all, { ...f, category: "all" });
  const cc = countBy(catRows, (r) => r.category);
  const catData = toIndex(CATEGORIES.map((c) => ({ name: c, value: cc.get(c) ?? 0, highlight: cat === "all" || cat === c })).sort((a, b) => b.value - a.value));
  const oc = countBy(rows, (r) => r.occasion);
  const occData = toIndex(OCCASIONS.map((o) => ({ name: o, value: oc.get(o) ?? 0 })));
  const cancelData: Datum[] = DAYPARTS.map((d) => {
    const rr = dpRows.filter((r) => r.daypart === d.id);
    return { name: d.label.replace(" snacks", ""), value: rr.length ? Math.round((rr.filter((r) => r.cancelled).length / rr.length) * 100) : 0 };
  });
  const windowData = toIndex(state.windows.map((w) => ({ name: w.name.replace(" cravings", "").replace(" snacks", ""), value: dpc.get(w.daypart) ?? 0 })));
  const trendRows = filterHistory(all, { ...f, weeks: 8, weekday: f.weekday });
  const wk = countBy(trendRows, (r) => r.week);
  const trendData: Datum[] = Array.from({ length: 8 }, (_, i) => { const week = 7 - i; return { name: week === 0 ? "This wk" : `${week}w ago`, value: wk.get(week) ?? 0 }; });
  const peak = (d: Datum[]) => [...d].sort((a, b) => b.value - a.value)[0];
  const wdPeak = peak(weekdayData);
  const dpPeak = peak(dpData);
  const catPeak = peak(catData);
  const avgBasket = confirmed.length ? Math.round(confirmed.reduce((t, r) => t + r.basket, 0) / confirmed.length) : 0;
  const repeat = confirmed.length ? Math.round((confirmed.filter((r) => r.repeat).length / confirmed.length) * 100) : 0;
  const cancelRate = rows.length ? Math.round((rows.filter((r) => r.cancelled).length / rows.length) * 100) : 0;
  const recs = recommend(rows, DP_LABEL);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Step 1 · WHEN" title="MessMate demand intelligence" actions={<DemoTag>Seeded demo data — not actual XLRI demand</DemoTag>}>
        Descriptive patterns in historical orders that suggest when a delivery window could be worth testing. Not a forecast, not machine learning, and never counted as orders.
      </PageHeader>
      <Journey active="/messmate" />
      <section className="card-surface grid gap-3 p-4 md:grid-cols-2" aria-label="Filters">
        <Seg label="Weekday" value={day} options={[{ v: "all", l: "All" }, ...WEEKDAYS.map((w, i) => ({ v: String(i), l: w }))]} onChange={(v) => set({ day: v === "all" ? undefined : v })} />
        <Seg label="Daypart" value={dp} options={[{ v: "all", l: "All" }, ...DAYPARTS.map((d) => ({ v: d.id as string, l: d.label }))]} onChange={(v) => set({ dp: v === "all" ? undefined : v })} />
        <Seg label="Date range" value={weeks} options={[{ v: 2, l: "Last 2 weeks" }, { v: 4, l: "Last 4 weeks" }, { v: 8, l: "Last 8 weeks" }]} onChange={(v) => set({ weeks: v })} />
        <Seg label="Category" value={cat} options={[{ v: "all", l: "All" }, ...CATEGORIES.map((c) => ({ v: c as string, l: c }))]} onChange={(v) => set({ cat: v === "all" ? undefined : v })} />
        <Seg label="Metric" value={metric} options={[{ v: "count", l: "Order count" }, { v: "index", l: "Demand index" }]} onChange={(v) => set({ metric: v === "count" ? undefined : v })} />
        <Seg label="Compare" value={s.compare ? "on" : "off"} options={[{ v: "off", l: "Off" }, { v: "on", l: "Weekday vs weekend" }]} onChange={(v) => set({ compare: v === "on" ? true : undefined })} />
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Confirmed orders" value={confirmed.length} hint={`${weeks} weeks, filtered`} />
        <Stat label="Avg basket" value={rupee(avgBasket)} />
        <Stat label="Repeat-order share" value={`${repeat}%`} />
        <Stat label="Cancellation rate" value={`${cancelRate}%`} />
      </div>
      <section className="card-surface p-4" aria-label="Recommendations" data-testid="recommendations">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><CalendarClock className="size-5 text-primary" aria-hidden />Recommended delivery windows</h2>
        <ul className="grid gap-3 md:grid-cols-3">
          {recs.map((r) => (
            <li key={r.title} className={cn("rounded-xl p-3", r.kind === "review" || r.kind === "insufficient" ? "bg-warning-soft" : "bg-primary-soft")}>
              <div className="flex items-start gap-2 font-bold">{r.kind === "review" || r.kind === "insufficient" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : r.kind === "menu" ? <UtensilsCrossed className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />}{r.title}</div>
              <p className="mt-1 text-xs text-muted-foreground"><b>Why:</b> {r.evidence}</p>
            </li>
          ))}
        </ul>
        <div className="mt-3"><Explainer>Rules: the daypart with the most confirmed orders is suggested for a test window; the leading category is suggested for the menu; cancellation above 12% flags review; fewer than 20 orders means insufficient data. Mess schedule, campus calendar and voluntary feedback are context only — no individual attendance or student records are used.</Explainer></div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title={`Weekday demand · ${unit}`} insight={wdPeak && wdPeak.value > 0 ? `${wdPeak.name} is the busiest day` : undefined}><BarViz data={weekdayData} label={unit} /></ChartCard>
        {s.compare
          ? <ChartCard title="Weekday vs weekend · avg confirmed orders per day" note="Average per day across the date range."><BarViz data={compareData} label="Weekday" label2="Weekend" /></ChartCard>
          : <ChartCard title={`Time of day · ${unit}`} insight={dpPeak && dpPeak.value > 0 ? `${dpPeak.name} leads — the first window to test` : undefined}><BarViz data={dpData} label={unit} /></ChartCard>}
        <ChartCard title={`Popular categories · ${unit}`} insight={catPeak && catPeak.value > 0 ? `${catPeak.name} should lead the menu` : undefined}><BarViz data={catData} horizontal height={300} label={unit} /></ChartCard>
        <ChartCard title="Share of demand by occasion"><DonutViz data={occData} centerLabel="orders" height={230} /></ChartCard>
        <ChartCard title="Eight-week order trend" note="Includes the orders placed in this app."><TrendViz data={trendData} /></ChartCard>
        <ChartCard title={`Window-level demand · ${unit}`}><BarViz data={windowData} label={unit} /></ChartCard>
        <ChartCard title="Cancellation rate by daypart (%)" insight="Above 12% flags a window for review"><BarViz data={cancelData} label="Cancelled %" unit="%" /></ChartCard>
      </div>
    </div>
  );
}
