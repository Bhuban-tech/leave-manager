import { CountUp } from "./CountUp";
import { LEAVE_TYPE_COLORS } from "@/lib/leave-types";
import { motion } from "framer-motion";

export function LeaveBalanceCard({ type, used, total, index = 0 }) {
  const remaining = Math.max(0, total - used);
  const pct = total === 0 ? 0 : Math.min(1, used / total);
  const color = LEAVE_TYPE_COLORS[type];
  const r = 28;
  const c = 2 * Math.PI * r;
  const dash = c * pct;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4, ease: "easeOut" }}
      className="glow-card relative rounded-2xl p-5"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-mono">{type}</p>
          <p className="mt-3 text-3xl font-bold">
            <CountUp to={remaining} /> <span className="text-base font-medium text-muted-foreground">/ {total}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">days available</p>
        </div>
        <svg width="72" height="72" viewBox="0 0 72 72" className="-mt-1">
          <circle cx="36" cy="36" r={r} stroke="oklch(1 0 0 / 0.08)" strokeWidth="6" fill="none" />
          <motion.circle
            cx="36"
            cy="36"
            r={r}
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            initial={{ strokeDasharray: `0 ${c}` }}
            animate={{ strokeDasharray: `${dash} ${c - dash}` }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            transform="rotate(-90 36 36)"
          />
          <text x="36" y="40" textAnchor="middle" fontSize="11" fill="currentColor" fontFamily="JetBrains Mono, monospace">
            {Math.round(pct * 100)}%
          </text>
        </svg>
      </div>
    </motion.div>
  );
}