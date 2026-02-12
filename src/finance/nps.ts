/**
 * NPS (National Pension System) projection.
 *
 * Iterative year-by-year computation:
 *   Each year: add annual contribution, then compound at effective return.
 *   Full NPS balance treated as available corpus (MVP simplification).
 */

import type { NpsProjectionResult } from './types';
import { pctToDecimal } from './utils';

/**
 * Project NPS balance at retirement.
 *
 * @param currentBalance - Current NPS balance (INR)
 * @param annualContribution - Annual NPS contribution (INR)
 * @param expectedReturnPct - Expected return (% p.a., e.g., 10)
 * @param taxDragPct - Tax drag percentage (e.g., 10)
 * @param taxRegime - Tax regime ('old' | 'new' | 'none')
 * @param years - Number of years to project
 * @returns NPS projection result with final balance and year-by-year data
 */
export function projectNps(
  currentBalance: number,
  annualContribution: number,
  expectedReturnPct: number,
  taxDragPct: number,
  taxRegime: 'old' | 'new' | 'none',
  years: number,
): NpsProjectionResult {
  if (years <= 0) {
    return {
      final_balance: currentBalance,
      year_by_year: [{ year: 0, balance: currentBalance }],
    };
  }

  const nominalRate = pctToDecimal(expectedReturnPct);
  const effectiveRate =
    taxRegime !== 'none'
      ? nominalRate * (1 - pctToDecimal(taxDragPct))
      : nominalRate;

  let balance = currentBalance;
  const yearByYear: { year: number; balance: number }[] = [
    { year: 0, balance },
  ];

  for (let y = 1; y <= years; y++) {
    balance = (balance + annualContribution) * (1 + effectiveRate);
    yearByYear.push({ year: y, balance });
  }

  return {
    final_balance: balance,
    year_by_year: yearByYear,
  };
}
