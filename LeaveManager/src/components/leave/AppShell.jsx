import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, Building2, Calendar, ChevronsLeft, ChevronsRight, ClipboardList,
  FileBarChart, Home, LayoutDashboard, LogOut, PlusCircle, Settings, Shield, Users, Layers,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/mock-store";
import { cn } from "@/lib/utils";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["EMPLOYEE","MANAGER","HR","ADMIN"] },
  { to: "/leaves/apply", label: "Apply Leave", icon: PlusCircle, roles: ["EMPLOYEE","MANAGER","HR","ADMIN"] },
  { to: "/leaves/history", label: "My Leaves", icon: ClipboardList, roles: ["EMPLOYEE","MANAGER","HR","ADMIN"] },
  { to: "/leaves/calendar", label: "My Calendar", icon: Calendar, roles: ["EMPLOYEE","MANAGER","HR","ADMIN"] },
  { to: "/team/approvals", label: "Approvals", icon: ClipboardList, roles: ["MANAGER"] },
  { to: "/team/calendar", label: "Team Calendar", icon: Calendar, roles: ["MANAGER"] },
  { to: "/team/reports", label: "Team Reports", icon: FileBarChart, roles: ["MANAGER"] },
  { to: "/hr/requests", label: "All Requests", icon: ClipboardList, roles: ["HR","ADMIN"] },
  { to: "/hr/calendar", label: "Company Calendar", icon: Calendar, roles: ["HR","ADMIN"] },
  { to: "/hr/types", label: "Leave Types", icon: Layers, roles: ["HR","ADMIN"] },
  { to: "/hr/reports", label: "HR Reports", icon: FileBarChart, roles: ["HR","ADMIN"] },
  { to: "/admin/users", label: "Users", icon: Users, roles: ["ADMIN"] },
  { to: "/admin/departments", label: "Departments", icon: Building2, roles: ["ADMIN"] },
  { to: "/admin/config", label: "System Config", icon: Settings, roles: ["ADMIN"] },
];

const ROLE_BADGE = {
  EMPLOYEE: "bg-primary/15 text-primary",
  MANAGER: "bg-emerald-500/15 text-emerald-400",
  HR: "bg-amber-500/15 text-amber-400",
  ADMIN: "bg-rose-500/15 text-rose-400",
};

export function AppShell() {
  const { currentUser, leaves, logout } = useStore();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);

  const links = useMemo(() => 
    NAV.filter((n) => currentUser && n.roles.includes(currentUser.role)), 
    [currentUser]
  );

  const pendingForMe = useMemo(() => 
    leaves.filter((l) => l.status === "PENDING").length, 
    [leaves]
  );

  if (!currentUser) return null;

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <motion.aside
        animate={{ width: collapsed ? 72 : 248 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-30 flex h-screen flex-col border-r border-white/5 bg-sidebar"
      >
        <div className="flex h-16 items-center gap-2 border-b border-white/5 px-4">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500 shadow-lg shadow-primary/30">
            <Shield className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <div className="text-sm font-bold leading-tight">LeaveManager</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-mono">
                enterprise
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {links.map((l) => {
            const active = path === l.to || path.startsWith(l.to + "/");
            const Icon = l.icon;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  active 
                    ? "bg-primary/15 text-foreground" 
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-y-1 left-0 w-0.5 rounded-r-full bg-primary"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -4 }}
                      className="truncate"
                    >
                      {l.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className="m-3 flex items-center justify-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] py-2 text-xs text-muted-foreground hover:bg-white/5"
        >
          {collapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronsLeft className="h-4 w-4" /> Collapse
            </>
          )}
        </button>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/5 bg-background/70 px-6 backdrop-blur-xl">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono">
              {currentUser.role} · {currentUser.department}
            </div>
            <div className="text-sm font-semibold">
              Welcome back, {currentUser.name.split(" ")[0]}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/leaves/apply"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/30 hover:brightness-110 transition"
            >
              <PlusCircle className="h-3.5 w-3.5" /> New leave
            </Link>
            <button className="relative grid h-9 w-9 place-items-center rounded-lg border border-white/5 bg-white/[0.02] text-muted-foreground hover:text-foreground hover:bg-white/5">
              <Bell className="h-4 w-4" />
              {pendingForMe > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-warning px-1 text-[9px] font-bold text-black">
                  {pendingForMe}
                </span>
              )}
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5 hover:bg-white/5">
                  <div className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-primary to-fuchsia-500 text-xs font-bold text-white">
                    {currentUser.name
                      .split(" ")
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <div className="text-left hidden md:block">
                    <div className="text-xs font-medium leading-none">
                      {currentUser.name}
                    </div>
                    <div
                      className={cn(
                        "mt-1 inline-block rounded-full px-1.5 py-px text-[9px] font-bold uppercase tracking-wider font-mono",
                        ROLE_BADGE[currentUser.role]
                      )}
                    >
                      {currentUser.role}
                    </div>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-mono text-xs">
                  {currentUser.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/dashboard" })}>
                  <Home className="mr-2 h-4 w-4" /> Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    logout();
                    navigate({ to: "/login" });
                  }}
                  className="text-rose-400"
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)] p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}