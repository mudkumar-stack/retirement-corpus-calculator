/**
 * Required corpus calculations — SWR and Annuity methods.
 *
 * Both methods compute the base corpus needed, then apply
 * retirement buffer years and longevity buffer percentage.
 */

import type { RequiredCorpusMethodResult, RequiredCorpusResult } from './types';
import { pctToDecimal, presentValueAnnuity } from './utils';

/**
 * Compute required corpus using the Safe Withdrawal Rate method.
 *
 * Formula: base_corpus = annual_expense / SWR
 *
 * @param annualExpense - Annual expense at retirement (INR)
 * @param swrPct - Safe withdrawal rate (% p.a., e.g., 4)
 * @returns Base corpus before buffers
 */
export function requiredCorpusSWR(
  annualExpense: number,
  swrPct: number,
): number {
  const swr = pctToDecimal(swrPct);
  if (swr === 0) return Infinity;
  return annualExpense / swr;
}

/**
 * Compute required corpus using the Present Value of Real Annuity method.
 *
 * Formula:
 *   r_real = (1 + post_retirement_return) / (1 + weighted_inflation) - 1
 *   If r_real > 0: PV of annuity with real rate over retirement years
 *   If r_real ≤ 0: annual_expense × retirement_years (fallback)
 *
 * @param annualExpense - Annual expense at retirement (INR)
 * @param postRetirementReturnPct - Post-retirement nominal return (%, e.g., 8)
 * @param weightedInflation - Blended inflation rate as decimal (e.g., 0.066)
 * @param retirementYears - Number of years in retirement
 * @returns Base corpus before buffers
 */
export function requiredCorpusAnnuity(
  annualExpense: number,
  postRetirementReturnPct: number,
  weightedInflation: number,
  retirementYears: number,
): number {
  if (retirementYears === 0) return 0;

  const postReturn = pctToDecimal(postRetirementReturnPct);
  const realReturn = (1 + postReturn) / (1 + weightedInflation) - 1;

  if (realReturn > 0) {
    return presentValueAnnuity(annualExpense, realReturn, retirementYears);
  }

  // Fallback: real return is zero or negative
  return annualExpense * retirementYears;
}

/**
 * Apply buffer adjustments to a base corpus.
 *
 * Formula:
 *   buffer_amount = retirement_buffer_years × annual_expense
 *   total = base_corpus × (1 + longevity_buffer_pct/100) + buffer_amount
 *
 * @param baseCorpus - Corpus before buffers
 * @param annualExpense - Annual expense at retirement
 * @param bufferYears - Retirement buffer years
 * @param longevityBufferPct - Longevity buffer percentage (e.g., 10)
 * @returns Method result with buffer breakdown
 */
export function applyBuffers(
  baseCorpus: number,
  annualExpense: number,
  bufferYears: number,
  longevityBufferPct: number,
): RequiredCorpusMethodResult {
  const bufferYearsAmount = bufferYears * annualExpense;
  const longevityBuffer = pctToDecimal(longevityBufferPct);
  const longevityBufferAmount = baseCorpus * longevityBuffer;
  const total = baseCorpus + longevityBufferAmount + bufferYearsAmount;

  return {
    base_corpus: baseCorpus,
    buffer_years_amount: bufferYearsAmount,
    longevity_buffer_amount: longevityBufferAmount,
    total,
  };
}

/**
 * Compute required corpus using both methods with buffers applied.
 *
 * @param annualExpense - Annual expense at retirement
 * @param swrPct - Safe withdrawal rate (%)
 * @param postRetirementReturnPct - Post-retirement return (%)
 * @param weightedInflation - Blended inflation (decimal)
 * @param retirementAge - Target retirement age
 * @param lifeExpectancy - Life expectancy
 * @param bufferYears - Retirement buffer years
 * @param longevityBufferPct - Longevity buffer (%)
 * @returns Combined result for both methods
 */
export function computeRequiredCorpus(
  annualExpense: number,
  swrPct: number,
  postRetirementReturnPct: number,
  weightedInflation: number,
  retirementAge: number,
  lifeExpectancy: number,
  bufferYears: number,
  longevityBufferPct: number,
): RequiredCorpusResult {
  const retirementYears = lifeExpectancy - retirementAge;

  const baseSWR = requiredCorpusSWR(annualExpense, swrPct);
  const baseAnnuity = requiredCorpusAnnuity(
    annualExpense,
    postRetirementReturnPct,
    weightedInflation,
    retirementYears,
  );

  return {
    swr: applyBuffers(baseSWR, annualExpense, bufferYears, longevityBufferPct),
    annuity: applyBuffers(
      baseAnnuity,
      annualExpense,
      bufferYears,
      longevityBufferPct,
    ),
    annual_expense: annualExpense,
    retirement_years: retirementYears,
  };
}
