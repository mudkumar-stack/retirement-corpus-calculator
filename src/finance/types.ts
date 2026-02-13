/**
 * Complete input model for the Retirement Corpus Calculator.
 * Matches Section 4 of the design doc.
 * All percentage values are stored as whole numbers (e.g., 6 means 6%).
 * Conversion to decimals (0.06) happens at the calculation boundary.
 */
export interface RetirementInputs {
  // Demographics
  current_age: number;
  target_retirement_age: number;
  life_expectancy: number;

  // Inflation & Expenses
  monthly_current_expense: number;
  discretionary_ratio: number; // 0–1 (already a fraction)
  general_inflation_rate: number; // % p.a.
  lifestyle_inflation_premium: number; // % p.a.

  // Returns & Risk
  pre_retirement_return: number; // % p.a. nominal
  post_retirement_return: number; // % p.a. nominal
  safe_withdrawal_rate: number; // % p.a.

  // Contributions
  current_corpus: number; // INR
  monthly_sip: number; // INR
  annual_step_up: number; // %
  one_time_inflows: OneTimeInflow[];

  // EPF
  epf_enabled: boolean;
  epf_current_balance: number;
  employee_pct_of_basic: number; // %
  employer_pct_of_basic: number; // %
  annual_basic: number; // INR
  epf_interest_rate: number; // % p.a.

  // NPS
  nps_enabled: boolean;
  nps_current_balance: number;
  nps_annual_contribution: number;
  nps_expected_return: number; // % p.a.

  // Tax
  tax_regime: 'old' | 'new' | 'none';
  tax_drag_pct: number; // %

  // Buffers
  retirement_buffer_years: number;
  longevity_buffer_pct: number; // %
}

export interface OneTimeInflow {
  year_from_now: number;
  amount: number;
}

// ─── Output Types ──────────────────────────────────────────────

/**
 * Result of expense projection at retirement.
 */
export interface ExpenseProjectionResult {
  /** Monthly non-discretionary expense at retirement (nominal) */
  monthly_non_discretionary: number;
  /** Monthly discretionary expense at retirement (nominal) */
  monthly_discretionary: number;
  /** Total annual expense at retirement (nominal) */
  annual_expense_at_retirement: number;
  /** Blended weighted inflation rate (decimal, e.g., 0.066) */
  weighted_inflation: number;
}

/**
 * Result of required corpus calculation for one method.
 */
export interface RequiredCorpusMethodResult {
  /** Base corpus before buffers */
  base_corpus: number;
  /** Buffer amount from retirement_buffer_years */
  buffer_years_amount: number;
  /** Buffer amount from longevity_buffer_pct */
  longevity_buffer_amount: number;
  /** Final required corpus including all buffers */
  total: number;
}

/**
 * Combined required corpus result showing both methods.
 */
export interface RequiredCorpusResult {
  swr: RequiredCorpusMethodResult;
  annuity: RequiredCorpusMethodResult;
  /** Annual expense at retirement used in the calculation */
  annual_expense: number;
  /** Retirement duration in years */
  retirement_years: number;
}

/**
 * Breakdown of projected corpus by source.
 */
export interface ProjectedCorpusResult {
  /** FV of current corpus */
  fv_current_corpus: number;
  /** FV of SIP with step-up */
  fv_sip: number;
  /** EPF balance at retirement */
  epf_balance: number;
  /** NPS balance at retirement */
  nps_balance: number;
  /** Total FV of all one-time inflows */
  fv_one_time_inflows: number;
  /** Grand total projected corpus (nominal) */
  total_nominal: number;
  /** Grand total projected corpus (real / inflation-adjusted) */
  total_real: number;
}

/**
 * Gap analysis result with actionable recommendations.
 */
export interface GapAnalysisResult {
  /** Gap amount (positive = shortfall, negative = surplus) */
  gap: number;
  /** Is there a surplus? */
  is_surplus: boolean;
  /** Recommendations (only populated when gap > 0) */
  recommendations: GapRecommendations;
}

export interface GapRecommendations {
  /** Required additional monthly SIP to close the gap */
  additional_monthly_sip: number | null;
  /** Required step-up % to close the gap with current SIP */
  required_step_up_pct: number | null;
  /** Additional years of work needed to close the gap */
  additional_retirement_years: number | null;
  /** % reduction in monthly expenses needed */
  expense_reduction_pct: number | null;
}

/**
 * A single year's entry in the year-by-year projection.
 */
export interface YearProjectionEntry {
  year: number;
  age: number;
  /** Phase: 'accumulation' or 'drawdown' */
  phase: 'accumulation' | 'drawdown';
  /** Cumulative corpus at end of this year (nominal) */
  corpus_nominal: number;
  /** Cumulative corpus at end of this year (real) */
  corpus_real: number;
  /** Per-source breakdown (accumulation phase only) */
  breakdown: {
    current_corpus_fv: number;
    sip_cumulative: number;
    epf_cumulative: number;
    nps_cumulative: number;
    inflows_cumulative: number;
  };
  /** Annual expense withdrawn this year (drawdown phase only) */
  annual_expense_withdrawn?: number;
  /** Investment return earned this year (drawdown phase only) */
  return_earned?: number;
  /** Has the corpus been depleted? */
  corpus_depleted: boolean;
}

/**
 * EPF projection result.
 */
export interface EpfProjectionResult {
  final_balance: number;
  year_by_year: { year: number; balance: number }[];
}

/**
 * NPS projection result.
 */
export interface NpsProjectionResult {
  final_balance: number;
  year_by_year: { year: number; balance: number }[];
}
