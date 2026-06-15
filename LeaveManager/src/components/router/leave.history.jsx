import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { StatusBadge } from "@/components/leave/StatusBadge";
import { useStore } from "@/lib/mock-store";
import { daysBetween, fmtDate } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/leaves/history")({
  head: () => ({ meta: [{ title: "My leaves — LeaveManager" }] }),
  component: History,
});

const FILTERS = ["ALL", "PENDING", "APPROVED", "REJECTED", "CANCELLED"];

function History() {
  const { leaves, currentUser, cancelLeave } = useStore();
  const [filter, setFilter] = useState("ALL");

  const rows = useMemo(() => {
    if (!currentUser) return [];
    return leaves
      .filter(l => l.userId === currentUser.id)
      .filter(l => filter === "ALL" ? true : l.status === filter)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }, [leaves, currentUser, filter]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">My leaves</h1>
            <p className="mt-1 text-sm text-muted-foreground">All your applications, oldest to newest.</p>
          </div>
          <div className="flex flex-wrap gap-1">
            {FILTERS.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${filter === f ? "bg-primary text-primary-foreground" : "border border-white/10 bg-white/[0.02] text-muted-foreground hover:bg-white/[0.06]"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="glow-card mt-5 overflow-hidden rounded-2xl">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Days</th>
                <th className="px-5 py-3">Reason</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No leaves match this filter.</td></tr>
              )}
              {rows.map((l, i) => (
                <motion.tr key={l.id}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                  className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-semibold">{l.type}</td>
                  <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</td>
                  <td className="px-5 py-3 font-mono">{daysBetween(l.startDate, l.endDate)}</td>
                  <td className="px-5 py-3 max-w-xs truncate text-muted-foreground">{l.reason}</td>
                  <td className="px-5 py-3"><StatusBadge status={l.status} /></td>
                  <td className="px-5 py-3 text-right">
                    {l.status === "PENDING" ? (
                      <button onClick={() => { cancelLeave(l.id); toast("Leave cancelled"); }}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/20">
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
}