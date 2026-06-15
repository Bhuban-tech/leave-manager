import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, CheckCircle2, Clock, PlusCircle, TrendingUp, Users } from "lucide-react";
import { useMemo } from "react";
import { LeaveBalanceCard } from "@/components/leave/LeaveBalanceCard";
import { StatusBadge } from "@/components/leave/StatusBadge";
import { PageTransition } from "@/components/leave/PageTransition";
import { CountUp } from "@/components/leave/CountUp";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPES, daysBetween, fmtDate } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — LeaveManager" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { currentUser, balances, leaves, users } = useStore();
  if (!currentUser) return null;
  const role = currentUser.role;
  const bal = balances[currentUser.id];

  const myLeaves = useMemo(() => leaves.filter(l => l.userId === currentUser.id).slice(0, 5), [leaves, currentUser]);

  const teamUsers = useMemo(() => users.filter(u => u.managerId === currentUser.id), [users, currentUser]);
  const teamPending = useMemo(() => leaves.filter(l => l.status === "PENDING" && teamUsers.some(u => u.id === l.userId)), [leaves, teamUsers]);
  const allPending = useMemo(() => leaves.filter(l => l.status === "PENDING"), [leaves]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Hero */}
        <div className="glow-card relative overflow-hidden rounded-2xl p-6">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono">{role} overview</div>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Good to see you, {currentUser.name.split(" ")[0]}.</h1>
              <p className="mt-1 text-sm text-muted-foreground">Here's everything that needs your attention today.</p>
            </div>
            <div className="flex gap-2">
              <Link to="/leaves/apply" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/30 hover:brightness-110">
                <PlusCircle className="h-4 w-4" /> Apply leave
              </Link>
              {(role === "MANAGER" || role === "HR" || role === "ADMIN") && (
                <Link to={role === "MANAGER" ? "/team/approvals" : "/hr/requests"} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-semibold hover:bg-white/[0.06]">
                  Review approvals
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Stats per-role */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {role === "EMPLOYEE" && bal && LEAVE_TYPES.map((t, i) => (
            <LeaveBalanceCard key={t} type={t} used={bal[t].used} total={bal[t].total} index={i} />
          ))}
          {role === "MANAGER" && (
            <>
              <StatCard index={0} icon={Users} label="Team members" value={teamUsers.length} accent="from-primary to-fuchsia-500" />
              <StatCard index={1} icon={Clock} label="Pending approvals" value={teamPending.length} accent="from-amber-400 to-orange-500" />
              <StatCard index={2} icon={CheckCircle2} label="Approved this month" value={leaves.filter(l => l.status === "APPROVED" && teamUsers.some(u => u.id === l.userId)).length} accent="from-emerald-400 to-teal-500" />
              <StatCard index={3} icon={TrendingUp} label="On leave today" value={countOnLeaveToday(leaves, teamUsers.map(u => u.id))} accent="from-rose-400 to-pink-500" />
            </>
          )}
          {(role === "HR" || role === "ADMIN") && (
            <>
              <StatCard index={0} icon={Users} label="Active employees" value={users.filter(u => u.active).length} accent="from-primary to-fuchsia-500" />
              <StatCard index={1} icon={Clock} label="Pending requests" value={allPending.length} accent="from-amber-400 to-orange-500" />
              <StatCard index={2} icon={CheckCircle2} label="Approved (all)" value={leaves.filter(l => l.status === "APPROVED").length} accent="from-emerald-400 to-teal-500" />
              <StatCard index={3} icon={Activity} label="On leave today" value={countOnLeaveToday(leaves, users.map(u => u.id))} accent="from-rose-400 to-pink-500" />
            </>
          )}
        </div>

        {/* My leaves panel */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="glow-card rounded-2xl p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">My recent leaves</h2>
              <Link to="/leaves/history" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            <div className="mt-4 divide-y divide-white/5">
              {myLeaves.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No leaves yet — apply for your first one.</p>}
              {myLeaves.map((l, i) => (
                <motion.div key={l.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between py-3">
                  <div>
                    <div className="text-sm font-medium">{l.type} · {daysBetween(l.startDate, l.endDate)}d</div>
                    <div className="text-xs text-muted-foreground font-mono">{fmtDate(l.startDate)} → {fmtDate(l.endDate)}</div>
                  </div>
                  <StatusBadge status={l.status} />
                </motion.div>
              ))}
            </div>
          </div>

          <div className="glow-card rounded-2xl p-5">
            <h2 className="text-lg font-semibold">Tips & shortcuts</h2>
            <div className="mt-4 space-y-3 text-sm">
              <Tip k="⌘" v="Apply leave faster — set start, end, type." />
              <Tip k="●" v="Pending requests pulse amber on the calendar." />
              <Tip k="↻" v="Cancel a pending leave from My Leaves." />
              {role !== "EMPLOYEE" && <Tip k="✓" v="Approvals support bulk actions in the next release." />}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

function Tip({ k, v }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-white/5 bg-white/[0.02] p-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/15 text-xs text-primary font-mono">{k}</span>
      <span className="text-muted-foreground">{v}</span>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent, index }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }} className="glow-card rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className={`grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br ${accent} text-white shadow-lg`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-3xl font-extrabold tabular-nums"><CountUp to={value} /></p>
      <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground font-mono">{label}</p>
    </motion.div>
  );
}

function countOnLeaveToday(leaves, userIds) {
  const t = new Date().toISOString().slice(0, 10);
  return leaves.filter(l => l.status === "APPROVED" && userIds.includes(l.userId) && l.startDate <= t && l.endDate >= t).length;
}