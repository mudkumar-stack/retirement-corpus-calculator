/**
 * Calculation orchestration hook.
 *
 * Calls finance engine functions in sequence, stores the complete
 * result object in state, and yields to the browser between form
 * submission and calculation so the loading animation can render.
 */

import { useState, useCallback } from 'react';
import type {
  RetirementInputs,
  ExpenseProjectionResult,
  RequiredCorpusResult,
  ProjectedCorpusResult,
  GapAnalysisResult,
  YearProjectionEntry,
} from '@/finance/types';
import { projectExpenses } from '@/finance/expense';
import { computeRequiredCorpus } from '@/finance/corpus-required';
import { computeProjectedCorpus } from '@/finance/corpus-projected';
import { generateYearByYearProjection } from '@/finance/corpus-projected';
import { analyzeGap } from '@/finance/gap-analysis';

/** Complete calculation results bundle. */
export interface CalculationResults {
  expense: ExpenseProjectionResult;
  required: RequiredCorpusResult;
  projected: ProjectedCorpusResult;
  gap: GapAnalysisResult;
  yearByYear: YearProjectionEntry[];
}

/**
 * Run the full finance engine pipeline.
 * Pure function — no React state, easy to test.
 */
function runCalculation(inputs: RetirementInputs): CalculationResults {
  const nYears = inputs.target_retirement_age - inputs.current_age;

  // 1. Expense projection
  const expense = projectExpenses(
    inputs.monthly_current_expense,
    inputs.discretionary_ratio,
    inputs.general_inflation_rate,
    inputs.lifestyle_inflation_premium,
    nYears,
  );

  // 2. Required corpus (both methods)
  const required = computeRequiredCorpus(
    expense.annual_expense_at_retirement,
    inputs.safe_withdrawal_rate,
    inputs.post_retirement_return,
    expense.weighted_inflation,
    inputs.target_retirement_age,
    inputs.life_expectancy,
    inputs.retirement_buffer_years,
    inputs.longevity_buffer_pct,
  );

  // 3. Projected corpus
  const projected = computeProjectedCorpus(inputs, expense.weighted_inflation);

  // 4. Gap analysis (use the higher of SWR/annuity as the target)
  const requiredCorpusTarget = Math.max(
    required.swr.total,
    required.annuity.total,
  );
  const gap = analyzeGap(
    requiredCorpusTarget,
    projected.total_nominal,
    inputs,
    expense.weighted_inflation,
  );

  // 5. Year-by-year projection
  const yearByYear = generateYearByYearProjection(
    inputs,
    expense,
    projected.total_nominal,
  );

  return { expense, required, projected, gap, yearByYear };
}

/**
 * React hook that manages calculation state.
 *
 * Wraps the computation in a setTimeout(0) so the browser can
 * paint the loading state before the synchronous computation runs.
 */
export function useCalculation() {
  const [results, setResults] = useState<CalculationResults | null>(null);
  const [lastInputs, setLastInputs] = useState<RetirementInputs | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const calculate = useCallback((formData: RetirementInputs) => {
    setIsCalculating(true);

    // Yield to browser so the spinner/loading UI can render
    setTimeout(() => {
      const result = runCalculation(formData);
      setResults(result);
      setLastInputs(formData);
      setIsCalculating(false);
    }, 0);
  }, []);

  return { results, lastInputs, isCalculating, calculate };
}
