import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageTransition } from "@/components/leave/PageTransition";
import { useStore } from "@/lib/mock-store";
import { LEAVE_TYPES, LEAVE_TYPE_COLORS, daysBetween, fmtDate } from "@/lib/leave-types";

export const Route = createFileRoute("/_app/leaves/apply")({
  head: () => ({ meta: [{ title: "Apply leave — LeaveManager" }] }),
  component: ApplyLeave,
});

const STEPS = ["Dates", "Type", "Reason", "Review"];

function ApplyLeave() {
  const { applyLeave, currentUser, balances } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [type, setType] = useState("EARNED");
  const [reason, setReason] = useState("");

  const days = useMemo(() => (start && end ? daysBetween(start, end) : 0), [start, end]);
  const bal = currentUser ? balances[currentUser.id] : undefined;
  const remaining = bal ? bal[type].total - bal[type].used : 0;

  const canNext = () => {
    if (step === 0) return !!start && !!end && start <= end;
    if (step === 1) return !!type;
    if (step === 2) return reason.trim().length >= 3;
    return true;
  };

  const submit = () => {
    applyLeave({ type, startDate: start, endDate: end, reason });
    toast.success("Leave application submitted", { description: `${days}-day ${type.toLowerCase()} leave is pending approval.` });
    navigate({ to: "/leaves/history" });
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-bold">Apply for leave</h1>
        <p className="mt-1 text-sm text-muted-foreground">A few details and you're done.</p>

        {/* Stepper */}
        <div className="mt-6 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <div className={`relative grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition ${i <= step ? "bg-primary text-primary-foreground" : "bg-white/5 text-muted-foreground"}`}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
                {i === step && <span className="absolute inset-0 rounded-full ring-2 ring-primary/40 animate-ping" />}
              </div>
              <span className={`text-xs font-medium ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
              {i < STEPS.length - 1 && <div className={`h-px flex-1 transition ${i < step ? "bg-primary" : "bg-white/10"}`} />}
            </div>
          ))}
        </div>

        <div className="glow-card mt-6 rounded-2xl p-6">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="dates" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
                <h2 className="text-lg font-semibold">When will you be away?</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Start date"><input type="date" value={start} onChange={e => setStart(e.target.value)} className="input" /></Field>
                  <Field label="End date"><input type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} className="input" /></Field>
                </div>
                {days > 0 && (
                  <div className="rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm">
                    <span className="font-mono text-primary">{days}</span> calendar {days === 1 ? "day" : "days"} requested
                  </div>
                )}
              </motion.div>
            )}
            {step === 1 && (
              <motion.div key="type" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <h2 className="text-lg font-semibold">Leave type</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {LEAVE_TYPES.map(t => {
                    const b = bal?.[t]; const rem = b ? b.total - b.used : 0;
                    return (
                      <button key={t} onClick={() => setType(t)}
                        className={`group relative overflow-hidden rounded-xl border p-4 text-left transition ${type === t ? "border-primary/60 bg-primary/10" : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"}`}>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold">{t}</span>
                          <span className="h-3 w-3 rounded-full" style={{ background: LEAVE_TYPE_COLORS[t] }} />
                        </div>
                        <div className="mt-3 text-xs text-muted-foreground font-mono">{rem} / {b?.total ?? 0} left</div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
            {step === 2 && (
              <motion.div key="reason" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
                <h2 className="text-lg font-semibold">Reason</h2>
                <textarea rows={5} value={reason} onChange={e => setReason(e.target.value)}
                  placeholder="Briefly describe the reason for your leave…"
                  className="input mt-4 resize-none" />
                <p className="mt-2 text-xs text-muted-foreground">{reason.length} characters · min 3</p>
              </motion.div>
            )}
            {step === 3 && (
              <motion.div key="review" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-4">
                <h2 className="text-lg font-semibold">Confirm details</h2>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <Row k="Type" v={type} />
                  <Row k="Duration" v={`${days} day${days === 1 ? "" : "s"}`} />
                  <Row k="Start" v={fmtDate(start)} />
                  <Row k="End" v={fmtDate(end)} />
                  <Row k="Balance after" v={`${remaining - days} / ${bal?.[type].total ?? 0}`} />
                </dl>
                <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 text-sm text-muted-foreground">
                  <span className="text-foreground">Reason:</span> {reason}
                </div>
                {remaining - days < 0 && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                    Heads up: this exceeds your remaining {type} balance. The request will still be submitted.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-sm hover:bg-white/[0.05] disabled:opacity-40">
            <ChevronLeft className="h-4 w-4" /> Back
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!canNext()}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-40">
              Continue <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={submit} className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30">
              Submit application <Check className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <style>{`.input{width:100%;border-radius:0.5rem;border:1px solid oklch(1 0 0 / 0.1);background:oklch(1 0 0 / 0.03);padding:0.625rem 0.75rem;font-size:0.875rem;outline:none}.input:focus{border-color:oklch(0.62 0.21 277 / 0.6)}`}</style>
    </PageTransition>
  );
}

function Field({ label, children }) {
  return <label className="block"><span className="text-xs font-medium text-muted-foreground">{label}</span><div className="mt-1">{children}</div></label>;
}
function Row({ k, v }) {
  return (<><dt className="text-xs uppercase tracking-wider text-muted-foreground font-mono">{k}</dt><dd className="text-sm font-medium">{v}</dd></>);
}