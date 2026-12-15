import { batchView, orderStage } from "./engine";
import { RESTAURANTS } from "./seed";
import type { CampusState, MenuItem, Restaurant } from "./types";

export interface Suggestion { restaurant: Restaurant; item: MenuItem; windowId: string }
export interface ToolCall { tool: string; args: Record<string, unknown>; summary: string }
export interface AssistantReply {
  text: string;
  suggestions: Suggestion[];
  calls: ToolCall[];
  link?: { to: "/orders/$orderId" | "/unlock/$windowId" | "/orders"; params?: Record<string, string>; label: string };
}

const ADDRESS_ID = "addr_campus_drop";

const CATS: { key: string; label: string; re: RegExp; tag: string }[] = [
  { key: "snack", label: "snack", re: /snack|samosa|chaat|vada|fries|sandwich|roll|pav/, tag: "snacks" },
  { key: "biryani", label: "biryani", re: /biryani|pulao|rice/, tag: "biryani" },
  { key: "pizza", label: "pizza", re: /pizza|pasta/, tag: "pizza" },
  { key: "chinese", label: "Chinese", re: /noodle|chinese|manchurian|momo|hakka/, tag: "chinese" },
  { key: "dessert", label: "dessert", re: /dessert|sweet|brownie|cake|ice ?cream|gulab|waffle/, tag: "desserts" },
  { key: "healthy", label: "healthy", re: /healthy|salad|bowl|light|protein|low[- ]cal/, tag: "healthy" },
  { key: "drink", label: "beverage", re: /chai|coffee|tea\b|drink|beverage|shake|juice|cold/, tag: "beverages" },
];

const WINDOWS: { id: string; re: RegExp }[] = [
  { id: "latenight", re: /late[- ]?night|midnight/ },
  { id: "breakfast", re: /breakfast|morning/ },
  { id: "dinner", re: /dinner|night/ },
  { id: "lunch", re: /lunch|afternoon/ },
  { id: "evening", re: /evening|snacks|tea ?time/ },
];

const itemText = (i: MenuItem) => `${i.name} ${i.description} ${i.category} ${i.tags.join(" ")}`.toLowerCase();

/** Understands a student's request and answers using the same functions the Swiggy Food MCP tools map to. */
export function assist(state: CampusState, raw: string): AssistantReply {
  const q = raw.toLowerCase().trim();
  const calls: ToolCall[] = [];
  const empty: AssistantReply = { text: "", suggestions: [], calls };

  const win = WINDOWS.find((w) => w.re.test(q))?.id ?? state.selectedWindowId;
  const v = batchView(state, win);

  // Where is my order?
  if (/where|status|track|my order|eta|how long/.test(q) && /order|food|delivery|rider|track|status/.test(q)) {
    const mine = [...state.orders].filter((o) => !o.simulated && o.status === "confirmed").sort((a, b) => b.createdAt - a.createdAt)[0];
    calls.push({ tool: "get_food_orders", args: { addressId: ADDRESS_ID }, summary: "Listed your recent orders" });
    if (!mine) return { ...empty, text: "You haven't placed an order yet. Tell me what you're craving and I'll find options for the next window." };
    calls.push({ tool: "track_food_order", args: { orderId: mine.id }, summary: `Fetched live status for ${mine.id}` });
    const st = orderStage(state, mine);
    const label = mine.collected ? "collected" : st >= 8 ? "ready for collection at CampusDrop" : st === 7 ? "arrived at CampusDrop" : st === 6 ? "on its way with the delivery partner" : st === 5 ? "being prepared" : st >= 3 ? "unlocked and waiting for dispatch" : "waiting for the batch to fill";
    return { ...empty, text: `Your order ${mine.id} is ${label}. Open it to see the live map and your OTP.`, link: { to: "/orders/$orderId", params: { orderId: mine.id }, label: "Open order" } };
  }

  // How full is the batch?
  if (/batch|how many|full|unlock|filled|threshold|cutoff|cut-off/.test(q) && v) {
    calls.push({ tool: "search_restaurants", args: { addressId: ADDRESS_ID, window: v.window.name }, summary: `Checked kitchens open for ${v.window.name}` });
    return { ...empty, text: `${v.window.name} is at ${v.count} of ${v.target} orders${v.thresholdMet ? " — it has unlocked." : `, ${v.remaining} more to unlock. Orders close at ${v.window.cutoffLabel}.`} ${v.explanation}`, link: { to: "/unlock/$windowId", params: { windowId: v.window.id }, label: `Open ${v.window.name}` } };
  }

  if (!v) return { ...empty, text: "I couldn't find that delivery window." };

  // Food search
  const budget = Number(/(?:under|below|less than|within|upto|up to|<)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})/.exec(q)?.[1] ?? /(?:₹|rs\.?)\s*(\d{2,4})/.exec(q)?.[1] ?? 0) || null;
  const nonVeg = /non[- ]?veg|chicken|egg|mutton|fish/.test(q);
  const veg = !nonVeg && /\bveg\b|vegetarian|jain|paneer/.test(q);
  const cats = CATS.filter((c) => c.re.test(q) && !(c.key === "snack" && WINDOWS.some((w) => w.id === "evening" && /evening snacks/.test(q)) && false));
  const cheapest = /cheap|budget|lowest|affordable|least/.test(q);
  const isFood = budget !== null || veg || nonVeg || cats.length > 0 || cheapest || /order|hungry|craving|eat|food|suggest|recommend|something|want|hungry|menu/.test(q);
  if (!isFood) {
    return { ...empty, text: "I can help you order for a campus delivery window, check how full a batch is, or track your order. Try “veg snacks under ₹100 for evening” or “where is my order?”" };
  }

  calls.push({ tool: "get_addresses", args: {}, summary: "Used your CampusDrop address" });
  calls.push({ tool: "search_restaurants", args: { addressId: ADDRESS_ID, query: cats[0]?.label ?? raw.slice(0, 40) }, summary: `Searched kitchens open for ${v.window.name}` });
  const rests = v.window.restaurantIds.flatMap((id) => RESTAURANTS.find((r) => r.id === id) ?? []);
  let pool = rests.flatMap((r) => r.menu.map((item) => ({ restaurant: r, item })));
  for (const r of rests) calls.push({ tool: "get_restaurant_menu", args: { restaurantId: r.id }, summary: `Read ${r.name} menu` });
  const matches = (p: { item: MenuItem }) => (!veg || p.item.veg) && (!nonVeg || !p.item.veg) && (budget === null || p.item.price <= budget);
  let filtered = pool.filter(matches);
  const catMatch = (p: { item: MenuItem }) => cats.length === 0 || cats.some((c) => c.re.test(itemText(p.item)) || p.item.tags.some((t) => t.toLowerCase() === c.tag));
  const withCat = filtered.filter(catMatch);
  let relaxed = false;
  if (withCat.length > 0) filtered = withCat;
  else if (cats.length > 0) relaxed = true;
  if (filtered.length === 0) {
    pool = pool.sort((a, b) => a.item.price - b.item.price);
    return { ...empty, calls, text: `Nothing in ${v.window.name} fits that${budget ? ` under ₹${budget}` : ""}. The cheapest options right now are below.`, suggestions: pool.slice(0, 3).map((p) => ({ ...p, windowId: v.window.id })) };
  }
  filtered.sort((a, b) => (cheapest || budget !== null ? a.item.price - b.item.price : b.restaurant.rating - a.restaurant.rating || a.item.price - b.item.price));
  const top = filtered.slice(0, 3);
  const bits = [veg ? "vegetarian" : nonVeg ? "non-vegetarian" : "", cats[0]?.label ?? ""].filter(Boolean).join(" ");
  const text = `${relaxed ? "I didn't find an exact match, so here are the closest picks" : `Here ${top.length === 1 ? "is" : "are"} ${top.length} ${bits ? bits + " " : ""}pick${top.length === 1 ? "" : "s"}`} for ${v.window.name}${budget ? ` under ₹${budget}` : ""}. The batch is at ${v.count}/${v.target} — ${v.canOrder ? "tap Order and I'll place it." : "this window isn't taking orders right now."}`;
  return { ...empty, calls, text, suggestions: top.map((p) => ({ ...p, windowId: v.window.id })) };
}
