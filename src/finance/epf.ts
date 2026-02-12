/**
 * EPF (Employee Provident Fund) accrual projection.
 *
 * Iterative year-by-year computation:
 *   Each year: add employee + employer contributions, then apply interest.
 *   Interest may be reduced by tax drag if tax regime is active.
 */

import type { EpfProjectionResult } from './types';
import { pctToDecimal } from './utils';

/**
 * Project EPF balance at retirement.
 *
 * @param currentBalance - Current EPF balance (INR)
 * @param annualBasic - Annual basic salary (INR)
 * @param employeePct - Employee contribution as % of basic (e.g., 12)
 * @param employerPct - Employer contribution as % of basic (e.g., 12)
 * @param interestRatePct - EPF interest rate (% p.a., e.g., 8.15)
 * @param taxDragPct - Tax drag percentage (e.g., 10)
 * @param taxRegime - Tax regime ('old' | 'new' | 'none')
 * @param years - Number of years to project
 * @returns EPF projection result with final balance and year-by-year data
 */
export function projectEpf(
  currentBalance: number,
  annualBasic: number,
  employeePct: number,
  employerPct: number,
  interestRatePct: number,
  taxDragPct: number,
  taxRegime: 'old' | 'new' | 'none',
  years: number,
): EpfProjectionResult {
  if (years <= 0) {
    return {
      final_balance: currentBalance,
      year_by_year: [{ year: 0, balance: currentBalance }],
    };
  }

  const employeeContribution = annualBasic * pctToDecimal(employeePct);
  const employerContribution = annualBasic * pctToDecimal(employerPct);
  const nominalRate = pctToDecimal(interestRatePct);
  const effectiveRate =
    taxRegime !== 'none'
      ? nominalRate * (1 - pctToDecimal(taxDragPct))
      : nominalRate;

  let balance = currentBalance;
  const yearByYear: { year: number; balance: number }[] = [
    { year: 0, balance },
  ];

  for (let y = 1; y <= years; y++) {
    balance =
      (balance + employeeContribution + employerContribution) *
      (1 + effectiveRate);
    yearByYear.push({ year: y, balance });
  }

  return {
    final_balance: balance,
    year_by_year: yearByYear,
  };
}
