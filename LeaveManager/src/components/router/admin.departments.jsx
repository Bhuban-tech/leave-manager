import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/_app/admin/departments")({
  head: () => ({ meta: [{ title: "Departments — LeaveManager" }] }),
  component: () => <RoleGate roles={["ADMIN"]}><Depts /></RoleGate>,
});

function Depts() {
  const { departments, users, addDepartment, removeDepartment } = useStore();
  const [name, setName] = useState("");
  const add = () => { if (!name.trim()) return; addDepartment(name.trim()); setName(""); toast.success("Department added"); };
  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold">Departments</h1>
        <p className="mt-1 text-sm text-muted-foreground">Add or remove org units.</p>
        <div className="glow-card mt-5 flex gap-2 rounded-2xl p-3">
          <input value={name} onChange={e => setName(e.target.value)} placeholder="New department name" className="flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm outline-none focus:border-primary/60" />
          <button onClick={add} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/30"><Plus className="h-4 w-4" />Add</button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {departments.map((d, i) => {
            const count = users.filter(u => u.department === d.name).length;
            return (
              <motion.div key={d.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="glow-card flex items-center justify-between rounded-2xl p-4">
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-xs text-muted-foreground font-mono">{count} member{count === 1 ? "" : "s"}</div>
                </div>
                <button onClick={() => { removeDepartment(d.id); toast("Department removed"); }} className="grid h-8 w-8 place-items-center rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </PageTransition>
  );
}