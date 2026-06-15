import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPE_COLORS } from "@/lib/leave-types";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_app/hr/types")({
  head: () => ({ meta: [{ title: "Leave types — LeaveManager" }] }),
  component: () => <RoleGate roles={["HR","ADMIN"]}><Types /></RoleGate>,
});

function Types() {
  const { leaveTypes, updateLeaveTypeCfg } = useStore();
  return (
    <PageTransition>
      <div className="mx-auto max-w-4xl">
        <h1 className="text-2xl font-bold">Leave types</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tune allotments and proof requirements.</p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {leaveTypes.map(cfg => (
            <div key={cfg.type} className="glow-card rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <span className="h-8 w-1.5 rounded-full" style={{ background: LEAVE_TYPE_COLORS[cfg.type] }} />
                <div>
                  <div className="text-sm font-bold">{cfg.type}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">leave policy</div>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="text-xs text-muted-foreground">Annual allotment (days)</span>
                  <input type="number" min={0} value={cfg.total}
                    onChange={e => updateLeaveTypeCfg({ ...cfg, total: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm font-mono outline-none focus:border-primary/60" />
                </label>
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                  <span className="text-xs">Carry forward unused</span>
                  <Switch checked={cfg.carryForward} onCheckedChange={v => updateLeaveTypeCfg({ ...cfg, carryForward: v })} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                  <span className="text-xs">Requires proof / certificate</span>
                  <Switch checked={cfg.requiresProof} onCheckedChange={v => updateLeaveTypeCfg({ ...cfg, requiresProof: v })} />
                </div>
                <button onClick={() => toast.success(`${cfg.type} policy saved`)}
                  className="w-full rounded-lg bg-primary py-2 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/30 hover:brightness-110">
                  Save changes
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}