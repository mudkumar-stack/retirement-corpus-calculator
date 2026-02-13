/**
 * Projected corpus at retirement — orchestrator module.
 *
 * Calls sub-projections for each source (current corpus, SIP, EPF, NPS, inflows)
 * and aggregates into a total with both nominal and real values.
 *
 * Also generates year-by-year projections for the entire lifetime
 * (accumulation phase + drawdown phase).
 */

import type {
  RetirementInputs,
  ProjectedCorpusResult,
  YearProjectionEntry,
  ExpenseProjectionResult,
} from './types';
import {
  futureValue,
  sipFutureValue,
  futureValueAnnuity,
  pctToDecimal,
} from './utils';
import { projectEpf } from './epf';
import { projectNps } from './nps';

/**
 * Compute the total projected corpus at retirement.
 *
 * @param inputs - Complete retirement inputs
 * @param weightedInflation - Blended inflation rate as decimal (from expense projection)
 * @returns Projected corpus result with per-source breakdown
 */
export function computeProjectedCorpus(
  inputs: RetirementInputs,
  weightedInflation: number,
): ProjectedCorpusResult {
  const nYears = inputs.target_retirement_age - inputs.current_age;
  const preReturn = pctToDecimal(inputs.pre_retirement_return);
  const stepUp = pctToDecimal(inputs.annual_step_up);

  // 1. FV of current corpus
  const fvCurrentCorpus = futureValue(inputs.current_corpus, preReturn, nYears);

  // 2. FV of SIP with step-up
  const fvSip = sipFutureValue(inputs.monthly_sip, preReturn, stepUp, nYears);

  // 3. EPF balance at retirement
  let epfBalance = 0;
  if (inputs.epf_enabled) {
    const epfResult = projectEpf(
      inputs.epf_current_balance,
      inputs.annual_basic,
      inputs.employee_pct_of_basic,
      inputs.employer_pct_of_basic,
      inputs.epf_interest_rate,
      inputs.tax_drag_pct,
      inputs.tax_regime,
      nYears,
    );
    epfBalance = epfResult.final_balance;
  }

  // 4. NPS balance at retirement
  let npsBalance = 0;
  if (inputs.nps_enabled) {
    const npsResult = projectNps(
      inputs.nps_current_balance,
      inputs.nps_annual_contribution,
      inputs.nps_expected_return,
      inputs.tax_drag_pct,
      inputs.tax_regime,
      nYears,
    );
    npsBalance = npsResult.final_balance;
  }

  // 5. FV of one-time inflows
  let fvOneTimeInflows = 0;
  for (const inflow of inputs.one_time_inflows) {
    if (inflow.year_from_now <= nYears) {
      const remainingYears = nYears - inflow.year_from_now;
      fvOneTimeInflows += futureValue(
        inflow.amount,
        preReturn,
        remainingYears,
      );
    }
  }

  // 6. Total nominal
  const totalNominal =
    fvCurrentCorpus + fvSip + epfBalance + npsBalance + fvOneTimeInflows;

  // 7. Deflate to real value
  const totalReal =
    totalNominal / Math.pow(1 + weightedInflation, nYears);

  return {
    fv_current_corpus: fvCurrentCorpus,
    fv_sip: fvSip,
    epf_balance: epfBalance,
    nps_balance: npsBalance,
    fv_one_time_inflows: fvOneTimeInflows,
    total_nominal: totalNominal,
    total_real: totalReal,
  };
}

/**
 * Generate year-by-year projection from current age to life expectancy.
 *
 * Accumulation phase (current age → retirement): builds corpus from each source.
 * Drawdown phase (retirement → life expectancy): withdraws expenses, applies returns.
 *
 * @param inputs - Complete retirement inputs
 * @param expenseResult - Expense projection result
 * @param projectedCorpus - Total projected corpus at retirement (nominal)
 * @returns Array of year projection entries
 */
export function generateYearByYearProjection(
  inputs: RetirementInputs,
  expenseResult: ExpenseProjectionResult,
  projectedCorpus: number,
): YearProjectionEntry[] {
  const entries: YearProjectionEntry[] = [];
  const nYears = inputs.target_retirement_age - inputs.current_age;
  const preReturn = pctToDecimal(inputs.pre_retirement_return);
  const postReturn = pctToDecimal(inputs.post_retirement_return);
  const stepUp = pctToDecimal(inputs.annual_step_up);
  const weightedInflation = expenseResult.weighted_inflation;
  const monthlyRate = preReturn / 12;

  // ── Accumulation Phase ────────────────────────────────────

  // Track running balances per source
  let currentCorpusFV = inputs.current_corpus;
  let sipCumulative = 0;
  let epfCumulative = inputs.epf_enabled ? inputs.epf_current_balance : 0;
  let npsCumulative = inputs.nps_enabled ? inputs.nps_current_balance : 0;
  let inflowsCumulative = 0;

  // EPF/NPS effective rates
  const epfNominal = pctToDecimal(inputs.epf_interest_rate);
  const npsNominal = pctToDecimal(inputs.nps_expected_return);
  const taxDrag = pctToDecimal(inputs.tax_drag_pct);
  const epfEffective =
    inputs.tax_regime !== 'none' ? epfNominal * (1 - taxDrag) : epfNominal;
  const npsEffective =
    inputs.tax_regime !== 'none' ? npsNominal * (1 - taxDrag) : npsNominal;

  const epfEmployeeContrib =
    inputs.annual_basic * pctToDecimal(inputs.employee_pct_of_basic);
  const epfEmployerContrib =
    inputs.annual_basic * pctToDecimal(inputs.employer_pct_of_basic);

  // Year 0 entry (current state)
  const totalYear0 =
    currentCorpusFV + sipCumulative + epfCumulative + npsCumulative;
  entries.push({
    year: 0,
    age: inputs.current_age,
    phase: 'accumulation',
    corpus_nominal: totalYear0,
    corpus_real: totalYear0,
    breakdown: {
      current_corpus_fv: currentCorpusFV,
      sip_cumulative: 0,
      epf_cumulative: epfCumulative,
      nps_cumulative: npsCumulative,
      inflows_cumulative: 0,
    },
    corpus_depleted: false,
  });

  for (let y = 1; y <= nYears; y++) {
    // Current corpus grows
    currentCorpusFV = currentCorpusFV * (1 + preReturn);

    // SIP contribution for this year
    const sipThisYear = inputs.monthly_sip * Math.pow(1 + stepUp, y - 1);
    const fvYearPayments = futureValueAnnuity(sipThisYear, monthlyRate, 12);
    sipCumulative = sipCumulative * (1 + preReturn) + fvYearPayments;

    // EPF
    if (inputs.epf_enabled) {
      epfCumulative =
        (epfCumulative + epfEmployeeContrib + epfEmployerContrib) *
        (1 + epfEffective);
    }

    // NPS
    if (inputs.nps_enabled) {
      npsCumulative =
        (npsCumulative + inputs.nps_annual_contribution) * (1 + npsEffective);
    }

    // One-time inflows arriving this year
    for (const inflow of inputs.one_time_inflows) {
      if (inflow.year_from_now === y) {
        inflowsCumulative += inflow.amount;
      }
    }
    // Compound existing inflows
    if (inflowsCumulative > 0 || y > 0) {
      // All previously accumulated inflows grow
      inflowsCumulative =
        y === 1 && inputs.one_time_inflows.some((i) => i.year_from_now === 1)
          ? inflowsCumulative // Just added, no growth for the first year they arrive
          : inflowsCumulative * (1 + preReturn);

      // Handle inflows that arrived this year — need special treatment
      // Actually, let's simplify: inflows are added, then everything grows
      // Re-implement properly:
    }

    // Simplified inflow tracking: compute FV of each inflow from its injection year
    let inflowsTotal = 0;
    for (const inflow of inputs.one_time_inflows) {
      if (inflow.year_from_now <= y) {
        const yearsGrown = y - inflow.year_from_now;
        inflowsTotal += futureValue(inflow.amount, preReturn, yearsGrown);
      }
    }
    inflowsCumulative = inflowsTotal;

    const totalNominal =
      currentCorpusFV +
      sipCumulative +
      epfCumulative +
      npsCumulative +
      inflowsCumulative;
    const totalReal =
      totalNominal / Math.pow(1 + weightedInflation, y);

    entries.push({
      year: y,
      age: inputs.current_age + y,
      phase: 'accumulation',
      corpus_nominal: totalNominal,
      corpus_real: totalReal,
      breakdown: {
        current_corpus_fv: currentCorpusFV,
        sip_cumulative: sipCumulative,
        epf_cumulative: epfCumulative,
        nps_cumulative: npsCumulative,
        inflows_cumulative: inflowsCumulative,
      },
      corpus_depleted: false,
    });
  }

  // ── Drawdown Phase ────────────────────────────────────────

  let corpus = projectedCorpus;
  let annualExpense = expenseResult.annual_expense_at_retirement;
  const retirementYears = inputs.life_expectancy - inputs.target_retirement_age;

  for (let y = 1; y <= retirementYears; y++) {
    const yearIndex = nYears + y;
    const age = inputs.target_retirement_age + y;

    // Compute return earned on remaining corpus
    const returnEarned = corpus > 0 ? corpus * postReturn : 0;

    // Grow corpus by post-retirement return
    corpus = corpus + returnEarned;

    // Withdraw expenses (inflation-adjusted each year)
    if (y > 1) {
      annualExpense = annualExpense * (1 + weightedInflation);
    }

    const withdrawn = Math.min(annualExpense, Math.max(0, corpus));
    corpus = corpus - withdrawn;

    const isDepleted = corpus <= 0;
    if (isDepleted) corpus = 0;

    const totalReal =
      corpus / Math.pow(1 + weightedInflation, yearIndex);

    entries.push({
      year: yearIndex,
      age,
      phase: 'drawdown',
      corpus_nominal: corpus,
      corpus_real: totalReal,
      breakdown: {
        current_corpus_fv: 0,
        sip_cumulative: 0,
        epf_cumulative: 0,
        nps_cumulative: 0,
        inflows_cumulative: 0,
      },
      annual_expense_withdrawn: withdrawn,
      return_earned: returnEarned,
      corpus_depleted: isDepleted,
    });
  }

  return entries;
}
