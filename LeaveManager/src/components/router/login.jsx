import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Shield, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — LeaveManager" }] }),
  component: Login,
});

const DEMO = [
  { label: "Employee", email: "employee@leavemgr.io", color: "from-primary to-fuchsia-500" },
  { label: "Manager", email: "manager@leavemgr.io", color: "from-emerald-400 to-teal-500" },
  { label: "HR", email: "hr@leavemgr.io", color: "from-amber-400 to-orange-500" },
  { label: "Admin", email: "admin@leavemgr.io", color: "from-rose-400 to-pink-500" },
];

function Login() {
  const { login, currentUser } = useStore();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (currentUser) {
    navigate({ to: "/dashboard" });
  }

  const submit = (e) => {
    e?.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const u = login(email);
      setLoading(false);
      if (!u) {
        toast.error("No account with that email", { description: "Try one of the demo accounts." });
        return;
      }
      toast.success(`Welcome back, ${u.name.split(" ")[0]}`);
      navigate({ to: "/dashboard" });
    }, 350);
  };

  const quick = (e) => { setEmail(e); setPassword("demo"); setTimeout(submit, 50); };

  return (
    <div className="grid min-h-screen w-full bg-background lg:grid-cols-2">
      {/* Brand pane */}
      <div className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/30 via-background to-background" />
        <div className="absolute -left-32 top-20 h-96 w-96 rounded-full bg-primary/40 blur-3xl" />
        <div className="absolute bottom-10 right-10 h-72 w-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="relative z-10 flex h-full flex-col p-12">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 shadow-lg shadow-primary/40">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="text-base font-bold">LeaveManager</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">enterprise edition</div>
            </div>
          </div>
          <div className="mt-auto">
            <motion.h1
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.5 }}
              className="text-5xl font-extrabold leading-[1.05] tracking-tight"
            >
              Time off,<br/>
              <span className="bg-gradient-to-r from-primary via-fuchsia-400 to-rose-400 bg-clip-text text-transparent">orchestrated.</span>
            </motion.h1>
            <p className="mt-4 max-w-md text-sm text-muted-foreground">
              Approvals in seconds. Calendars that align. Balances you trust. A leave system built for fast teams.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {[
                { k: "12k+", v: "Approvals" },
                { k: "98%", v: "On-time" },
                { k: "4 roles", v: "Workflow" },
              ].map((s, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i*0.06 }} className="glow-card rounded-xl p-3">
                  <div className="text-lg font-bold font-mono">{s.k}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.v}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 lg:p-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8 flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500"><Shield className="h-4 w-4 text-white" /></div>
            <div className="text-base font-bold">LeaveManager</div>
          </div>
          <h2 className="text-2xl font-bold">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use a demo account below or any seeded email.</p>

          <form onSubmit={submit} className="mt-6 space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Email</label>
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm outline-none focus:border-primary/60 focus:bg-white/[0.05]"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Password <span className="text-[10px] text-muted-foreground/60">(not validated in demo)</span></label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm outline-none focus:border-primary/60 focus:bg-white/[0.05]"
              />
            </div>
            <button
              disabled={loading}
              type="submit"
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? "Signing in…" : <>Sign in <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
            <div className="h-px flex-1 bg-white/10" /> Demo accounts <div className="h-px flex-1 bg-white/10" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO.map(d => (
              <button
                key={d.email}
                onClick={() => quick(d.email)}
                className="group flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-left hover:border-primary/40 hover:bg-white/[0.05] transition"
              >
                <div className={`grid h-8 w-8 place-items-center rounded-md bg-gradient-to-br ${d.color} text-xs font-bold text-white`}>
                  {d.label[0]}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{d.label}</div>
                  <div className="truncate text-[10px] text-muted-foreground font-mono">{d.email}</div>
                </div>
                <Sparkles className="ml-auto h-3.5 w-3.5 text-muted-foreground transition group-hover:text-primary" />
              </button>
            ))}
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            No account? <a href="/register" className="text-primary hover:underline">Request access</a>
          </p>
        </motion.div>
      </div>
    </div>
  );
}