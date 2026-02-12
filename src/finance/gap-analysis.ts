/**
 * Gap analysis — computes the difference between required and projected corpus,
 * and provides actionable recommendations to close the gap.
 */

import type {
  RetirementInputs,
  GapAnalysisResult,
  GapRecommendations,
} from './types';
import { solveForMonthlySip, pctToDecimal } from './utils';
import { projectExpenses } from './expense';
import { computeRequiredCorpus } from './corpus-required';
import { computeProjectedCorpus } from './corpus-projected';

/**
 * Perform gap analysis between required and projected corpus.
 *
 * @param requiredCorpus - Required corpus amount (use the higher of SWR/annuity or caller's choice)
 * @param projectedCorpus - Projected corpus amount (nominal)
 * @param inputs - Complete retirement inputs (needed for recommendations)
 * @param weightedInflation - Blended inflation rate as decimal
 * @returns Gap analysis result with recommendations
 */
export function analyzeGap(
  requiredCorpus: number,
  projectedCorpus: number,
  inputs: RetirementInputs,
  weightedInflation: number,
): GapAnalysisResult {
  const gap = requiredCorpus - projectedCorpus;

  if (gap <= 0) {
    return {
      gap,
      is_surplus: true,
      recommendations: {
        additional_monthly_sip: null,
        required_step_up_pct: null,
        additional_retirement_years: null,
        expense_reduction_pct: null,
      },
    };
  }

  const nYears = inputs.target_retirement_age - inputs.current_age;
  const preReturn = pctToDecimal(inputs.pre_retirement_return);
  const stepUp = pctToDecimal(inputs.annual_step_up);

  const recommendations: GapRecommendations = {
    additional_monthly_sip: solveAdditionalSip(gap, preReturn, stepUp, nYears),
    required_step_up_pct: solveStepUp(
      inputs,
      requiredCorpus,
      weightedInflation,
    ),
    additional_retirement_years: solveAdditionalYears(
      inputs,
      weightedInflation,
    ),
    expense_reduction_pct: solveExpenseReduction(inputs),
  };

  return {
    gap,
    is_surplus: false,
    recommendations,
  };
}

/**
 * Solve for the additional monthly SIP needed to close the gap.
 * Uses the bisection-based payment solver from utils.
 */
function solveAdditionalSip(
  gap: number,
  preReturn: number,
  stepUp: number,
  years: number,
): number | null {
  return solveForMonthlySip(gap, preReturn, stepUp, years);
}

/**
 * Solve for the step-up % that closes the gap with the current SIP.
 * Binary search between current step-up and 50%.
 */
function solveStepUp(
  inputs: RetirementInputs,
  requiredCorpus: number,
  weightedInflation: number,
): number | null {
  const currentStepUp = pctToDecimal(inputs.annual_step_up);

  let low = currentStepUp;
  let high = 0.5; // Max 50%

  // Check if even 50% step-up is enough
  const maxProjected = computeProjectedCorpusWithStepUp(
    inputs,
    high,
    weightedInflation,
  );
  if (maxProjected < requiredCorpus) return null;

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const projected = computeProjectedCorpusWithStepUp(
      inputs,
      mid,
      weightedInflation,
    );

    if (Math.abs(projected - requiredCorpus) / requiredCorpus < 0.001) {
      return mid * 100; // Convert back to percentage
    }

    if (projected < requiredCorpus) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return ((low + high) / 2) * 100;
}

/**
 * Helper: compute projected corpus with a different step-up rate.
 */
function computeProjectedCorpusWithStepUp(
  inputs: RetirementInputs,
  stepUpDecimal: number,
  weightedInflation: number,
): number {
  const modified = { ...inputs, annual_step_up: stepUpDecimal * 100 };
  return computeProjectedCorpus(modified, weightedInflation).total_nominal;
}

/**
 * Solve for how many extra years of work close the gap.
 * Iterate from 1 to 20 additional years.
 */
function solveAdditionalYears(
  inputs: RetirementInputs,
  _weightedInflation: number,
): number | null {
  for (let extraYears = 1; extraYears <= 20; extraYears++) {
    const modifiedInputs = {
      ...inputs,
      target_retirement_age: inputs.target_retirement_age + extraYears,
    };

    // Recompute expense projection with more years
    const expenseResult = projectExpenses(
      modifiedInputs.monthly_current_expense,
      modifiedInputs.discretionary_ratio,
      modifiedInputs.general_inflation_rate,
      modifiedInputs.lifestyle_inflation_premium,
      modifiedInputs.target_retirement_age - modifiedInputs.current_age,
    );

    // Recompute required corpus
    const requiredResult = computeRequiredCorpus(
      expenseResult.annual_expense_at_retirement,
      modifiedInputs.safe_withdrawal_rate,
      modifiedInputs.post_retirement_return,
      expenseResult.weighted_inflation,
      modifiedInputs.target_retirement_age,
      modifiedInputs.life_expectancy,
      modifiedInputs.retirement_buffer_years,
      modifiedInputs.longevity_buffer_pct,
    );

    // Recompute projected corpus
    const projectedResult = computeProjectedCorpus(
      modifiedInputs,
      expenseResult.weighted_inflation,
    );

    // Use higher of SWR/annuity as target
    const required = Math.max(
      requiredResult.swr.total,
      requiredResult.annuity.total,
    );

    if (projectedResult.total_nominal >= required) {
      return extraYears;
    }
  }

  return null; // Not achievable within 20 extra years
}

/**
 * Solve for the % expense reduction that closes the gap.
 * Binary search between 0% and 50%.
 */
function solveExpenseReduction(inputs: RetirementInputs): number | null {
  let low = 0;
  let high = 0.5; // Max 50% reduction

  // Check if even 50% reduction is enough
  const maxReductionResult = computeWithExpenseReduction(inputs, high);
  if (maxReductionResult.gap > 0) return null;

  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const result = computeWithExpenseReduction(inputs, mid);

    if (Math.abs(result.gap) / Math.max(result.required, 1) < 0.001) {
      return mid * 100; // Convert to percentage
    }

    if (result.gap > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return ((low + high) / 2) * 100;
}

/**
 * Helper: compute gap with reduced expenses.
 */
function computeWithExpenseReduction(
  inputs: RetirementInputs,
  reductionDecimal: number,
): { gap: number; required: number } {
  const reducedExpense =
    inputs.monthly_current_expense * (1 - reductionDecimal);

  const expenseResult = projectExpenses(
    reducedExpense,
    inputs.discretionary_ratio,
    inputs.general_inflation_rate,
    inputs.lifestyle_inflation_premium,
    inputs.target_retirement_age - inputs.current_age,
  );

  const requiredResult = computeRequiredCorpus(
    expenseResult.annual_expense_at_retirement,
    inputs.safe_withdrawal_rate,
    inputs.post_retirement_return,
    expenseResult.weighted_inflation,
    inputs.target_retirement_age,
    inputs.life_expectancy,
    inputs.retirement_buffer_years,
    inputs.longevity_buffer_pct,
  );

  const projectedResult = computeProjectedCorpus(
    inputs,
    expenseResult.weighted_inflation,
  );

  const required = Math.max(
    requiredResult.swr.total,
    requiredResult.annuity.total,
  );

  return {
    gap: required - projectedResult.total_nominal,
    required,
  };
}
