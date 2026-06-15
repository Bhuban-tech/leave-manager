import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";

export const Route = createFileRoute("/unauthorized")({
  head: () => ({ meta: [{ title: "403 — Unauthorized" }] }),
  component: () => (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="mx-auto grid h-20 w-20 place-items-center rounded-2xl bg-rose-500/15 text-rose-400">
          <Lock className="h-10 w-10" />
        </motion.div>
        <h1 className="mt-6 text-6xl font-extrabold font-mono">403</h1>
        <p className="mt-2 text-lg font-semibold">Access restricted</p>
        <p className="mt-1 text-sm text-muted-foreground">Your role doesn't grant access to this area.</p>
        <Link to="/dashboard" className="mt-6 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30">
          Back to dashboard
        </Link>
      </motion.div>
    </div>
  ),
});