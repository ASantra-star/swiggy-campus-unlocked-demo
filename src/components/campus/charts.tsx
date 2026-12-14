import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type Datum = { name: string; value: number; value2?: number; highlight?: boolean };

export function BarViz({ data, height = 220, horizontal = false, label = "Orders", label2 }: { data: Datum[]; height?: number; horizontal?: boolean; label?: string; label2?: string }) {
  if (data.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No data for these filters.</p>;
  return (
    <div style={{ height }} className="w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 8, left: horizontal ? 8 : -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={!horizontal} vertical={horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" allowDecimals={false} />
              <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
            </>
          ) : (
            <>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" interval={0} />
              <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" allowDecimals={false} />
            </>
          )}
          <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }} cursor={{ fill: "var(--muted)" }} />
          {label2 && <Legend wrapperStyle={{ fontSize: 11 }} />}
          <Bar dataKey="value" name={label} radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} fill="var(--chart-1)">
            {data.map((d) => <Cell key={d.name} fill={d.highlight ? "var(--chart-1)" : label2 ? "var(--chart-1)" : "color-mix(in oklab, var(--chart-1) 55%, white)"} />)}
          </Bar>
          {label2 && <Bar dataKey="value2" name={label2} radius={[6, 6, 0, 0]} fill="var(--chart-3)" />}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartCard({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="card-surface min-w-0 p-4">
      <h3 className="mb-2 text-sm font-bold">{title}</h3>
      {children}
      {note && <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>}
    </section>
  );
}
