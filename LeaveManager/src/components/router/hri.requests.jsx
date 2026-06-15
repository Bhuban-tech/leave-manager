import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { StatusBadge } from "@/components/leave/StatusBadge";
import { useStore } from "@/lib/mock-store";
import { daysBetween, fmtDate } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/hr/requests")({
  head: () => ({ meta: [{ title: "All leave requests — LeaveManager" }] }),
  component: () => <RoleGate roles={["HR", "ADMIN"]}><AllRequests /></RoleGate>,
});

function AllRequests() {
  const { leaves, users, decideLeave } = useStore();
  const [dept, setDept] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const ulookup = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);
  const depts = useMemo(() => Array.from(new Set(users.map(u => u.department))), [users]);
  const rows = useMemo(() => leaves
    .filter(l => status === "ALL" ? true : l.status === status)
    .filter(l => dept === "ALL" ? true : ulookup[l.userId]?.department === dept)
    .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)), [leaves, status, dept, ulookup]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">All leave requests</h1>
            <p className="mt-1 text-sm text-muted-foreground">Company-wide view across every department.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={dept} onChange={e => setDept(e.target.value)} className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs">
              <option className="bg-card" value="ALL">All departments</option>
              {depts.map(d => <option key={d} className="bg-card">{d}</option>)}
            </select>
            <div className="flex gap-1">
              {["ALL","PENDING","APPROVED","REJECTED"].map(s => (
                <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === s ? "bg-primary text-primary-foreground" : "border border-white/10 bg-white/[0.02] text-muted-foreground hover:bg-white/[0.06]"}`}>{s}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="glow-card mt-5 overflow-hidden rounded-2xl">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                <th className="px-5 py-3">Employee</th>
                <th className="px-5 py-3">Dept</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Days</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">No requests for that filter.</td></tr>}
              {rows.map((l, i) => {
                const u = ulookup[l.userId];
                return (
                  <motion.tr key={l.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="border-t border-white/5 hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-medium">{u?.name ?? "?"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{u?.department}</td>
                    <td className="px-5 py-3 font-semibold">{l.type}</td>
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</td>
                    <td className="px-5 py-3 font-mono">{daysBetween(l.startDate, l.endDate)}</td>
                    <td className="px-5 py-3"><StatusBadge status={l.status} /></td>
                    <td className="px-5 py-3 text-right">
                      {l.status === "PENDING" ? (
                        <div className="inline-flex gap-1">
                          <button onClick={() => { decideLeave(l.id, "REJECTED"); toast.error("Rejected"); }} className="grid h-7 w-7 place-items-center rounded-md border border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"><X className="h-3.5 w-3.5" /></button>
                          <button onClick={() => { decideLeave(l.id, "APPROVED"); toast.success("Approved"); }} className="grid h-7 w-7 place-items-center rounded-md border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"><Check className="h-3.5 w-3.5" /></button>
                        </div>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
}