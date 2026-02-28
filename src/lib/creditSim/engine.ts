import type { CreditFactors, CreditSimContent, DecisionOption, SimState, StepResult } from "./types";

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

const weights: Record<keyof CreditFactors, number> = {
  paymentHistory: 0.4,
  utilisation: 0.3,
  age: 0.15,
  mix: 0.1,
  inquiries: 0.05,
};

export function scoreFromFactors(factors: CreditFactors, scale: "300-850" | "0-999"): number {
  const factorScore =
    factors.paymentHistory * weights.paymentHistory +
    factors.utilisation * weights.utilisation +
    factors.age * weights.age +
    factors.mix * weights.mix +
    factors.inquiries * weights.inquiries;

  if (scale === "0-999") return Math.round(300 + 699 * factorScore);
  return Math.round(300 + 550 * factorScore); // 300..850
}

function recomputeUtilisationRatio(content: CreditSimContent): number {
  const open = content.startingState.accounts.filter((a) => a.status === "open" && a.type === "revolving");
  const totalLimit = open.reduce((s, a) => s + a.limit, 0);
  const totalBal = open.reduce((s, a) => s + a.balance, 0);
  return totalLimit > 0 ? totalBal / totalLimit : 0;
}

export function initSim(content: CreditSimContent): SimState {
  const utilisationRatio = recomputeUtilisationRatio(content);
  return {
    month: 1,
    score: content.startingState.score,
    factors: { ...content.startingState.factors },
    utilisationRatio,
    onTimeStreak: 0,
    latePayments: 0,
    inquiryAges: [],
  };
}

function utilisationFactorFromRatio(r: number): number {
  if (r < 0.1) return 1.0;
  if (r < 0.3) return 0.85;
  if (r < 0.5) return 0.7;
  if (r < 0.9) return 0.45;
  return 0.25;
}

function applyInquiryHits(state: SimState, hardInquiryCount: number): Partial<Record<keyof CreditFactors, number>> {
  if (!hardInquiryCount) return {};
  // each inquiry reduces inquiries factor (temporary); recovery occurs via ageing.
  const hit = 0.06 * hardInquiryCount;
  const before = state.factors.inquiries;
  state.factors.inquiries = clamp01(state.factors.inquiries - hit);
  // add inquiry ages
  for (let i = 0; i < hardInquiryCount; i++) state.inquiryAges.push(0);
  return { inquiries: state.factors.inquiries - before };
}

function ageInquiriesOneMonth(state: SimState): void {
  if (state.inquiryAges.length === 0) return;
  state.inquiryAges = state.inquiryAges.map((m) => m + 1);
  // decay penalty after 3 months; drop after 6 months (simplified)
  const active = state.inquiryAges.filter((m) => m <= 6);
  state.inquiryAges = active;

  // Recover inquiries factor based on how many are still active
  const n = state.inquiryAges.length;
  // baseline target is 0.95; subtract 0.06 per active inquiry
  const target = clamp01(0.95 - 0.06 * n);
  state.factors.inquiries = clamp01(state.factors.inquiries + (target - state.factors.inquiries) * 0.35);
}

function applyPayment(state: SimState, paymentLate: boolean, paymentOnTime: boolean, paymentOnTimeBoost: boolean): Partial<Record<keyof CreditFactors, number>> {
  const before = state.factors.paymentHistory;
  if (paymentLate) {
    state.latePayments += 1;
    state.onTimeStreak = 0;
    state.factors.paymentHistory = clamp01(state.factors.paymentHistory - 0.22);
  } else if (paymentOnTime) {
    state.onTimeStreak += 1;
    const bump = 0.02 + (paymentOnTimeBoost ? 0.01 : 0);
    // diminishing returns
    state.factors.paymentHistory = clamp01(state.factors.paymentHistory + bump * (1 - state.factors.paymentHistory));
  }
  return { paymentHistory: state.factors.paymentHistory - before };
}

function applyAge(state: SimState, newAccounts: number): Partial<Record<keyof CreditFactors, number>> {
  const before = state.factors.age;
  // slow natural improvement
  state.factors.age = clamp01(state.factors.age + 0.015 * (1 - state.factors.age));
  // new accounts drag age down a bit
  if (newAccounts) state.factors.age = clamp01(state.factors.age - 0.04 * newAccounts);
  return { age: state.factors.age - before };
}

function applyMix(state: SimState, newAccounts: number): Partial<Record<keyof CreditFactors, number>> {
  const before = state.factors.mix;
  // mix improves slightly with more account variety; keep modest
  if (newAccounts) state.factors.mix = clamp01(state.factors.mix + 0.02 * newAccounts);
  return { mix: state.factors.mix - before };
}

function applyUtilisation(
  state: SimState,
  utilisationTarget?: number,
  utilisationTargetDelta?: number,
  spendIncrease?: number,
  balanceAfterPayment?: "keep" | number
): Partial<Record<keyof CreditFactors, number>> {
  const beforeFactor = state.factors.utilisation;

  // Update ratio heuristic
  if (typeof utilisationTarget === "number") state.utilisationRatio = clamp01(utilisationTarget);
  if (typeof utilisationTargetDelta === "number") state.utilisationRatio = clamp01(state.utilisationRatio + utilisationTargetDelta);
  if (typeof spendIncrease === "number") state.utilisationRatio = clamp01(state.utilisationRatio + 0.1 * spendIncrease);

  // Paying in full sets ratio towards 0
  if (typeof balanceAfterPayment === "number" && balanceAfterPayment === 0) state.utilisationRatio = clamp01(state.utilisationRatio * 0.35);

  state.factors.utilisation = utilisationFactorFromRatio(state.utilisationRatio);
  return { utilisation: state.factors.utilisation - beforeFactor };
}

export function applyOption(content: CreditSimContent, state: SimState, option: DecisionOption): StepResult {
  const scale = content.meta.scoreScale;
  const scoreBefore = state.score;
  const factorDeltas: StepResult["factorDeltas"] = {};

  // month advancement: if this decision belongs to later month, advance time
  // In v1 we just age by 0 or 1 if option month changes is handled by runner.

  const e = option.effects as Record<string, unknown>;

  // Read effects
  const paymentLate = Boolean(e.paymentLate);
  const paymentOnTime = Boolean(e.paymentOnTime);
  const paymentOnTimeBoost = Boolean(e.paymentOnTimeBoost);
  const hardInquiryCount = Number(e.hardInquiryCount ?? 0);
  const newAccounts = Number(e.newAccounts ?? 0);

  // Utilisation
  const utilisationTarget = typeof e.utilisationTarget === "number" ? (e.utilisationTarget as number) : undefined;
  const utilisationTargetDelta = typeof e.utilisationTargetDelta === "number" ? (e.utilisationTargetDelta as number) : undefined;
  const spendIncrease = typeof e.spendIncrease === "number" ? (e.spendIncrease as number) : undefined;
  const balanceAfterPayment = typeof e.balanceAfterPayment === "number" ? (e.balanceAfterPayment as number) : (e.balanceAfterPayment === "keep" ? "keep" : undefined);

  Object.assign(factorDeltas, applyPayment(state, paymentLate, paymentOnTime, paymentOnTimeBoost));
  Object.assign(factorDeltas, applyInquiryHits(state, hardInquiryCount));
  Object.assign(factorDeltas, applyAge(state, newAccounts));
  Object.assign(factorDeltas, applyMix(state, newAccounts));
  Object.assign(
    factorDeltas,
    applyUtilisation(
      state,
      utilisationTarget,
      utilisationTargetDelta,
      spendIncrease,
      balanceAfterPayment === undefined ? undefined : (balanceAfterPayment as "keep" | number)
    )
  );

  // Recompute score
  state.score = scoreFromFactors(state.factors, scale);

  const scoreAfter = state.score;
  return {
    scoreBefore,
    scoreAfter,
    delta: scoreAfter - scoreBefore,
    factorDeltas,
    explanation: option.explain,
  };
}

export function advanceMonth(state: SimState): void {
  state.month += 1;
  // Time helps history recover slowly
  ageInquiriesOneMonth(state);
  // tiny natural payment history recovery if no new lates
  state.factors.paymentHistory = clamp01(state.factors.paymentHistory + 0.004 * (1 - state.factors.paymentHistory));
}

export function scoreBand(score: number, scale: "300-850" | "0-999"): "Poor" | "Fair" | "Good" | "Excellent" {
  if (scale === "0-999") {
    if (score < 560) return "Poor";
    if (score < 720) return "Fair";
    if (score < 880) return "Good";
    return "Excellent";
  }
  // 300-850
  if (score < 580) return "Poor";
  if (score < 670) return "Fair";
  if (score < 740) return "Good";
  return "Excellent";
}
