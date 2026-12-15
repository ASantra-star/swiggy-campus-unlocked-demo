import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type Datum = { name: string; value: number; value2?: number; highlight?: boolean };

const PALETTE = ["var(--chart-1)", "var(--chart-3)", "var(--chart-2)", "var(--chart-4)", "var(--chart-5)", "oklch(0.7 0.05 60)"];
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" } as const;

type TipProps = { active?: boolean; payload?: { name?: string; value?: number; color?: string; payload?: Datum }[]; label?: string; unit?: string | undefined };
function Tip({ active, payload, label, unit }: TipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-card px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-bold">{label ?? payload[0]?.payload?.name}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <b className="ml-auto tabular-nums">{p.value}{unit ?? ""}</b>
        </div>
      ))}
    </div>
  );
}

export function BarViz({ data, height = 220, horizontal = false, label = "Orders", label2, unit }: { data: Datum[]; height?: number; horizontal?: boolean; label?: string; label2?: string; unit?: string | undefined }) {
  const uid = useId().replace(/:/g, "");
  if (data.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No data for these filters.</p>;
  const max = Math.max(...data.map((d) => d.value));
  const gid = `g${uid}`;
  const gid2 = `h${uid}`;
  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 18, right: horizontal ? 36 : 8, left: horizontal ? 4 : -22, bottom: 0 }} barCategoryGap={horizontal ? "22%" : "26%"}>
          <defs>
            <linearGradient id={gid} x1="0" y1={horizontal ? "0" : "1"} x2={horizontal ? "1" : "0"} y2="0">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.55} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={1} />
            </linearGradient>
            <linearGradient id={gid2} x1="0" y1={horizontal ? "0" : "1"} x2={horizontal ? "1" : "0"} y2="0">
              <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.5} />
              <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={1} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 6" stroke="var(--border)" horizontal={!horizontal} vertical={horizontal} />
          <XAxis {...(horizontal ? { type: "number" as const, hide: true, domain: [0, "dataMax"] as [number, "dataMax"] } : { type: "category" as const, dataKey: "name" })} tick={AXIS} interval={0} axisLine={{ stroke: "var(--border)" }} tickLine={false} />
          <YAxis {...(horizontal ? { type: "category" as const, dataKey: "name", width: 96, tick: { ...AXIS, fill: "var(--foreground)" } } : { type: "number" as const, tick: AXIS })} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
          {label2 && <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />}
          <Bar dataKey="value" name={label} radius={horizontal ? [0, 8, 8, 0] : [8, 8, 0, 0]} maxBarSize={horizontal ? 22 : 44} animationDuration={700}>
            {data.map((d) => (
              <Cell key={d.name} fill={label2 || d.value === max ? `url(#${gid})` : "color-mix(in oklab, var(--chart-1) 38%, var(--card))"} fillOpacity={d.highlight === false ? 0.35 : 1} />
            ))}
            {!label2 && <LabelList dataKey="value" position={horizontal ? "right" : "top"} style={{ fontSize: 11, fontWeight: 700, fill: "var(--foreground)" }} formatter={(v: number) => `${v}${unit ?? ""}`} />}
          </Bar>
          {label2 && <Bar dataKey="value2" name={label2} fill={`url(#${gid2})`} radius={[8, 8, 0, 0]} maxBarSize={44} animationDuration={700} />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Donut with the total in the middle and a legend underneath. */
export function DonutViz({ data, height = 220, centerLabel = "total" }: { data: Datum[]; height?: number; centerLabel?: string }) {
  const rows = data.filter((d) => d.value > 0);
  const total = rows.reduce((t, d) => t + d.value, 0);
  if (!total) return <p className="py-10 text-center text-sm text-muted-foreground">No data for these filters.</p>;
  return (
    <div className="w-full min-w-0">
      <div style={{ height }} className="relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={3} cornerRadius={6} stroke="none" animationDuration={700}>
              {rows.map((d, i) => <Cell key={d.name} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip content={<Tip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div><div className="text-2xl font-black tabular-nums">{total}</div><div className="text-[11px] text-muted-foreground">{centerLabel}</div></div>
        </div>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {rows.map((d, i) => (
          <li key={d.name} className="flex items-center gap-1.5">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="truncate">{d.name}</span>
            <b className="ml-auto tabular-nums">{Math.round((d.value / total) * 100)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Smooth gradient area chart for trends over time. */
export function TrendViz({ data, height = 220, label = "Orders" }: { data: Datum[]; height?: number; label?: string }) {
  const uid = useId().replace(/:/g, "");
  if (data.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No data for these filters.</p>;
  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id={`a${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 6" stroke="var(--border)" vertical={false} />
          <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} allowDecimals={false} axisLine={false} tickLine={false} />
          <Tooltip content={<Tip />} />
          <Area type="monotone" dataKey="value" name={label} stroke="var(--chart-1)" strokeWidth={3} fill={`url(#a${uid})`} dot={{ r: 3.5, strokeWidth: 2, fill: "var(--card)", stroke: "var(--chart-1)" }} activeDot={{ r: 5 }} animationDuration={800} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartCard({ title, children, note, insight }: { title: string; children: React.ReactNode; note?: string | undefined; insight?: string | undefined }) {
  return (
    <section className="card-surface min-w-0 p-4 sm:p-5">
      <h3 className="text-sm font-extrabold">{title}</h3>
      {insight && <p className="mb-2 mt-0.5 text-xs font-semibold text-primary">{insight}</p>}
      {!insight && <div className="mb-2" />}
      {children}
      {note && <p className="mt-2 text-[11px] text-muted-foreground">{note}</p>}
    </section>
  );
}
