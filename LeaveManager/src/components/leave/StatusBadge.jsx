import { STATUS_STYLES } from "@/lib/leave-types";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }) {
  const s = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider font-mono",
        status === "PENDING" && "pulse-pending",
        className,
      )}
      style={{ background: s.bg, color: s.fg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.fg }} />
      {s.label}
    </span>
  );
}