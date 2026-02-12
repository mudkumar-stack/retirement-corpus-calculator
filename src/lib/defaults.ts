import type { RetirementInputs } from '../finance/types';

/**
 * Sensible Indian default values for all input fields.
 * Matches Section 11 of the design doc.
 */
export const defaultInputs: RetirementInputs = {
  // Demographics
  current_age: 30,
  target_retirement_age: 60,
  life_expectancy: 85,

  // Inflation & Expenses
  monthly_current_expense: 50_000,
  discretionary_ratio: 0.3,
  general_inflation_rate: 6,
  lifestyle_inflation_premium: 2,

  // Returns & Risk
  pre_retirement_return: 12,
  post_retirement_return: 8,
  safe_withdrawal_rate: 4,

  // Contributions
  current_corpus: 0,
  monthly_sip: 10_000,
  annual_step_up: 10,
  one_time_inflows: [],

  // EPF
  epf_enabled: false,
  epf_current_balance: 0,
  employee_pct_of_basic: 12,
  employer_pct_of_basic: 12,
  annual_basic: 0,
  epf_interest_rate: 8.15,

  // NPS
  nps_enabled: false,
  nps_current_balance: 0,
  nps_annual_contribution: 0,
  nps_expected_return: 10,

  // Tax
  tax_regime: 'none',
  tax_drag_pct: 0,

  // Buffers
  retirement_buffer_years: 2,
  longevity_buffer_pct: 10,
};
