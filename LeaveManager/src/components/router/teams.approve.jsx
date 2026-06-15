import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { StatusBadge } from "@/components/leave/StatusBadge";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPE_COLORS, daysBetween, fmtDate } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/team/approvals")({
  head: () => ({ meta: [{ title: "Team approvals — LeaveManager" }] }),
  component: () => <RoleGate roles={["MANAGER"]}><TeamApprovals /></RoleGate>,
});

function TeamApprovals() {
  const { leaves, users, currentUser, decideLeave } = useStore();
  const [filter, setFilter] = useState("PENDING");

  const teamIds = useMemo(() => users.filter(u => u.managerId === currentUser?.id).map(u => u.id), [users, currentUser]);
  const rows = useMemo(() => leaves
    .filter(l => teamIds.includes(l.userId))
    .filter(l => filter === "ALL" ? true : l.status === "PENDING")
    .sort((a, b) => a.appliedAt.localeCompare(b.appliedAt)), [leaves, teamIds, filter]);

  const usersById = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);

  const act = (id, status) => {
    decideLeave(id, status);
    toast[status === "APPROVED" ? "success" : "error"](`Leave ${status.toLowerCase()}`);
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold">Team approvals</h1>
            <p className="mt-1 text-sm text-muted-foreground">{rows.length} request{rows.length === 1 ? "" : "s"} waiting on you.</p>
          </div>
          <div className="flex gap-1">
            {["PENDING", "ALL"].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === f ? "bg-primary text-primary-foreground" : "border border-white/10 bg-white/[0.02] text-muted-foreground hover:bg-white/[0.06]"}`}>{f}</button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {rows.length === 0 && <div className="glow-card rounded-2xl p-10 text-center text-muted-foreground">All clear. Nothing to review. 🎉</div>}
          {rows.map((l, i) => {
            const u = usersById[l.userId];
            return (
              <motion.div key={l.id}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                whileHover={{ y: -2 }}
                className="group glow-card relative flex items-center gap-4 overflow-hidden rounded-2xl p-4">
                <span className="h-12 w-1 rounded-full" style={{ background: LEAVE_TYPE_COLORS[l.type] }} />
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500 text-sm font-bold text-white">
                  {u?.name.split(" ").map(p => p[0]).slice(0,2).join("") ?? "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{u?.name ?? "Unknown"}</span>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">{u?.department}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{l.type}</span> ·{" "}
                    <span className="font-mono">{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</span> ·{" "}
                    <span className="font-mono">{daysBetween(l.startDate, l.endDate)}d</span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">"{l.reason}"</p>
                </div>
                {l.status === "PENDING" && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    whileHover={{ opacity: 1, x: 0 }}
                    animate={{ opacity: 0, x: 20 }}
                    className="absolute right-4 flex items-center gap-2 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0"
                    style={{ transitionDuration: "240ms" }}
                  >
                    <button onClick={() => act(l.id, "REJECTED")} className="grid h-9 w-9 place-items-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"><X className="h-4 w-4" /></button>
                    <button onClick={() => act(l.id, "APPROVED")} className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"><Check className="h-4 w-4" /></button>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}