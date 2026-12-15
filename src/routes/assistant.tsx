import { createFileRoute, Link } from "@tanstack/react-router";
import { Plug, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FoodImg, PageHeader, VegMark, rupee } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { assist, type AssistantReply, type Suggestion, type ToolCall } from "@/lib/campus/assistant";
import { batchView, FEE_DELIVERY, FEE_PLATFORM } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/assistant")({
  head: () => pageHead("Ask Swiggy", "Order for a campus delivery window by chatting with Swiggy."),
  component: AssistantPage,
});

type Msg = { id: number; from: "me" | "bot"; reply?: AssistantReply; text: string; extra?: ToolCall[]; orderId?: string };

const PROMPTS = ["Veg snacks under ₹100 for evening", "Something spicy for dinner", "Cheapest lunch", "How full is the evening batch?", "Where's my order?"];

function McpTrace({ calls }: { calls: ToolCall[] }) {
  if (calls.length === 0) return null;
  return (
    <details className="mt-2 rounded-lg bg-muted text-xs">
      <summary className="flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-semibold text-muted-foreground"><Plug className="size-3.5" aria-hidden />Swiggy Food MCP · {calls.length} call{calls.length === 1 ? "" : "s"}</summary>
      <ul className="space-y-1 px-3 pb-2">
        {calls.map((c, i) => (
          <li key={`${c.tool}-${i}`}><code className="font-bold">{c.tool}</code><span className="text-muted-foreground"> · {c.summary}</span></li>
        ))}
      </ul>
    </details>
  );
}

function AssistantPage() {
  const { state, run } = useCampus();
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: "bot", text: "Hi! I can find food for your next campus delivery window, place the order, and track it. What are you craving?" }]);
  const [input, setInput] = useState("");
  const idRef = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    const reply = assist(state, t);
    setMsgs((m) => [...m, { id: idRef.current++, from: "me", text: t }, { id: idRef.current++, from: "bot", text: reply.text, reply }]);
    setInput("");
  };

  const order = (s: Suggestion) => {
    const r = run((st) => ops.quickOrder(st, s.windowId, s.item.id, 1, Date.now()));
    if (!r.ok || !r.value) return;
    const o = r.value;
    const pos = ops.batchPosition(r.state, o);
    const v = batchView(r.state, s.windowId);
    const calls: ToolCall[] = [
      { tool: "update_food_cart", args: { restaurantId: s.restaurant.id, items: [{ itemId: s.item.id, quantity: 1 }] }, summary: `Added ${s.item.name}` },
      { tool: "get_food_cart", args: { addressId: "addr_campus_drop" }, summary: `To pay ${rupee(s.item.price + FEE_DELIVERY + FEE_PLATFORM)}` },
      { tool: "place_food_order", args: { addressId: "addr_campus_drop", paymentMethod: "COD" }, summary: `Placed ${o.id}` },
    ];
    setMsgs((m) => [...m, { id: idRef.current++, from: "bot", text: `Done — ${s.item.name} from ${s.restaurant.name} is ordered (${o.id}). You're order ${pos ?? "—"} of ${v?.target ?? "—"} in the ${v?.window.name} batch. Pay on collection.`, extra: calls, orderId: o.id }]);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <PageHeader eyebrow="Powered by Swiggy MCP" title="Ask Swiggy">Tell me what you want and which window. I search the kitchens, read menus and place the order through Swiggy's Food MCP tools.</PageHeader>
      <section className="card-surface flex min-h-[28rem] flex-col p-4 sm:p-5" aria-label="Chat with Swiggy">
        <div className="flex-1 space-y-4" aria-live="polite">
          {msgs.map((m) => (
            <div key={m.id} className={m.from === "me" ? "flex justify-end" : "flex gap-2"}>
              {m.from === "bot" && <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Sparkles className="size-4" aria-hidden /></span>}
              <div className={m.from === "me" ? "max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground" : "min-w-0 max-w-[92%]"}>
                {m.from === "me" ? m.text : (
                  <>
                    <div className="rounded-2xl rounded-tl-md bg-muted px-4 py-2.5 text-sm">{m.text}</div>
                    {m.reply?.suggestions.length ? (
                      <ul className="mt-2 space-y-2">
                        {m.reply.suggestions.map((s) => (
                          <li key={s.item.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-2.5">
                            <FoodImg src={s.restaurant.image} alt="" className="size-[3.25rem] rounded-lg object-cover" />
                            <div className="min-w-0 text-sm">
                              <b className="flex items-center gap-1.5"><VegMark veg={s.item.veg} /><span className="truncate">{s.item.name}</span></b>
                              <span className="block truncate text-xs text-muted-foreground">{s.restaurant.name} · {rupee(s.item.price)}</span>
                            </div>
                            <Button size="sm" className="min-h-10" onClick={() => order(s)}>Order</Button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {m.reply?.link && <Button asChild variant="outline" className="mt-2 min-h-10"><Link to={m.reply.link.to} params={m.reply.link.params as never}>{m.reply.link.label}</Link></Button>}
                    {m.orderId && <Button asChild variant="outline" className="mt-2 min-h-10"><Link to="/orders/$orderId" params={{ orderId: m.orderId }}>Track order</Link></Button>}
                    <McpTrace calls={m.extra ?? m.reply?.calls ?? []} />
                  </>
                )}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {PROMPTS.map((p) => <button key={p} type="button" onClick={() => send(p)} className="min-h-9 rounded-full border bg-card px-3 text-xs font-semibold hover:border-primary">{p}</button>)}
        </div>
        <div className="mt-3 flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") send(input); }} placeholder="e.g. non-veg dinner under ₹200" aria-label="Message Swiggy" className="min-h-11 flex-1 rounded-xl border bg-background px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <Button onClick={() => send(input)} className="min-h-11" aria-label="Send"><Send /></Button>
        </div>
      </section>
      <p className="text-center text-[11px] text-muted-foreground">Tool calls are mapped to Swiggy's Food MCP and run on the local adapter in this build.</p>
    </div>
  );
}
