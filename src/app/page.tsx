import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--ymm-bg)] text-[var(--ymm-text)]">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <AppHeader />
        <h1 className="mt-6 text-4xl font-semibold tracking-tight">Interactive prototypes</h1>

        <div
          className="mt-8 rounded-[var(--ymm-radius-lg)] border p-6"
          style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
        >
          <div className="text-lg font-semibold">Credit Score Simulator</div>
          <div className="mt-2 text-sm text-[var(--ymm-text-muted)]">
            Data-driven sim (300–850) for ages 15–18. Make choices, watch score + factors change.
          </div>
          <div className="mt-4 flex gap-3">
            <Link className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: "var(--ymm-primary)", color: "white" }} href="/credit-sim/run">
              Start
            </Link>
            <Link className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: "var(--ymm-border)" }} href="/credit-sim">
              About
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
