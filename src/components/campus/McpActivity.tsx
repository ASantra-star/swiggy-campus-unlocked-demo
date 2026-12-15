import { Plug } from "lucide-react";
import { orderStage } from "@/lib/campus/engine";
import * as ops from "@/lib/campus/ops";
import { useCampus } from "@/lib/campus/store";
import type { Order } from "@/lib/campus/types";

type Call = { tool: string; note: string; done: boolean; args: unknown; data: unknown };

/** Renders Swiggy Food MCP calls with their request and `{ success, data }` response. */
function CallList({ title, calls, footnote }: { title: string; calls: Call[]; footnote?: string }) {
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="Swiggy Food MCP">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <Plug className="size-5 text-primary" aria-hidden />
        <h2 className="font-extrabold">{title}</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">mcp.swiggy.com/food</span>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">Tools from Swiggy's Food MCP server that this step maps to. Tap a call to see its request and response. {footnote}</p>
      <ul className="space-y-1.5 text-xs">
        {calls.map((c) => (
          <li key={c.tool} className="rounded-lg bg-muted">
            <details>
              <summary className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-start gap-2 px-3 py-2">
                <span className={c.done ? "text-success" : "text-muted-foreground"} aria-hidden>{c.done ? "●" : "○"}</span>
                <span><code className="font-bold">{c.tool}</code><span className="block text-muted-foreground">{c.note}</span></span>
              </summary>
              <pre className="mx-3 mb-3 overflow-x-auto rounded-md bg-card p-2 text-[11px] leading-snug">{JSON.stringify({ request: { name: c.tool, arguments: c.args }, response: { success: c.done, data: c.data } }, null, 2)}</pre>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}

const ADDRESS = { id: "addr_campus_drop", label: "CampusDrop · XLRI Delhi-NCR" };

export function McpActivity({ order }: { order: Order }) {
  const { state } = useCampus();
  const st = orderStage(state, order);
  const qty = order.items.reduce((t, i) => t + i.qty, 0);
  const calls: Call[] = [
    { tool: "get_addresses", note: "Resolved the CampusDrop collection address", done: true, args: {}, data: { addresses: [ADDRESS] } },
    { tool: "search_restaurants", note: "Open campus merchants for this window", done: true, args: { addressId: ADDRESS.id, query: order.items[0]?.name }, data: { restaurants: [{ id: order.restaurantId }] } },
    { tool: "get_restaurant_menu", note: "Read the curated menu", done: true, args: { restaurantId: order.restaurantId }, data: { items: order.items.map((i) => ({ id: i.itemId, name: i.name, price: i.price })) } },
    { tool: "update_food_cart", note: `${qty} item(s), one restaurant`, done: true, args: { restaurantId: order.restaurantId, items: order.items.map((i) => ({ itemId: i.itemId, quantity: i.qty })) }, data: { cartItems: qty } },
    { tool: "get_food_cart", note: `To pay ₹${order.total.toLocaleString("en-IN")} · under the ₹1,000 cap`, done: true, args: { addressId: ADDRESS.id }, data: { toPay: order.total } },
    { tool: "place_food_order", note: `${order.id} placed and counted in the batch`, done: order.status === "confirmed", args: { addressId: ADDRESS.id, paymentMethod: "COD" }, data: { orderId: order.id, status: order.status } },
    { tool: "track_food_order", note: "Batch → dispatch → CampusDrop", done: st >= 2, args: { orderId: order.id }, data: { stage: st } },
  ];
  return <CallList title="Swiggy Food MCP" calls={calls} footnote="Responses come from the local Swiggy MCP adapter." />;
}

/** MCP calls behind the current cart (before an order exists). */
export function McpCartActivity() {
  const { state } = useCampus();
  const t = ops.cartTotals(state);
  const first = t.lines[0];
  if (!first) return null;
  const rid = first.restaurant.id;
  const calls: Call[] = [
    { tool: "get_addresses", note: "CampusDrop collection address", done: true, args: {}, data: { addresses: [ADDRESS] } },
    { tool: "search_restaurants", note: "Campus merchants open for this window", done: true, args: { addressId: ADDRESS.id }, data: { restaurants: [{ id: rid, name: first.restaurant.name }] } },
    { tool: "get_restaurant_menu", note: `${first.restaurant.name} menu`, done: true, args: { restaurantId: rid }, data: { items: t.lines.map((l) => ({ id: l.item.id, name: l.item.name, price: l.item.price })) } },
    { tool: "update_food_cart", note: `${t.lines.reduce((n, l) => n + l.qty, 0)} item(s) in cart`, done: true, args: { restaurantId: rid, items: t.lines.map((l) => ({ itemId: l.item.id, quantity: l.qty })) }, data: { cartItems: t.lines.length } },
    { tool: "get_food_cart", note: `To pay ₹${t.total.toLocaleString("en-IN")}`, done: true, args: { addressId: ADDRESS.id }, data: { toPay: t.total } },
    { tool: "place_food_order", note: "Runs when you tap Place order", done: false, args: { addressId: ADDRESS.id, paymentMethod: "COD" }, data: null },
  ];
  return <CallList title="Swiggy Food MCP" calls={calls} footnote="Place order triggers the final call." />;
}
