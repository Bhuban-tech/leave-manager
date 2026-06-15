import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { toast } from "sonner";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Download } from "lucide-react";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPES, LEAVE_TYPE_COLORS, daysBetween } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/hr/reports")({
  head: () => ({ meta: [{ title: "HR reports — LeaveManager" }] }),
  component: () => <RoleGate roles={["HR","ADMIN"]}><Reports /></RoleGate>,
});

function Reports() {
  const { leaves, users } = useStore();
  const byType = useMemo(() => LEAVE_TYPES.map(t => ({
    name: t,
    value: leaves.filter(l => l.type === t && l.status === "APPROVED").reduce((a, l) => a + daysBetween(l.startDate, l.endDate), 0),
  })), [leaves]);
  const byDept = useMemo(() => {
    const map = new Map();
    for (const l of leaves) {
      if (l.status !== "APPROVED") continue;
      const u = users.find(x => x.id === l.userId); if (!u) continue;
      map.set(u.department, (map.get(u.department) ?? 0) + daysBetween(l.startDate, l.endDate));
    }
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [leaves, users]);

  const exportCSV = () => {
    const rows = [["id","user","department","type","start","end","days","status"]];
    for (const l of leaves) {
      const u = users.find(x => x.id === l.userId);
      rows.push([l.id, u?.name ?? "", u?.department ?? "", l.type, l.startDate, l.endDate, String(daysBetween(l.startDate, l.endDate)), l.status]);
    }
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "leave-report.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">HR reports</h1>
            <p className="mt-1 text-sm text-muted-foreground">Approved leave days, sliced two ways.</p>
          </div>
          <button onClick={exportCSV} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/30">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {[
            { title: "By type", data: byType, colorFn: (i) => LEAVE_TYPE_COLORS[LEAVE_TYPES[i % LEAVE_TYPES.length]] },
            { title: "By department", data: byDept, colorFn: (i) => ["oklch(0.62 0.21 277)","oklch(0.72 0.17 162)","oklch(0.78 0.17 75)","oklch(0.65 0.23 18)","oklch(0.7 0.15 220)"][i % 5] },
          ].map(card => (
            <div key={card.title} className="glow-card rounded-2xl p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground font-mono">{card.title}</h2>
              <div className="h-72 w-full">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={card.data} dataKey="value" nameKey="name" outerRadius={90} innerRadius={48} stroke="oklch(0.16 0.03 265)">
                      {card.data.map((_, i) => <Cell key={i} fill={card.colorFn(i)} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "oklch(0.21 0.035 265)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}