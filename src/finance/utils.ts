/**
 * Foundational financial math functions.
 * All rates are decimals (e.g., 0.06 for 6%).
 * All functions are pure — no side effects.
 */

/**
 * Future Value of a lump sum.
 *
 * Formula: FV = PV × (1 + r)^n
 *
 * @param presentValue - Current value (PV)
 * @param annualRate - Annual interest rate as decimal (e.g., 0.12)
 * @param years - Number of years
 * @returns Future value
 */
export function futureValue(
  presentValue: number,
  annualRate: number,
  years: number,
): number {
  if (years === 0) return presentValue;
  if (annualRate === 0) return presentValue;
  return presentValue * Math.pow(1 + annualRate, years);
}

/**
 * Future Value of an ordinary annuity (level periodic payments).
 *
 * Formula: FV = PMT × [(1 + r)^n - 1] / r
 *
 * @param payment - Periodic payment amount
 * @param ratePerPeriod - Interest rate per period as decimal
 * @param periods - Total number of periods
 * @returns Future value of the annuity
 */
export function futureValueAnnuity(
  payment: number,
  ratePerPeriod: number,
  periods: number,
): number {
  if (periods === 0) return 0;
  if (ratePerPeriod === 0) return payment * periods;
  return payment * (Math.pow(1 + ratePerPeriod, periods) - 1) / ratePerPeriod;
}

/**
 * Future Value of a SIP (Systematic Investment Plan) with annual step-up.
 *
 * For each year y (0 to n-1):
 *   monthly_sip_y = baseMonthlySip × (1 + annualStepUp)^y
 *   FV of 12 monthly payments at monthly rate = annualRate/12
 *   Compound forward for (n - y - 1) remaining years
 *
 * @param baseMonthlySip - Starting monthly SIP amount
 * @param annualRate - Pre-retirement annual return as decimal
 * @param annualStepUp - Annual step-up rate as decimal (e.g., 0.10 for 10%)
 * @param years - Number of years
 * @returns Total future value of all SIP contributions
 */
export function sipFutureValue(
  baseMonthlySip: number,
  annualRate: number,
  annualStepUp: number,
  years: number,
): number {
  if (years === 0 || baseMonthlySip === 0) return 0;

  const monthlyRate = annualRate / 12;
  let total = 0;

  for (let y = 0; y < years; y++) {
    const sipThisYear = baseMonthlySip * Math.pow(1 + annualStepUp, y);

    // FV of 12 monthly payments made during year y, valued at end of year y
    const fvOfYearPayments = futureValueAnnuity(sipThisYear, monthlyRate, 12);

    // Compound this forward for remaining (years - y - 1) full years
    const remainingYears = years - y - 1;
    const fvCompounded = futureValue(fvOfYearPayments, annualRate, remainingYears);

    total += fvCompounded;
  }

  return total;
}

/**
 * Future Value of a SIP with step-up using growing annuity closed-form approximation.
 * Used for cross-validation against the iterative method.
 *
 * This treats annual contributions as a growing annuity where:
 *   Annual contribution in year y = 12 × baseMonthlySip × (1 + stepUp)^y
 *   Each year's contribution grows at stepUp rate and compounds at annualRate.
 *
 * Growing annuity FV = C × [(1+r)^n - (1+g)^n] / (r - g)  when r ≠ g
 *                     = C × n × (1+r)^(n-1)                when r = g
 *
 * Note: This is an approximation because it treats contributions as annual lump sums
 * rather than monthly. The iterative method is more precise.
 *
 * @param baseMonthlySip - Starting monthly SIP
 * @param annualRate - Annual return as decimal
 * @param annualStepUp - Annual step-up as decimal
 * @param years - Number of years
 * @returns Approximate FV using growing annuity formula
 */
export function sipFutureValueClosedForm(
  baseMonthlySip: number,
  annualRate: number,
  annualStepUp: number,
  years: number,
): number {
  if (years === 0 || baseMonthlySip === 0) return 0;

  // Compute the effective annual contribution for year 0
  // = FV of 12 monthly payments at monthly rate
  const monthlyRate = annualRate / 12;
  const annualContribution = futureValueAnnuity(baseMonthlySip, monthlyRate, 12);

  const r = annualRate;
  const g = annualStepUp;

  if (Math.abs(r - g) < 1e-10) {
    // r ≈ g: special case
    return annualContribution * years * Math.pow(1 + r, years - 1);
  }

  return (
    annualContribution *
    (Math.pow(1 + r, years) - Math.pow(1 + g, years)) /
    (r - g)
  );
}

/**
 * Present Value of an ordinary annuity.
 *
 * Formula: PV = PMT × [1 - (1 + r)^(-n)] / r
 *
 * @param payment - Periodic payment amount
 * @param ratePerPeriod - Discount rate per period as decimal
 * @param periods - Number of periods
 * @returns Present value of the annuity
 */
export function presentValueAnnuity(
  payment: number,
  ratePerPeriod: number,
  periods: number,
): number {
  if (periods === 0) return 0;
  if (ratePerPeriod === 0) return payment * periods;
  return (
    payment * (1 - Math.pow(1 + ratePerPeriod, -periods)) / ratePerPeriod
  );
}

/**
 * Solve for the starting monthly SIP amount that produces a target FV,
 * given annual return, step-up rate, and years.
 *
 * Uses bisection search since sipFutureValue is monotonically increasing with SIP.
 *
 * @param targetFV - Desired future value
 * @param annualRate - Pre-retirement annual return as decimal
 * @param annualStepUp - Annual step-up rate as decimal
 * @param years - Number of years
 * @param tolerance - Acceptable error margin (default: 1 INR)
 * @param maxIterations - Maximum bisection iterations (default: 100)
 * @returns Starting monthly SIP required, or null if not solvable
 */
export function solveForMonthlySip(
  targetFV: number,
  annualRate: number,
  annualStepUp: number,
  years: number,
  tolerance: number = 1,
  maxIterations: number = 100,
): number | null {
  if (targetFV <= 0 || years <= 0) return 0;

  let low = 0;
  let high = targetFV; // Safe upper bound

  for (let i = 0; i < maxIterations; i++) {
    const mid = (low + high) / 2;
    const fv = sipFutureValue(mid, annualRate, annualStepUp, years);

    if (Math.abs(fv - targetFV) < tolerance) {
      return mid;
    }

    if (fv < targetFV) {
      low = mid;
    } else {
      high = mid;
    }
  }

  // Return best estimate after max iterations
  return (low + high) / 2;
}

/**
 * Convert a percentage value (e.g., 6) to a decimal (e.g., 0.06).
 *
 * @param pct - Percentage value
 * @returns Decimal representation
 */
export function pctToDecimal(pct: number): number {
  return pct / 100;
}
