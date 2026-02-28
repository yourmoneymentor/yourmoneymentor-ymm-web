import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function CreditSimHome() {
  return (
    <div className="min-h-screen bg-[var(--ymm-bg)] text-[var(--ymm-text)]">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex items-start justify-between gap-4">
          <AppHeader title="Credit score simulator" />
          <Link
            className="shrink-0 rounded-full px-4 py-2 text-sm font-medium shadow-sm"
            style={{ background: "var(--ymm-primary)", color: "white" }}
            href="/credit-sim/run"
          >
            Start
          </Link>
        </div>

        <div
          className="mt-8 rounded-[var(--ymm-radius-lg)] border p-6"
          style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
        >
          <h2 className="text-lg font-semibold">How it works</h2>
          <ul className="mt-3 list-disc pl-5 text-[15px] leading-6 text-[var(--ymm-text-muted)]">
            <li>You’ll make quick choices over a 6‑month timeline.</li>
            <li>After each choice, your score updates and you get a 1‑line reason.</li>
            <li>Replay to see how different habits change the outcome.</li>
          </ul>
        </div>

        <div className="mt-6 text-sm text-[var(--ymm-text-muted)]">
          Tip: aim for <b>on-time payments</b>, <b>low utilisation</b>, and <b>few applications</b>.
        </div>
      </div>
    </div>
  );
}
