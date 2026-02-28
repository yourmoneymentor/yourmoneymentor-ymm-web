export type ScoreScale = "300-850" | "0-999";

export type CreditFactors = {
  paymentHistory: number; // 0..1
  utilisation: number; // 0..1
  age: number; // 0..1
  mix: number; // 0..1
  inquiries: number; // 0..1
};

export type Account = {
  id: string;
  type: "revolving" | "installment";
  limit: number;
  balance: number;
  ageMonths: number;
  status: "open" | "closed";
};

export type StartingState = {
  score: number;
  factors: CreditFactors;
  accounts: Account[];
  inquiries: number[];
};

export type DecisionOption = {
  id: string;
  label: string;
  effects: Record<string, unknown>;
  explain: string;
};

export type DecisionCard = {
  id: string;
  month: number;
  prompt: string;
  options: DecisionOption[];
  tags: string[];
};

export type CreditSimContent = {
  meta: {
    id: string;
    scoreScale: ScoreScale;
    audience: string;
    timelineMonths: number;
    decisionCount: number;
  };
  startingState: StartingState;
  decisions: DecisionCard[];
};

export type SimState = {
  month: number;
  score: number;
  factors: CreditFactors;
  // Derived-ish
  utilisationRatio: number; // 0..1
  onTimeStreak: number;
  latePayments: number;
  inquiryAges: number[]; // months since inquiry
};

export type StepResult = {
  scoreBefore: number;
  scoreAfter: number;
  delta: number;
  factorDeltas: Partial<Record<keyof CreditFactors, number>>;
  explanation: string;
};
