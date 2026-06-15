import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Request access — LeaveManager" }] }),
  component: Register,
});

function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dept, setDept] = useState("Engineering");

  const submit = (e) => {
    e.preventDefault();
    if (!name || !email) return;
    toast.success("Request submitted", { description: "An admin will assign your role and email you a link." });
    setTimeout(() => navigate({ to: "/login" }), 700);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500"><Shield className="h-4 w-4 text-white" /></div>
          <div className="text-base font-bold">LeaveManager</div>
        </Link>
        <h1 className="mt-8 text-2xl font-bold">Request access</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your role will be assigned by an administrator after signup.</p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          {[
            { label: "Full name", value: name, set: setName, type: "text", ph: "Ada Lovelace" },
            { label: "Work email", value: email, set: setEmail, type: "email", ph: "you@company.com" },
          ].map(f => (
            <div key={f.label}>
              <label className="text-xs font-medium text-muted-foreground">{f.label}</label>
              <input required type={f.type} value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph}
                className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm outline-none focus:border-primary/60" />
            </div>
          ))}
          <div>
            <label className="text-xs font-medium text-muted-foreground">Department</label>
            <select value={dept} onChange={e => setDept(e.target.value)} className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm outline-none focus:border-primary/60">
              {["Engineering","Design","People","Operations","Sales","Marketing"].map(d => <option key={d} className="bg-card">{d}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 hover:brightness-110">
            Submit request
          </button>
        </form>
        <p className="mt-6 text-xs text-muted-foreground">
          Already have an account? <Link to="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}