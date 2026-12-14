import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Lock } from "lucide-react";
import { useState } from "react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, PageHeader } from "@/components/campus/bits";
import { BarViz, ChartCard } from "@/components/campus/charts";
import { Journey } from "@/components/campus/Journey";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PRIVACY_MIN } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cravesignal")({
  head: () => pageHead("CraveSignal", "Voluntary, aggregate food preferences that show WHAT students would like through Campus Unlock."),
  component: Crave,
});

const Q = {
  cuisine: { l: "Cuisine", o: ["North Indian", "Indo-Chinese", "Street food", "Italian", "South Indian", "Continental"] },
  category: { l: "Food category", o: ["Snacks", "Biryani", "Pizza", "Chinese", "Desserts", "Healthy", "Beverages", "North Indian"] },
  diet: { l: "Veg / non-veg", o: ["Vegetarian", "Non-vegetarian", "Eggetarian"] },
  occasion: { l: "Occasion", o: ["Regular day", "Exam week", "Fest / event", "Birthday", "Late study"] },
  day: { l: "Preferred day", o: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
  timeWindow: { l: "Preferred time window", o: ["Lunch", "Evening snacks", "Dinner", "Late night"] },
  dietary: { l: "Dietary requirement (optional)", o: ["None", "Jain", "Gluten-free", "Vegan"] },
} as const;
type Key = keyof typeof Q;

function toChart(rec: Record<string, number>) {
  return Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([name, value]) => (value < PRIVACY_MIN ? { name: `${name} (insufficient)`, value: 0 } : { name, value }));
}

function Crave() {
  const { state, run } = useCampus();
  const [form, setForm] = useState<Partial<Record<Key, string>>>({});
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const c = state.crave;
  const submit = () => {
    const r = run((s) => ops.submitCrave(s, { cuisine: form.cuisine ?? "", category: form.category ?? "", diet: form.diet ?? "", occasion: form.occasion ?? "", day: form.day ?? "", timeWindow: form.timeWindow ?? "", dietary: form.dietary ?? "None", suggestion: text }));
    if (r.ok) { setDone(true); setErr(""); setForm({}); setText(""); } else setErr(r.error ?? "");
  };
  const topCat = toChart(c.category)[0]?.name ?? "Snacks";
  const topTime = toChart(c.timeWindow)[0]?.name ?? "Evening snacks";
  const emerging = Object.entries(c.category).filter(([, v]) => v >= PRIVACY_MIN).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k]) => k);
  const matchR = RESTAURANTS.filter((r) => r.primaryCategory === topCat || r.menu.some((m) => m.tags.some((t) => t === topCat))).map((r) => r.name);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Step 2 · WHAT" title="CraveSignal" actions={<DemoTag>Seeded aggregate + your demo submissions</DemoTag>}>Tell us what you'd want delivered. It guides menu curation and merchant outreach.</PageHeader>
      <Journey active="/cravesignal" />
      <div className="flex items-start gap-2 rounded-2xl bg-info-soft p-3 text-sm text-info"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /><span>Voluntary · aggregate only · <b>not an order</b> · never counts towards a batch · no individual responses, prices or identities shown. Groups under {PRIVACY_MIN} are suppressed.</span></div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="card-surface p-4 sm:p-5" aria-label="Preference form">
          {done ? (
            <div className="py-6 text-center" role="status">
              <CheckCircle2 className="mx-auto mb-2 size-10 text-success" aria-hidden />
              <h2 className="text-lg font-extrabold">Thanks — signal added</h2>
              <p className="mb-3 text-sm text-muted-foreground">Aggregate charts updated. The batch count did not change: preferences are not orders.</p>
              <BatchTracker compact className="mb-4 text-left" />
              <div className="flex flex-wrap justify-center gap-2"><Button variant="outline" className="min-h-11" onClick={() => setDone(false)}>Submit another</Button><Button asChild className="min-h-11"><Link to="/intelligence">See menu suggestions</Link></Button></div>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
              {(Object.keys(Q) as Key[]).map((k) => (
                <fieldset key={k}>
                  <legend className="mb-1.5 text-sm font-bold">{Q[k].l}{k !== "dietary" && <span className="text-destructive"> *</span>}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {Q[k].o.map((o) => (
                      <button type="button" key={o} aria-pressed={form[k] === o} onClick={() => setForm({ ...form, [k]: o })} className={cn("min-h-10 rounded-full border px-3 text-sm font-medium", form[k] === o ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{o}</button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <div><Label htmlFor="sugg" className="text-sm font-bold">Suggestion (optional)</Label><Textarea id="sugg" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. More Jain options at dinner" className="mt-1.5" /><p className="mt-1 text-[11px] text-muted-foreground">Only counted, never displayed.</p></div>
              {err && <p className="text-sm font-semibold text-destructive" role="alert">{err}</p>}
              <Button type="submit" className="min-h-12 w-full text-base">Submit preference</Button>
            </form>
          )}
        </section>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3"><div className="card-surface p-4"><div className="text-xs text-muted-foreground">Total signals (demo)</div><div className="text-2xl font-extrabold" data-testid="crave-total">{c.total}</div></div><div className="card-surface p-4"><div className="text-xs text-muted-foreground">Suggestions received</div><div className="text-2xl font-extrabold">{c.suggestions}</div></div></div>
          <section className="card-surface p-4">
            <h2 className="mb-2 font-bold">Menu-curation suggestions</h2>
            <ul className="space-y-2 text-sm">
              <li>• Lead the <b>{topTime}</b> window with <b>{topCat}</b> — the most selected time and category.</li>
              <li>• Prioritise outreach to merchants like {matchR.slice(0, 2).join(", ") || "local partners"} (fictional demo merchants).</li>
              {emerging.length > 0 && <li>• Emerging interest: {emerging.join(", ")} — consider a small trial slot.</li>}
            </ul>
            <div className="mt-2"><Explainer>Suggestions guide curation only. They never create orders or unlock a batch.</Explainer></div>
          </section>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ChartCard title="Most selected cuisines"><BarViz data={toChart(c.cuisine)} horizontal height={240} label="Signals" /></ChartCard>
        <ChartCard title="Most selected categories"><BarViz data={toChart(c.category)} horizontal height={260} label="Signals" /></ChartCard>
        <ChartCard title="Preferred time windows"><BarViz data={toChart(c.timeWindow)} label="Signals" /></ChartCard>
        <ChartCard title="Preferred occasions"><BarViz data={toChart(c.occasion)} horizontal height={240} label="Signals" /></ChartCard>
        <ChartCard title="Veg / non-veg distribution"><BarViz data={toChart(c.diet)} label="Signals" /></ChartCard>
        <ChartCard title="Dietary requirements" note="Groups under 5 are suppressed for privacy."><BarViz data={toChart(c.dietary)} label="Signals" /></ChartCard>
      </div>
    </div>
  );
}
