import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LEAVE_TYPE_COLORS } from "@/lib/leave-types";

export function MiniCalendar({ leaves, users }) {
  const [cursor, setCursor] = useState(() => { 
    const d = new Date(); 
    d.setDate(1); 
    return d; 
  });

  const { weeks, monthLabel } = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { 
      weeks, 
      monthLabel: cursor.toLocaleString(undefined, { month: "long", year: "numeric" }) 
    };
  }, [cursor]);

  const leavesByDay = useMemo(() => {
    const map = new Map();
    for (const l of leaves) {
      if (l.status !== "APPROVED" && l.status !== "PENDING") continue;
      const s = new Date(l.startDate + "T00:00:00");
      const e = new Date(l.endDate + "T00:00:00");
      for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
        const k = d.toISOString().slice(0, 10);
        const arr = map.get(k) ?? [];
        arr.push(l);
        map.set(k, arr);
      }
    }
    return map;
  }, [leaves]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="glow-card rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">{monthLabel}</h3>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setCursor(c => new Date(c.getFullYear(), c.getMonth() - 1, 1))} 
            className="rounded-md p-1.5 hover:bg-white/5"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button 
            onClick={() => { 
              const d = new Date(); 
              d.setDate(1); 
              setCursor(d); 
            }} 
            className="rounded-md px-2 py-1 text-xs hover:bg-white/5 font-mono"
          >
            Today
          </button>
          <button 
            onClick={() => setCursor(c => new Date(c.getFullYear(), c.getMonth() + 1, 1))} 
            className="rounded-md p-1.5 hover:bg-white/5"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-muted-foreground mb-1 font-mono">
        {["S","M","T","W","T","F","S"].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeks.flat().map((d, i) => {
          if (!d) return <div key={i} className="aspect-square rounded-md" />;
          const k = d.toISOString().slice(0, 10);
          const items = leavesByDay.get(k) ?? [];
          const isToday = k === today;
          return (
            <motion.div
              key={i}
              whileHover={{ y: -2, boxShadow: "0 8px 24px -8px oklch(0.62 0.21 277 / 0.5)" }}
              className={`relative aspect-square rounded-md border p-1 text-left text-xs transition-colors ${
                isToday 
                  ? "border-primary/60 bg-primary/10" 
                  : "border-white/5 bg-white/[0.02] hover:bg-white/[0.05]"
              }`}
            >
              <div className="font-mono text-[11px] text-muted-foreground">{d.getDate()}</div>
              <div className="absolute bottom-1 left-1 right-1 flex flex-wrap gap-0.5">
                {items.slice(0, 3).map((l, j) => (
                  <span 
                    key={j} 
                    title={`${users[l.userId]?.name ?? ""} · ${l.type}`} 
                    className="h-1.5 flex-1 rounded-full" 
                    style={{ 
                      background: LEAVE_TYPE_COLORS[l.type], 
                      opacity: l.status === "PENDING" ? 0.55 : 1 
                    }} 
                  />
                ))}
                {items.length > 3 && (
                  <span className="text-[9px] font-mono text-muted-foreground">
                    +{items.length - 3}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}