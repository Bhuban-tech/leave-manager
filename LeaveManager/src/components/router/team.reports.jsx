import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPES, LEAVE_TYPE_COLORS, daysBetween } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/team/reports")({
  head: () => ({ meta: [{ title: "Team reports — LeaveManager" }] }),
  component: () => <RoleGate roles={["MANAGER"]}><Reports /></RoleGate>,
});

function Reports() {
  const { leaves, users, currentUser } = useStore();
  const teamUsers = useMemo(() => users.filter(u => u.managerId === currentUser?.id), [users, currentUser]);
  const data = useMemo(() => teamUsers.map(u => {
    const row = { name: u.name.split(" ")[0] };
    for (const t of LEAVE_TYPES) {
      row[t] = leaves.filter(l => l.userId === u.id && l.status === "APPROVED" && l.type === t)
        .reduce((acc, l) => acc + daysBetween(l.startDate, l.endDate), 0);
    }
    return row;
  }), [teamUsers, leaves]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold">Team reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">Approved leave days per member, by type.</p>
        <div className="glow-card mt-5 rounded-2xl p-5">
          <div className="h-80 w-full">
            <ResponsiveContainer>
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 0.06)" />
                <XAxis dataKey="name" stroke="oklch(0.7 0.03 260)" fontSize={12} />
                <YAxis stroke="oklch(0.7 0.03 260)" fontSize={12} />
                <Tooltip contentStyle={{ background: "oklch(0.21 0.035 265)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8 }} />
                <Legend />
                {LEAVE_TYPES.map(t => <Bar key={t} dataKey={t} stackId="a" fill={LEAVE_TYPE_COLORS[t]} radius={[4,4,0,0]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}