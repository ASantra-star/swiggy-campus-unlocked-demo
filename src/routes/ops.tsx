import { createFileRoute, Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, PageHeader } from "@/components/campus/bits";
import { ThresholdPanel } from "@/components/campus/panels";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { batchView, MCP_SAFE } from "@/lib/campus/demo-helpers";
import { pageHead } from "@/lib/campus/head";
import { MCP_TOOL_CATALOG } from "@/lib/campus/mcp-adapter";
import * as ops from "@/lib/campus/ops";
import { DEFAULT_ASSUMPTIONS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import type { OpsChecks } from "@/lib/campus/types";

export const Route = createFileRoute("/ops")({
  head: () => pageHead("Operations console", "Campus operations for Campus Unlock windows, batches and collection."),
  component: Ops,
});


const CHECKS: { k: keyof OpsChecks; l: string }[] = [
  { k: "campusDropStaffed", l: "CampusDrop staffed" },
  { k: "insulatedCratesReady", l: "Insulated crates ready" },
  { k: "merchantsConfirmedPrep", l: "Merchants confirmed prep" },
  { k: "collectionPermission", l: "Campus collection permission" },
];

function Ops() {
  const { state, run } = useCampus();
  const id = state.selectedWindowId;
  const v = batchView(state, id);
  const now = () => Date.now();
  if (!v) return null;
  const w = v.window;
  const isDefault = JSON.stringify(state.assumptions) === JSON.stringify(DEFAULT_ASSUMPTIONS);
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Campus operations" title="Operations console" actions={
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="destructive" className="min-h-11"><RotateCcw />Reset data</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader><AlertDialogTitle>Reset all data?</AlertDialogTitle><AlertDialogDescription>Orders, preferences, windows and assumptions return to the original state.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter><AlertDialogCancel>Keep</AlertDialogCancel><AlertDialogAction onClick={() => run(() => ops.resetDemo(), "Data reset.")}>Reset</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      }>
        Every control here changes the same shared state the student screens use.
      </PageHeader>
      <section className="card-surface grid gap-2 p-4 sm:grid-cols-2" aria-label="Settings">
        <Row label="Live batch activity (classmates order, run progresses on its own)" checked={state.autoplay} onChange={(b) => run((s) => ops.setFlags(s, { autoplay: b }))} />
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">Window:</span>
        {state.windows.map((x) => <Button key={x.id} size="sm" variant={x.id === id ? "default" : "outline"} className="min-h-10" onClick={() => run((s) => ({ state: { ...s, selectedWindowId: x.id }, ok: true }))}>{x.name}</Button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <BatchTracker windowId={id} />
          <section className="card-surface p-4" aria-label="Batch controls">
            <div className="mb-2 flex flex-wrap items-center gap-2"><h2 className="font-bold">Batch controls</h2><DemoTag>Simulated orders</DemoTag></div>
            {!isDefault && <p className="mb-2 text-xs text-accent-foreground">Assumptions changed: threshold is {v.target ?? "n/a"}, not 20. <button className="font-bold underline" onClick={() => run(ops.resetAssumptions)}>Restore 20</button></p>}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simSetCount(s, id, 12, now()), "Started with 12 confirmed orders.")}>Start with 12</Button>
              <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simAdd(s, id, 1, now()))}>+1 order</Button>
              <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simAdd(s, id, 5, now()))}>+5 orders</Button>
              <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simCancelOne(s, id))}>Cancel one</Button>
              <Button variant="outline" className="col-span-2 min-h-11 sm:col-span-2" onClick={() => run((s) => ops.resetBatch(s, id), "Batch reset to 0.")}>Reset batch</Button>
              {[12, 13, 18, 19, 20].map((n) => <Button key={n} variant="outline" className="min-h-11 tabular-nums" onClick={() => run((s) => ops.simSetCount(s, id, n, now()))}>Set {n}/20</Button>)}
            </div>
          </section>
          <section className="card-surface p-4" aria-label="Run controls">
            <h2 className="mb-2 font-bold">Scenarios & window status</h2>
            <div className="grid gap-3">
              <Row label="Window open for orders" checked={w.opened} onChange={(b) => run((s) => ops.updateWindow(s, id, { opened: b }))} />
              <Row label="Deadline missed (cutoff passed)" checked={w.cutoffPassed} onChange={(b) => run((s) => ops.updateWindow(s, id, { cutoffPassed: b }))} />
              <Row label="Operational hold" checked={w.operationalHold} onChange={(b) => run((s) => ops.updateWindow(s, id, { operationalHold: b }))} />
              {CHECKS.map((c) => <Row key={c.k} label={c.l} checked={w.opsChecks[c.k]} onChange={(b) => run((s) => ops.updateWindow(s, id, { opsChecks: { ...w.opsChecks, [c.k]: b } }))} />)}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="min-h-11" onClick={() => run((s) => ops.simSetCount(s, id, v.threshold.capacity, now()), "Batch filled to capacity.")}>Fill to capacity</Button>
                <Button className="min-h-11" onClick={() => run((s) => ops.simulateCollection(s, id, now()), "One order collected at CampusDrop.")}>Collect next order</Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {(["timeLabel", "cutoffLabel", "dayLabel"] as const).map((k) => (
                  <div key={k} className="grid gap-1"><Label htmlFor={`w-${k}`} className="text-xs">{k === "timeLabel" ? "Window time" : k === "cutoffLabel" ? "Cutoff" : "Day"}</Label>
                    <Input id={`w-${k}`} value={w[k]} className="min-h-10" onChange={(e) => run((s) => ops.updateWindow(s, id, { [k]: e.target.value, ...(k === "timeLabel" ? { collectionLabel: e.target.value } : {}) }))} /></div>
                ))}
              </div>
            </div>
          </section>
        </div>
        <div className="space-y-4">
          <ThresholdPanel />
          <section className="card-surface p-4">
            <h2 className="mb-1 font-bold">MCP adapter interface</h2>
            <p className="mb-2 text-xs text-muted-foreground">{MCP_SAFE}</p>
            <ul className="grid gap-1 text-xs">{MCP_TOOL_CATALOG.map((t) => <li key={t.name} className="rounded-lg bg-muted px-2 py-1.5"><code className="font-bold">{t.name}</code> — {t.description}{t.readOnly ? "" : " (writes)"}</li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Row({ label, checked, onChange }: { label: string; checked: boolean; onChange: (b: boolean) => void }) {
  const id = `sw-${label.replace(/\W+/g, "-")}`;
  return (
    <div className="grid min-h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-muted px-3 py-2">
      <Label htmlFor={id} className="text-sm">{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
