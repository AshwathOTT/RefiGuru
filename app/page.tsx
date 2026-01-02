"use client";

import { useMemo, useState } from "react";

type Goal =
  | "Lower monthly payment"
  | "Remove PMI"
  | "Cash-out"
  | "Shorter term"
  | "ARM to Fixed stability";

type LoanType = "Conventional" | "FHA" | "VA" | "USDA" | "Unknown";

type CreditBand =
  | "760+"
  | "740-759"
  | "720-739"
  | "700-719"
  | "680-699"
  | "660-679"
  | "640-659"
  | "620-639"
  | "<620";

type FormState = {
  goal: Goal;
  currentBalance: number;
  currentRateAnnualPct: number;
  yearsRemaining: number;
  loanType: LoanType;
  monthlyPMI: number;
  estimatedHomeValue: number;
  creditScoreBand: CreditBand;
  yearsExpectToKeep: number;
  newRateAnnualPct: number;
  newTermYears: 30 | 20 | 15;
  estimatedClosingCosts: number;
  rollCostsIntoLoan: boolean;
  cashOutAmount?: number;
  clientAcceptsHigherPayment?: boolean;
  maxAffordableMonthlyIncrease?: number;
  currentLoanIsARM?: boolean;
  clientPrioritizesStability?: boolean;
};

type DecisionResult = {
  decision: "YES" | "NO";
  reasons: string[];
  workarounds: string[];
  warnings: string[];
  metrics: {
    currentTotal: number | null;
    newTotal: number | null;
    monthlySavings: number | null;
    breakevenMonths: number | null;
    ltv: number | null;
  };
};

const initialForm: FormState = {
  goal: "Lower monthly payment",
  currentBalance: 0,
  currentRateAnnualPct: 0,
  yearsRemaining: 30,
  loanType: "Conventional",
  monthlyPMI: 0,
  estimatedHomeValue: 0,
  creditScoreBand: "700-719",
  yearsExpectToKeep: 5,
  newRateAnnualPct: 0,
  newTermYears: 30,
  estimatedClosingCosts: 0,
  rollCostsIntoLoan: false,
  cashOutAmount: 0,
  clientAcceptsHigherPayment: false,
  maxAffordableMonthlyIncrease: undefined,
  currentLoanIsARM: false,
  clientPrioritizesStability: false,
};

const sampleForm: FormState = {
  goal: "Lower monthly payment",
  currentBalance: 385000,
  currentRateAnnualPct: 6.875,
  yearsRemaining: 26,
  loanType: "Conventional",
  monthlyPMI: 165,
  estimatedHomeValue: 520000,
  creditScoreBand: "740-759",
  yearsExpectToKeep: 7,
  newRateAnnualPct: 5.25,
  newTermYears: 30,
  estimatedClosingCosts: 7200,
  rollCostsIntoLoan: true,
  cashOutAmount: 40000,
  clientAcceptsHigherPayment: false,
  maxAffordableMonthlyIncrease: 250,
  currentLoanIsARM: false,
  clientPrioritizesStability: true,
};

const goalOptions: Goal[] = [
  "Lower monthly payment",
  "Remove PMI",
  "Cash-out",
  "Shorter term",
  "ARM to Fixed stability",
];

const loanTypes: LoanType[] = ["Conventional", "FHA", "VA", "USDA", "Unknown"];
const creditBands: CreditBand[] = [
  "760+",
  "740-759",
  "720-739",
  "700-719",
  "680-699",
  "660-679",
  "640-659",
  "620-639",
  "<620",
];

function parseNumber(value: string): number {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function formatNumber(value: number | null, digits = 1): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(digits);
}

function calculateMonthlyPI(
  principal: number,
  annualRatePct: number,
  termYears: number
): number {
  if (principal <= 0 || termYears <= 0 || annualRatePct <= 0) {
    return 0;
  }
  const monthlyRate = annualRatePct / 100 / 12;
  const termMonths = termYears * 12;
  if (monthlyRate === 0) {
    return principal / termMonths;
  }
  const pow = Math.pow(1 + monthlyRate, termMonths);
  return (principal * monthlyRate * pow) / (pow - 1);
}

function buildWorkarounds(goal: Goal): string[] {
  switch (goal) {
    case "Lower monthly payment":
      return [
        "Reduce closing costs or request lender credits.",
        "Consider rolling costs if LTV allows and improves breakeven.",
        "Wait for a rate drop or re-price with market movement.",
        "Adjust term (e.g., 30-year) to hit payment target.",
      ];
    case "Remove PMI":
      return [
        "Pay down principal to reach 80% LTV.",
        "Request a value review or appraisal strategy.",
        "Wait for additional appreciation to lower LTV.",
        "Consider recast or scheduled extra payments.",
      ];
    case "Cash-out":
      return [
        "Reduce the requested cash-out amount.",
        "Wait for appreciation to improve LTV.",
        "Consider a HELOC as an alternative for equity access.",
        "Extend term to soften payment impact.",
      ];
    case "Shorter term":
      return [
        "Try a 20-year instead of 15-year term.",
        "Refinance into 30-year and prepay principal monthly.",
        "Wait for a better rate/cost tradeoff.",
        "Review lender credits or lower-cost options.",
      ];
    case "ARM to Fixed stability":
      return [
        "Select a longer fixed term to ease payment jump.",
        "Use partial points or credits to balance payment.",
        "Wait for rate improvement while monitoring ARM adjustments.",
        "Model hybrid ARM options before locking fixed.",
      ];
    default:
      return [];
  }
}

function evaluateDecision(form: FormState): DecisionResult {
  const reasons: string[] = [];
  const workarounds: string[] = [];
  const warnings: string[] = [];

  const baseLoanAmount =
    form.currentBalance +
    (form.rollCostsIntoLoan ? form.estimatedClosingCosts : 0);
  const cashOutAmount =
    form.goal === "Cash-out" ? Math.max(0, form.cashOutAmount ?? 0) : 0;
  const newLoanAmount =
    form.goal === "Cash-out" ? baseLoanAmount + cashOutAmount : baseLoanAmount;

  const currentPI = calculateMonthlyPI(
    form.currentBalance,
    form.currentRateAnnualPct,
    form.yearsRemaining
  );
  const currentTotal = currentPI + form.monthlyPMI;
  const newPI = calculateMonthlyPI(
    newLoanAmount,
    form.newRateAnnualPct,
    form.newTermYears
  );
  const newTotal = newPI;
  const ltv =
    form.estimatedHomeValue > 0
      ? (form.goal === "Cash-out" ? newLoanAmount : form.currentBalance) /
        form.estimatedHomeValue
      : null;

  const monthlySavings = currentTotal - newTotal;
  const breakevenMonths =
    monthlySavings > 0 ? form.estimatedClosingCosts / monthlySavings : null;

  const invalid =
    form.estimatedHomeValue <= 0 ||
    form.currentBalance <= 0 ||
    form.yearsRemaining <= 0 ||
    form.newTermYears <= 0 ||
    form.currentRateAnnualPct <= 0 ||
    form.newRateAnnualPct <= 0;

  if (invalid || !Number.isFinite(currentTotal) || !Number.isFinite(newTotal)) {
    reasons.push("Missing or invalid required values.");
    reasons.push("Provide positive home value, balances, rates, and terms.");
    workarounds.push(
      "Verify payoff balance, estimated value, and rate assumptions."
    );
    workarounds.push("Confirm term length and re-run with complete inputs.");
    return {
      decision: "NO",
      reasons: reasons.slice(0, 4),
      workarounds: workarounds.slice(0, 5),
      warnings,
      metrics: {
        currentTotal: null,
        newTotal: null,
        monthlySavings: null,
        breakevenMonths: null,
        ltv,
      },
    };
  }

  if (form.goal === "Remove PMI" && ltv !== null && ltv > 0.8) {
    warnings.push("LTV above 80% may keep PMI on the new loan.");
  }

  let decision: "YES" | "NO" = "YES";

  switch (form.goal) {
    case "Lower monthly payment": {
      if (monthlySavings <= 0) {
        decision = "NO";
        reasons.push("New payment does not reduce monthly spend.");
      } else {
        reasons.push(`Projected savings of ${formatCurrency(monthlySavings)}.`);
      }

      if (breakevenMonths !== null) {
        reasons.push(`Breakeven in ~${breakevenMonths.toFixed(1)} months.`);
        if (breakevenMonths > 60) {
          decision = "NO";
          reasons.push("Breakeven exceeds 5 years for a payment-driven goal.");
        }
      }

      const qualifies =
        monthlySavings >= 100 &&
        breakevenMonths !== null &&
        breakevenMonths <= 36 &&
        form.yearsExpectToKeep * 12 >= breakevenMonths;

      if (qualifies) {
        reasons.push("Meets $100+ savings and acceptable breakeven.");
      } else if (decision !== "NO") {
        decision = "NO";
        reasons.push("Savings or breakeven does not meet target thresholds.");
      }
      if (decision === "NO") {
        workarounds.push(...buildWorkarounds(form.goal));
      }
      break;
    }

    case "Remove PMI": {
      const hasPMI = form.monthlyPMI > 0;
      const ltvOK = ltv !== null && ltv <= 0.8;
      if (hasPMI && ltvOK) {
        decision = "YES";
        reasons.push("PMI present and LTV at/under 80%.");
        reasons.push("Refi can eliminate monthly PMI line item.");
      } else {
        decision = "NO";
        if (!hasPMI) {
          reasons.push("Current loan shows no PMI to remove.");
        }
        if (!ltvOK) {
          reasons.push("LTV above 80% keeps PMI in place.");
        }
        if (reasons.length < 2) {
          reasons.push("Goal conditions not satisfied.");
        }
        workarounds.push(...buildWorkarounds(form.goal));
      }
      break;
    }

    case "Cash-out": {
      const ltvOK = ltv !== null && ltv <= 0.8;
      const paymentOK =
        newTotal <= currentTotal + 300 || !!form.clientAcceptsHigherPayment;

      if (ltvOK && paymentOK) {
        decision = "YES";
        reasons.push("New LTV within cash-out tolerance.");
        reasons.push(
          paymentOK
            ? "Payment change within acceptable range or approved by advisor."
            : "Advisor approval recorded for higher payment."
        );
      } else {
        decision = "NO";
        if (!ltvOK) {
          reasons.push("Cash-out amount drives LTV above 80% cap.");
        }
        if (!paymentOK) {
          reasons.push(
            "Payment increase exceeds $300 and client has not approved."
          );
        }
        workarounds.push(...buildWorkarounds(form.goal));
      }
      break;
    }

    case "Shorter term": {
      const termShorter = form.newTermYears < form.yearsRemaining;
      const hasCap =
        form.maxAffordableMonthlyIncrease !== undefined &&
        form.maxAffordableMonthlyIncrease !== null;
      const allowedTotal = hasCap
        ? currentTotal + (form.maxAffordableMonthlyIncrease ?? 0)
        : currentTotal;
      const affordable = newTotal <= allowedTotal;

      if (termShorter && (affordable || (hasCap && affordable))) {
        decision = "YES";
        reasons.push("Term shortens relative to remaining years.");
        reasons.push(
          hasCap
            ? "Payment fits within stated affordability buffer."
            : "Payment does not exceed current level."
        );
      } else {
        decision = "NO";
        if (!termShorter) {
          reasons.push("Selected term is not shorter than remaining term.");
        }
        if (!affordable) {
          reasons.push(
            hasCap
              ? "Payment exceeds the stated affordability buffer."
              : "Need advisor confirmation on higher payment for shorter term."
          );
        }
        workarounds.push(...buildWorkarounds(form.goal));
      }
      break;
    }

    case "ARM to Fixed stability": {
      const stabilityOk =
        newTotal <= currentTotal + 200 || !!form.clientPrioritizesStability;
      if (form.currentLoanIsARM && stabilityOk) {
        decision = "YES";
        reasons.push("Current loan is ARM; fixed improves stability.");
        reasons.push(
          stabilityOk
            ? "Payment impact within $200 or client prioritizes stability."
            : "Advisor approved stability priority."
        );
      } else {
        decision = "NO";
        if (!form.currentLoanIsARM) {
          reasons.push("Current loan not marked as ARM.");
        }
        if (!stabilityOk) {
          reasons.push(
            "Payment increase beyond comfort range without stability approval."
          );
        }
        workarounds.push(...buildWorkarounds(form.goal));
      }
      break;
    }
    default:
      decision = "NO";
      reasons.push("Goal not recognized.");
      workarounds.push("Re-select a valid goal and re-run.");
  }

  if (reasons.length < 2) {
    reasons.push("Advisor scenario reviewed against goal criteria.");
  }

  return {
    decision,
    reasons: reasons.slice(0, 4),
    workarounds: decision === "NO" ? workarounds.slice(0, 5) : [],
    warnings,
    metrics: {
      currentTotal,
      newTotal,
      monthlySavings,
      breakevenMonths,
      ltv,
    },
  };
}

export default function Home() {
  const [form, setForm] = useState<FormState>(initialForm);

  const result = useMemo(() => evaluateDecision(form), [form]);

  const optionalNumberFields: (keyof FormState)[] = [
    "cashOutAmount",
    "maxAffordableMonthlyIncrease",
  ];

  const handleNumberChange =
    (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const parsed = raw === "" ? 0 : parseNumber(raw);
      const shouldClear =
        optionalNumberFields.includes(field) && (raw === "" || raw === undefined);
      setForm((prev) => ({
        ...prev,
        [field]: shouldClear ? undefined : parsed,
      }));
    };

  const handleSelectChange =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const value = event.target.value;
      if (field === "goal") {
        setForm((prev) => ({ ...prev, goal: value as Goal }));
      } else if (field === "loanType") {
        setForm((prev) => ({ ...prev, loanType: value as LoanType }));
      } else if (field === "creditScoreBand") {
        setForm((prev) => ({ ...prev, creditScoreBand: value as CreditBand }));
      } else if (field === "newTermYears") {
        setForm((prev) => ({
          ...prev,
          newTermYears: Number(value) as FormState["newTermYears"],
        }));
      }
    };

  const resetForm = () => setForm(initialForm);
  const loadSample = () => setForm(sampleForm);

  return (
    <main className="px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col gap-4 rounded-3xl bg-white/80 p-6 shadow-soft backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
              Advisor Portal
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-guru-ink">
              RefiGuru — Refinance Screener
            </h1>
            <p className="mt-1 text-slate-600">
              Goal-driven decision engine with quick reasons and practical
              workarounds.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={loadSample}
              className="rounded-full bg-guru-mint px-4 py-2 text-sm font-semibold text-white shadow hover:brightness-110"
            >
              Fill Sample Data
            </button>
            <button
              onClick={resetForm}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-guru-ink shadow-sm hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 space-y-4">
            <FormSection title="Client Goal">
              <SelectField
                label="Goal"
                value={form.goal}
                onChange={handleSelectChange("goal")}
                options={goalOptions}
              />
            </FormSection>

            <FormSection title="Current Loan">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Current Balance"
                  value={form.currentBalance}
                  suffix="$"
                  onChange={handleNumberChange("currentBalance")}
                />
                <NumberField
                  label="Current Rate (Annual %)"
                  value={form.currentRateAnnualPct}
                  onChange={handleNumberChange("currentRateAnnualPct")}
                />
                <NumberField
                  label="Years Remaining"
                  value={form.yearsRemaining}
                  onChange={handleNumberChange("yearsRemaining")}
                />
                <SelectField
                  label="Loan Type"
                  value={form.loanType}
                  onChange={handleSelectChange("loanType")}
                  options={loanTypes}
                />
                <NumberField
                  label="Monthly PMI"
                  value={form.monthlyPMI}
                  suffix="$"
                  onChange={handleNumberChange("monthlyPMI")}
                />
              </div>
              {form.goal === "ARM to Fixed stability" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <CheckboxField
                    label="Current loan is ARM"
                    checked={!!form.currentLoanIsARM}
                    onChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        currentLoanIsARM: checked,
                      }))
                    }
                  />
                  <CheckboxField
                    label="Client prioritizes stability"
                    checked={!!form.clientPrioritizesStability}
                    onChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        clientPrioritizesStability: checked,
                      }))
                    }
                  />
                </div>
              )}
            </FormSection>

            <FormSection title="Property">
              <NumberField
                label="Estimated Home Value"
                value={form.estimatedHomeValue}
                suffix="$"
                onChange={handleNumberChange("estimatedHomeValue")}
              />
            </FormSection>

            <FormSection title="Borrower">
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Credit Score Band"
                  value={form.creditScoreBand}
                  onChange={handleSelectChange("creditScoreBand")}
                  options={creditBands}
                />
                <NumberField
                  label="Years Expect to Keep Mortgage"
                  value={form.yearsExpectToKeep}
                  onChange={handleNumberChange("yearsExpectToKeep")}
                />
              </div>
            </FormSection>

            <FormSection title="New Loan Assumptions">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="New Rate (Annual %)"
                  value={form.newRateAnnualPct}
                  onChange={handleNumberChange("newRateAnnualPct")}
                />
                <SelectField
                  label="New Term (Years)"
                  value={form.newTermYears}
                  onChange={handleSelectChange("newTermYears")}
                  options={[30, 20, 15]}
                />
                <NumberField
                  label="Estimated Closing Costs"
                  value={form.estimatedClosingCosts}
                  suffix="$"
                  onChange={handleNumberChange("estimatedClosingCosts")}
                />
                <CheckboxField
                  label="Roll costs into new loan"
                  checked={form.rollCostsIntoLoan}
                  onChange={(checked) =>
                    setForm((prev) => ({ ...prev, rollCostsIntoLoan: checked }))
                  }
                />
              </div>

              {form.goal === "Cash-out" && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <NumberField
                    label="Cash-out Amount"
                    value={form.cashOutAmount ?? 0}
                    suffix="$"
                    onChange={handleNumberChange("cashOutAmount")}
                  />
                  <CheckboxField
                    label="Client accepts higher payment"
                    checked={!!form.clientAcceptsHigherPayment}
                    onChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        clientAcceptsHigherPayment: checked,
                      }))
                    }
                  />
                </div>
              )}

              {form.goal === "Shorter term" && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <NumberField
                    label="Max affordable monthly increase (optional)"
                    value={form.maxAffordableMonthlyIncrease ?? 0}
                    suffix="$"
                    onChange={handleNumberChange("maxAffordableMonthlyIncrease")}
                  />
                </div>
              )}
            </FormSection>
          </section>

          <aside className="space-y-4">
            <DecisionCard result={result} />
            <MetricsCard result={result} />
            {result.warnings.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-800 shadow-soft">
                <p className="font-semibold">Warnings</p>
                <ul className="mt-2 space-y-1">
                  {result.warnings.map((warning) => (
                    <li key={warning} className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 rounded-full bg-amber-500" />
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-soft">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-guru-ink">{title}</h2>
        <span className="h-1 w-10 rounded-full bg-gradient-to-r from-guru-mint to-guru-gold" />
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: number | undefined;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  suffix?: string;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm focus-within:ring-2 focus-within:ring-guru-mint/50">
        {suffix === "$" && <span className="text-slate-400">$</span>}
        <input
          type="number"
          value={value ?? ""}
          onChange={onChange}
          className="w-full border-none bg-transparent text-base text-guru-ink outline-none focus:outline-none"
          step="any"
        />
        {suffix && suffix !== "$" && (
          <span className="text-slate-400">{suffix}</span>
        )}
      </div>
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: readonly T[] | T[];
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <select
        value={value}
        onChange={onChange}
        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-guru-ink shadow-sm outline-none focus:ring-2 focus:ring-guru-mint/50"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-guru-ink shadow-sm transition hover:border-guru-mint/50">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-guru-mint focus:ring-guru-mint"
      />
      <span>{label}</span>
    </label>
  );
}

function DecisionCard({ result }: { result: DecisionResult }) {
  const isYes = result.decision === "YES";
  return (
    <div className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-guru-ink">Decision</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
            isYes
              ? "bg-emerald-100 text-emerald-700"
              : "bg-rose-100 text-rose-700"
          }`}
        >
          {result.decision}
        </span>
      </div>

      <ul className="mt-4 space-y-2 text-sm text-slate-700">
        {result.reasons.map((reason) => (
          <li key={reason} className="flex items-start gap-2">
            <span
              className={`mt-1 h-2 w-2 rounded-full ${
                isYes ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            <span>{reason}</span>
          </li>
        ))}
      </ul>

      {result.decision === "NO" && result.workarounds.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Workarounds to discuss
          </p>
          <ul className="mt-2 space-y-1 text-sm text-slate-700">
            {result.workarounds.map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <span className="mt-1 h-2 w-2 rounded-full bg-slate-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function MetricsCard({ result }: { result: DecisionResult }) {
  const metrics = [
    { label: "Current monthly total", value: formatCurrency(result.metrics.currentTotal) },
    { label: "New monthly total", value: formatCurrency(result.metrics.newTotal) },
    {
      label: "Monthly savings",
      value: formatCurrency(result.metrics.monthlySavings),
    },
    {
      label: "Breakeven (months)",
      value: formatNumber(result.metrics.breakevenMonths),
    },
    {
      label: "LTV",
      value:
        result.metrics.ltv !== null && Number.isFinite(result.metrics.ltv)
          ? `${(result.metrics.ltv * 100).toFixed(1)}%`
          : "—",
    },
  ];

  return (
    <div className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-soft">
      <h2 className="text-lg font-semibold text-guru-ink">Snapshot Metrics</h2>
      <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2"
          >
            <dt className="text-xs uppercase tracking-wide text-slate-500">
              {metric.label}
            </dt>
            <dd className="mt-1 text-base font-semibold text-guru-ink">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
