import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";
import { ROLES } from "@/lib/leave-types";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_app/admin/users")({
  head: () => ({ meta: [{ title: "Users — LeaveManager" }] }),
  component: () => <RoleGate roles={["ADMIN"]}><Users /></RoleGate>,
});

function Users() {
  const { users, setUserActive, setUserRole } = useStore();
  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold">User management</h1>
        <p className="mt-1 text-sm text-muted-foreground">Assign roles and disable accounts.</p>
        <div className="glow-card mt-5 overflow-hidden rounded-2xl">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
              <th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Dept</th><th className="px-5 py-3">Role</th><th className="px-5 py-3 text-right">Active</th>
             </tr></thead>
            <tbody>
              {users.map((u, i) => (
                <motion.tr key={u.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-medium">{u.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{u.email}</td>
                  <td className="px-5 py-3 text-muted-foreground">{u.department}</td>
                  <td className="px-5 py-3">
                    <select value={u.role} onChange={e => { setUserRole(u.id, e.target.value); toast.success(`${u.name} → ${e.target.value}`); }}
                      className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-xs font-mono">
                      {Object.keys(ROLES).map(r => <option key={r} className="bg-card">{r}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Switch checked={u.active} onCheckedChange={v => { setUserActive(u.id, v); toast(v ? "Account enabled" : "Account disabled"); }} />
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