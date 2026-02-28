"use client";

import content from "@/content/credit_sim_v1.json";
import type { CreditSimContent, DecisionCard } from "@/lib/creditSim/types";
import { advanceMonth, applyOption, initSim, scoreBand } from "@/lib/creditSim/engine";
import { useMemo, useState } from "react";
import Link from "next/link";
import { FuelGauge } from "@/components/FuelGauge";

type HistoryItem = {
  decisionId: string;
  month: number;
  prompt: string;
  optionLabel: string;
  delta: number;
  scoreAfter: number;
  explanation: string;
};

const factorLabel: Record<string, string> = {
  paymentHistory: "Payment history",
  utilisation: "Utilisation",
  age: "Credit age",
  mix: "Credit mix",
  inquiries: "Hard checks",
};

function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

export default function CreditSimRun() {
  const simContent = content as unknown as CreditSimContent;

  const decisions = useMemo(() => simContent.decisions, [simContent.decisions]);

  const [idx, setIdx] = useState(0);
  const [state, setState] = useState(() => initSim(simContent));
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [recapYear, setRecapYear] = useState<null | 1 | 2>(null);
  const [yearStartScore, setYearStartScore] = useState(() => ({ 1: simContent.startingState.score, 2: simContent.startingState.score, 3: simContent.startingState.score }));

  const current: DecisionCard | undefined = decisions[idx];
  const isDone = !current;

  const band = scoreBand(state.score, simContent.meta.scoreScale);

  function restart() {
    setIdx(0);
    setState(initSim(simContent));
    setHistory([]);
    setRecapYear(null);
    setYearStartScore({ 1: simContent.startingState.score, 2: simContent.startingState.score, 3: simContent.startingState.score });
  }

  function handlePick(optionId: string) {
    if (!current) return;
    const option = current.options.find((o) => o.id === optionId);
    if (!option) return;

    setState((prev) => {
      const next = { ...prev, factors: { ...prev.factors }, inquiryAges: [...prev.inquiryAges] };

      // advance months if needed
      const decisionMonth = current.month;
      while (next.month < decisionMonth) advanceMonth(next);

      const result = applyOption(simContent, next, option);

      const thisMonth = next.month;

      setHistory((h) => [
        ...h,
        {
          decisionId: current.id,
          month: thisMonth,
          prompt: current.prompt,
          optionLabel: option.label,
          delta: result.delta,
          scoreAfter: result.scoreAfter,
          explanation: result.explanation,
        },
      ]);

      // Year recaps at month 12 and 24
      if (thisMonth === 12) setRecapYear(1);
      if (thisMonth === 24) setRecapYear(2);

      // Track year start score when entering year 2/3
      if (thisMonth === 12) {
        setYearStartScore((s) => ({ ...s, 2: next.score }));
      }
      if (thisMonth === 24) {
        setYearStartScore((s) => ({ ...s, 3: next.score }));
      }

      return next;
    });

    setIdx((i) => i + 1);
  }

  return (
    <div className="min-h-screen bg-[var(--ymm-bg)] text-[var(--ymm-text)]">
      <div className="mx-auto max-w-4xl px-6 py-8">
        <header className="flex items-center justify-between">
          <Link className="text-sm text-[var(--ymm-text-muted)] hover:underline" href="/credit-sim">
            ← Back
          </Link>
          <button
            className="rounded-full px-3 py-1.5 text-sm font-medium"
            style={{ background: "var(--ymm-border)" }}
            onClick={restart}
          >
            Restart
          </button>
        </header>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div
            className="rounded-[var(--ymm-radius-lg)] border p-5"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <div className="flex items-start justify-between gap-4">
              <FuelGauge score={state.score} min={simContent.meta.scoreScale === "300-850" ? 300 : 0} max={simContent.meta.scoreScale === "300-850" ? 850 : 999} />
              <div
                className="mt-2 shrink-0 rounded-full px-3 py-1 text-sm font-medium"
                style={{
                  background:
                    band === "Excellent"
                      ? "#0ea5e9"
                      : band === "Good"
                        ? "#22c55e"
                        : band === "Fair"
                          ? "#f97316"
                          : "#e11d48",
                  color: "white",
                }}
              >
                {band}
              </div>
            </div>
            <div className="mt-3 text-xs text-[var(--ymm-text-muted)]">Month {state.month} / {simContent.meta.timelineMonths}</div>
          </div>

          <div
            className="md:col-span-2 rounded-[var(--ymm-radius-lg)] border p-5"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <div className="text-sm font-semibold">Factors</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(Object.keys(state.factors) as Array<keyof typeof state.factors>).map((k) => (
                <div key={k}>
                  <div className="flex items-center justify-between text-xs text-[var(--ymm-text-muted)]">
                    <span>{factorLabel[k]}</span>
                    <span>{pct(state.factors[k])}</span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full" style={{ background: "var(--ymm-border)" }}>
                    <div
                      className="h-2 rounded-full"
                      style={{ width: pct(state.factors[k]), background: "var(--ymm-secondary)" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {recapYear ? (
          <div
            className="mt-6 rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <h2 className="text-xl font-semibold">Year {recapYear} recap</h2>
            <div className="mt-2 text-sm text-[var(--ymm-text-muted)]">
              You’ve completed 12 months. Score now: <b>{state.score}</b> ({band}).
            </div>

            <div className="mt-4 grid gap-3">
              <div className="rounded-[var(--ymm-radius-md)] border p-4" style={{ borderColor: "var(--ymm-border)" }}>
                <div className="text-xs text-[var(--ymm-text-muted)]">Score change</div>
                <div className="mt-1 text-lg font-semibold">
                  {state.score - yearStartScore[recapYear] >= 0 ? "+" : ""}
                  {state.score - yearStartScore[recapYear]}
                  <span className="ml-2 text-sm font-normal text-[var(--ymm-text-muted)]">(from {yearStartScore[recapYear]})</span>
                </div>
              </div>
              <div className="rounded-[var(--ymm-radius-md)] border p-4" style={{ borderColor: "var(--ymm-border)" }}>
                <div className="text-xs text-[var(--ymm-text-muted)]">Top drivers (current factors)</div>
                <div className="mt-2 grid gap-2 text-sm">
                  {(Object.keys(state.factors) as Array<keyof typeof state.factors>)
                    .slice()
                    .sort((a, b) => state.factors[b] - state.factors[a])
                    .map((k) => (
                      <div key={k} className="flex items-center justify-between">
                        <span>{factorLabel[k]}</span>
                        <span className="text-[var(--ymm-text-muted)]">{pct(state.factors[k])}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                className="rounded-full px-4 py-2 text-sm font-semibold"
                style={{ background: "var(--ymm-primary)", color: "white" }}
                onClick={() => setRecapYear(null)}
              >
                Continue to Year {recapYear + 1}
              </button>
              <button className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: "var(--ymm-border)" }} onClick={restart}>
                Restart
              </button>
            </div>
          </div>
        ) : !isDone ? (
          <div
            className="mt-6 rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <div className="text-xs text-[var(--ymm-text-muted)]">Decision {idx + 1} / {decisions.length}</div>
            <h2 className="mt-2 text-xl font-semibold leading-snug">{current.prompt}</h2>

            <div className="mt-4 grid gap-3">
              {current.options
                .slice()
                .sort((a, b) => {
                  // stable shuffle per card so “best option” isn’t always first
                  const seed = current.id;
                  const ha = `${seed}:${a.id}`.split("").reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 100000, 7);
                  const hb = `${seed}:${b.id}`.split("").reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 100000, 7);
                  return ha - hb;
                })
                .map((o) => (
                  <button
                    key={o.id}
                    onClick={() => handlePick(o.id)}
                    className="w-full rounded-[var(--ymm-radius-md)] border px-4 py-3 text-left text-sm font-medium transition"
                    style={{ borderColor: "var(--ymm-border)" }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "rgba(247, 99, 1, 0.06)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLButtonElement).style.background = "transparent";
                    }}
                  >
                    {o.label}
                  </button>
                ))}
            </div>

            <div className="mt-4 text-xs text-[var(--ymm-text-muted)]">Pick an option to continue.</div>
          </div>
        ) : (
          <div
            className="mt-6 rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <h2 className="text-xl font-semibold">Done</h2>
            <div className="mt-2 text-sm text-[var(--ymm-text-muted)]">
              Final score: <b>{state.score}</b> ({band})
            </div>

            <div className="mt-4 grid gap-3">
              {history.slice(-6).reverse().map((h) => (
                <div key={h.decisionId} className="rounded-[var(--ymm-radius-md)] border p-3" style={{ borderColor: "var(--ymm-border)" }}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="font-medium">Month {h.month}</div>
                    <div className="font-semibold" style={{ color: h.delta >= 0 ? "#16a34a" : "#dc2626" }}>
                      {h.delta >= 0 ? `+${h.delta}` : h.delta}
                    </div>
                  </div>
                  <div className="mt-1 text-xs text-[var(--ymm-text-muted)]">{h.optionLabel}</div>
                  <div className="mt-2 text-sm">{h.explanation}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                className="rounded-full px-4 py-2 text-sm font-semibold"
                style={{ background: "var(--ymm-primary)", color: "white" }}
                onClick={restart}
              >
                Replay
              </button>
              <Link className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: "var(--ymm-border)" }} href="/credit-sim">
                Home
              </Link>
            </div>
          </div>
        )}

        <footer className="mt-10 text-xs text-[var(--ymm-text-muted)]">
          Data-driven prototype. Content file: <code>src/content/credit_sim_v1.json</code>
        </footer>
      </div>
    </div>
  );
}
