/**
 * Expense projection at retirement.
 *
 * Separates monthly expense into discretionary and non-discretionary portions,
 * compounds each at its respective inflation rate, and returns annual figures.
 *
 * Non-discretionary inflates at: general_inflation_rate
 * Discretionary inflates at: general_inflation_rate + lifestyle_inflation_premium
 */

import type { ExpenseProjectionResult } from './types';
import { pctToDecimal } from './utils';

/**
 * Project expenses at retirement.
 *
 * @param monthlyExpense - Current monthly expense (INR)
 * @param discretionaryRatio - Fraction of expense that is discretionary (0–1)
 * @param generalInflationPct - General inflation rate (% p.a., e.g., 6)
 * @param lifestylePremiumPct - Lifestyle inflation premium (% p.a., e.g., 2)
 * @param yearsToRetirement - Number of years until retirement
 * @returns Expense projection result
 */
export function projectExpenses(
  monthlyExpense: number,
  discretionaryRatio: number,
  generalInflationPct: number,
  lifestylePremiumPct: number,
  yearsToRetirement: number,
): ExpenseProjectionResult {
  const generalInflation = pctToDecimal(generalInflationPct);
  const lifestylePremium = pctToDecimal(lifestylePremiumPct);

  const nonDiscMonthly = monthlyExpense * (1 - discretionaryRatio);
  const discMonthly = monthlyExpense * discretionaryRatio;

  // Compound each portion
  const nonDiscAtRetirement =
    nonDiscMonthly * Math.pow(1 + generalInflation, yearsToRetirement);
  const discAtRetirement =
    discMonthly *
    Math.pow(1 + generalInflation + lifestylePremium, yearsToRetirement);

  const totalAnnual = (nonDiscAtRetirement + discAtRetirement) * 12;

  // Weighted inflation rate (blended)
  const weightedInflation =
    generalInflation * (1 - discretionaryRatio) +
    (generalInflation + lifestylePremium) * discretionaryRatio;

  return {
    monthly_non_discretionary: nonDiscAtRetirement,
    monthly_discretionary: discAtRetirement,
    annual_expense_at_retirement: totalAnnual,
    weighted_inflation: weightedInflation,
  };
}
