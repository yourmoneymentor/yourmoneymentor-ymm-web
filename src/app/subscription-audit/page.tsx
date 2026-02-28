"use client";

import { useEffect, useMemo, useState } from "react";
import { AppHeader } from "@/components/AppHeader";

type Currency = "GBP" | "EUR";

type Sub = {
  id: string;
  name: string;
  monthly: number;
  enabled: boolean;
};

type Habit = {
  id: string;
  label: string;
  frequency: "daily" | "weekly" | "monthly";
  amount: number;
};

const DEFAULT_SUBS: Omit<Sub, "enabled">[] = [
  { id: "netflix", name: "Netflix", monthly: 10.99 },
  { id: "spotify", name: "Spotify", monthly: 10.99 },
  { id: "disney", name: "Disney+", monthly: 7.99 },
  { id: "prime", name: "Amazon Prime", monthly: 8.99 },
  { id: "audible", name: "Audible", monthly: 7.99 },
  { id: "youtube", name: "YouTube Premium", monthly: 12.99 },
  { id: "icloud", name: "iCloud", monthly: 2.99 },
  { id: "googleone", name: "Google One", monthly: 1.99 },
  { id: "gym", name: "Gym", monthly: 30 },
];

function guessDefaultCurrency(locale: string): Currency {
  const l = locale.toLowerCase();
  if (l.startsWith("en-gb")) return "GBP";

  // Broad eurozone-ish heuristic
  const euroPrefixes = [
    "de",
    "fr",
    "es",
    "it",
    "nl",
    "pt",
    "fi",
    "ga",
    "el",
    "et",
    "lv",
    "lt",
    "sk",
    "sl",
    "mt",
    "lb",
  ];
  if (euroPrefixes.some((p) => l === p || l.startsWith(p + "-"))) return "EUR";

  return "GBP";
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function fvMonthlyContribution(monthly: number, annualRate: number, years: number) {
  const r = annualRate / 12;
  const n = Math.round(years * 12);
  if (monthly <= 0) return 0;
  if (r === 0) return monthly * n;
  return monthly * (((1 + r) ** n - 1) / r);
}

export default function SubscriptionAuditPage() {
  const detectedLocale =
    typeof window !== "undefined" ? Intl.NumberFormat().resolvedOptions().locale || "en-GB" : "en-GB";

  const [locale] = useState(detectedLocale);
  const [currency, setCurrency] = useState<Currency>(() => {
    const storedCurrency =
      typeof window !== "undefined" ? window.localStorage.getItem("ymm_currency") : null;
    if (storedCurrency === "GBP" || storedCurrency === "EUR") return storedCurrency;
    return guessDefaultCurrency(detectedLocale);
  });

  const [annualRatePct, setAnnualRatePct] = useState(5);

  const [subs, setSubs] = useState<Sub[]>(() =>
    DEFAULT_SUBS.map((s) => ({ ...s, enabled: false }))
  );

  const [habits, setHabits] = useState<Habit[]>(() => [
    {
      id: "coffee",
      label: "Swap coffee shop → home coffee",
      frequency: "daily",
      amount: 3,
    },
  ]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ymm_currency", currency);
    }
  }, [currency]);

  const fmt0 = useMemo(() => {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });
  }, [locale, currency]);

  const fmt2 = useMemo(() => {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });
  }, [locale, currency]);

  const monthlySubsSavings = useMemo(() => {
    return subs.reduce((acc, s) => acc + (s.enabled ? s.monthly : 0), 0);
  }, [subs]);

  const monthlyHabitSavings = useMemo(() => {
    const dailyToMonthly = 30; // keep deterministic + simple
    return habits.reduce((acc, h) => {
      const amt = Number.isFinite(h.amount) ? h.amount : 0;
      if (h.frequency === "daily") return acc + amt * dailyToMonthly;
      if (h.frequency === "weekly") return acc + (amt * 52) / 12;
      return acc + amt;
    }, 0);
  }, [habits]);

  const monthlyTotal = monthlySubsSavings + monthlyHabitSavings;
  const annualTotal = monthlyTotal * 12;

  const annualRate = clamp(annualRatePct, 0, 20) / 100;

  const y1 = fvMonthlyContribution(monthlyTotal, annualRate, 1);
  const y3 = fvMonthlyContribution(monthlyTotal, annualRate, 3);
  const y5 = fvMonthlyContribution(monthlyTotal, annualRate, 5);

  const showDecimals = monthlyTotal > 0 && monthlyTotal < 100;
  const fmt = showDecimals ? fmt2 : fmt0;

  return (
    <div className="min-h-screen bg-[var(--ymm-bg)] text-[var(--ymm-text)]">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="flex items-start justify-between gap-4">
          <AppHeader title="Subscription audit" />
          <div
            className="shrink-0 rounded-full border p-1"
            style={{ borderColor: "var(--ymm-border)", background: "var(--ymm-surface)" }}
          >
            <button
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                currency === "GBP" ? "text-white" : "text-[var(--ymm-text)]"
              }`}
              style={{ background: currency === "GBP" ? "var(--ymm-secondary)" : "transparent" }}
              onClick={() => setCurrency("GBP")}
            >
              £ GBP
            </button>
            <button
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                currency === "EUR" ? "text-white" : "text-[var(--ymm-text)]"
              }`}
              style={{ background: currency === "EUR" ? "var(--ymm-secondary)" : "transparent" }}
              onClick={() => setCurrency("EUR")}
            >
              € EUR
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6">
          <section
            className="rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <h2 className="text-lg font-semibold">1) Pick subscriptions to cut</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {subs.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center justify-between gap-4 rounded-[var(--ymm-radius-md)] border px-4 py-3"
                  style={{ borderColor: "var(--ymm-border)" }}
                >
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-sm text-[var(--ymm-text-muted)]">{fmt2.format(s.monthly)}/mo</div>
                  </div>
                  <input
                    type="checkbox"
                    className="h-5 w-5"
                    checked={s.enabled}
                    onChange={(e) =>
                      setSubs((prev) =>
                        prev.map((x) => (x.id === s.id ? { ...x, enabled: e.target.checked } : x))
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </section>

          <section
            className="rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <h2 className="text-lg font-semibold">2) Add “swap habits” savings</h2>
            <div className="mt-4 grid gap-3">
              {habits.map((h) => (
                <div
                  key={h.id}
                  className="grid grid-cols-1 gap-3 rounded-[var(--ymm-radius-md)] border p-4 sm:grid-cols-[1fr_140px_140px_auto]"
                  style={{ borderColor: "var(--ymm-border)" }}
                >
                  <input
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    style={{ borderColor: "var(--ymm-border)", background: "white" }}
                    value={h.label}
                    onChange={(e) =>
                      setHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, label: e.target.value } : x)))
                    }
                  />

                  <select
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    style={{ borderColor: "var(--ymm-border)", background: "white" }}
                    value={h.frequency}
                    onChange={(e) =>
                      setHabits((prev) =>
                        prev.map((x) =>
                          x.id === h.id ? { ...x, frequency: e.target.value as Habit["frequency"] } : x
                        )
                      )
                    }
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>

                  <input
                    inputMode="decimal"
                    className="w-full rounded-md border px-3 py-2 text-sm"
                    style={{ borderColor: "var(--ymm-border)", background: "white" }}
                    value={String(h.amount)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, amount: Number.isFinite(v) ? v : 0 } : x)));
                    }}
                  />

                  <button
                    className="rounded-full px-3 py-2 text-sm font-semibold"
                    style={{ background: "var(--ymm-border)" }}
                    onClick={() => setHabits((prev) => prev.filter((x) => x.id !== h.id))}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <div>
                <button
                  className="rounded-full px-4 py-2 text-sm font-semibold"
                  style={{ background: "var(--ymm-primary)", color: "white" }}
                  onClick={() =>
                    setHabits((prev) => [
                      ...prev,
                      {
                        id: `h_${Math.random().toString(16).slice(2)}`,
                        label: "New habit",
                        frequency: "weekly",
                        amount: 5,
                      },
                    ])
                  }
                >
                  + Add habit
                </button>
              </div>
            </div>
          </section>

          <section
            className="rounded-[var(--ymm-radius-lg)] border p-6"
            style={{ borderColor: "var(--ymm-border)", boxShadow: "var(--ymm-shadow)", background: "var(--ymm-surface)" }}
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-sm text-[var(--ymm-text-muted)]">You could free up</div>
                <div className="mt-1 text-4xl font-semibold tracking-tight">{fmt.format(monthlyTotal)}/mo</div>
                <div className="mt-1 text-sm text-[var(--ymm-text-muted)]">{fmt.format(annualTotal)}/year</div>
              </div>

              <div className="min-w-[260px] rounded-[var(--ymm-radius-md)] border p-4"
                style={{ borderColor: "var(--ymm-border)", background: "#fff" }}
              >
                <div className="text-sm font-semibold">Assumption</div>
                <div className="mt-2 flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={annualRatePct}
                    onChange={(e) => setAnnualRatePct(Number(e.target.value))}
                    className="w-full"
                  />
                  <div className="w-14 text-right text-sm font-semibold">{annualRatePct}%</div>
                </div>
                <div className="mt-2 text-xs text-[var(--ymm-text-muted)]">
                  Assumes {annualRatePct}%/yr growth, compounded monthly. Not advice.
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[{ y: 1, v: y1 }, { y: 3, v: y3 }, { y: 5, v: y5 }].map((item) => (
                <div
                  key={item.y}
                  className="rounded-[var(--ymm-radius-md)] border p-4"
                  style={{ borderColor: "var(--ymm-border)", background: "#fff" }}
                >
                  <div className="text-sm text-[var(--ymm-text-muted)]">In {item.y} year{item.y === 1 ? "" : "s"}</div>
                  <div className="mt-1 text-2xl font-semibold">{fmt0.format(item.v)}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="rounded-full px-4 py-2 text-sm font-semibold"
                style={{ background: "var(--ymm-border)" }}
                onClick={() => {
                  const text =
                    `Subscription audit summary\n` +
                    `Monthly savings: ${fmt.format(monthlyTotal)}\n` +
                    `Annual savings: ${fmt.format(annualTotal)}\n` +
                    `1y: ${fmt0.format(y1)} | 3y: ${fmt0.format(y3)} | 5y: ${fmt0.format(y5)}\n` +
                    `(Assumes ${annualRatePct}%/yr, compounded monthly)`;
                  navigator.clipboard?.writeText(text);
                }}
              >
                Copy summary
              </button>
              <div className="text-xs text-[var(--ymm-text-muted)] pt-2">Switching £/€ does not convert amounts.</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
