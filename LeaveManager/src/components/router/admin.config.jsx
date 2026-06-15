import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/_app/admin/config")({
  head: () => ({ meta: [{ title: "System config — LeaveManager" }] }),
  component: () => <RoleGate roles={["ADMIN"]}><Cfg /></RoleGate>,
});

function Cfg() {
  const { emailEnabled, minNoticeDays, setSetting } = useStore();
  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold">System configuration</h1>
        <p className="mt-1 text-sm text-muted-foreground">Global leave policy and notification settings.</p>

        <div className="glow-card mt-5 space-y-4 rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div>
              <div className="text-sm font-semibold">Email notifications</div>
              <div className="text-xs text-muted-foreground">Send status emails on apply, approve, reject.</div>
            </div>
            <Switch checked={emailEnabled} onCheckedChange={v => { setSetting("emailEnabled", v); toast(v ? "Emails enabled" : "Emails muted"); }} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Minimum notice (days)</div>
              <div className="text-xs text-muted-foreground">Applications must be filed this many days in advance.</div>
            </div>
            <input type="number" min={0} value={minNoticeDays}
              onChange={e => setSetting("minNoticeDays", Number(e.target.value))}
              className="w-24 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm font-mono outline-none focus:border-primary/60" />
          </div>
          <button onClick={() => toast.success("Settings saved")} className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 hover:brightness-110">
            Save configuration
          </button>
        </div>
      </div>
    </PageTransition>
  );
}