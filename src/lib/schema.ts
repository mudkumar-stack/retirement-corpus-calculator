/**
 * Zod validation schema for retirement calculator form inputs.
 * Mirrors RetirementInputs from src/finance/types.ts with
 * per-field constraints and cross-field refinements.
 */

import { z } from 'zod';

/**
 * Schema for a single one-time inflow entry.
 */
const oneTimeInflowSchema = z.object({
  year_from_now: z
    .number({ message: 'Enter a valid number' })
    .int('Must be a whole number')
    .min(1, 'Must be at least 1 year from now'),
  amount: z
    .number({ message: 'Enter a valid amount' })
    .positive('Amount must be greater than zero'),
});

/**
 * Base retirement inputs schema with per-field validation.
 * Cross-field validations are applied via .superRefine() below.
 */
const baseSchema = z.object({
  // ── Demographics ───────────────────────────────────────
  current_age: z
    .number({ message: 'Enter a valid age' })
    .int('Age must be a whole number')
    .min(18, 'Must be at least 18')
    .max(80, 'Must be at most 80'),
  target_retirement_age: z
    .number({ message: 'Enter a valid age' })
    .int('Age must be a whole number')
    .min(19, 'Must be at least 19')
    .max(100, 'Must be at most 100'),
  life_expectancy: z
    .number({ message: 'Enter a valid age' })
    .int('Age must be a whole number')
    .min(20, 'Must be at least 20')
    .max(120, 'Must be at most 120'),

  // ── Expenses & Inflation ───────────────────────────────
  monthly_current_expense: z
    .number({ message: 'Enter a valid amount' })
    .positive('Monthly expense must be greater than zero'),
  discretionary_ratio: z
    .number({ message: 'Enter a valid ratio' })
    .min(0, 'Must be between 0 and 1')
    .max(1, 'Must be between 0 and 1'),
  general_inflation_rate: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 20%')
    .max(20, 'Must be between 0% and 20%'),
  lifestyle_inflation_premium: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 10%')
    .max(10, 'Must be between 0% and 10%'),

  // ── Returns & Risk ─────────────────────────────────────
  pre_retirement_return: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 30%')
    .max(30, 'Must be between 0% and 30%'),
  post_retirement_return: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 20%')
    .max(20, 'Must be between 0% and 20%'),
  safe_withdrawal_rate: z
    .number({ message: 'Enter a valid rate' })
    .min(1, 'Must be between 1% and 10%')
    .max(10, 'Must be between 1% and 10%'),

  // ── Contributions ──────────────────────────────────────
  current_corpus: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  monthly_sip: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  annual_step_up: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 50%')
    .max(50, 'Must be between 0% and 50%'),
  one_time_inflows: z.array(oneTimeInflowSchema),

  // ── EPF ────────────────────────────────────────────────
  epf_enabled: z.boolean(),
  epf_current_balance: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  employee_pct_of_basic: z
    .number({ message: 'Enter a valid percentage' })
    .min(0, 'Must be between 0% and 100%')
    .max(100, 'Must be between 0% and 100%'),
  employer_pct_of_basic: z
    .number({ message: 'Enter a valid percentage' })
    .min(0, 'Must be between 0% and 100%')
    .max(100, 'Must be between 0% and 100%'),
  annual_basic: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  epf_interest_rate: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 15%')
    .max(15, 'Must be between 0% and 15%'),

  // ── NPS ────────────────────────────────────────────────
  nps_enabled: z.boolean(),
  nps_current_balance: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  nps_annual_contribution: z
    .number({ message: 'Enter a valid amount' })
    .min(0, 'Cannot be negative'),
  nps_expected_return: z
    .number({ message: 'Enter a valid rate' })
    .min(0, 'Must be between 0% and 20%')
    .max(20, 'Must be between 0% and 20%'),

  // ── Tax ────────────────────────────────────────────────
  tax_regime: z.enum(['old', 'new', 'none']),
  tax_drag_pct: z
    .number({ message: 'Enter a valid percentage' })
    .min(0, 'Must be between 0% and 30%')
    .max(30, 'Must be between 0% and 30%'),

  // ── Buffers ────────────────────────────────────────────
  retirement_buffer_years: z
    .number({ message: 'Enter a valid number' })
    .int('Must be a whole number')
    .min(0, 'Must be between 0 and 10')
    .max(10, 'Must be between 0 and 10'),
  longevity_buffer_pct: z
    .number({ message: 'Enter a valid percentage' })
    .min(0, 'Must be between 0% and 50%')
    .max(50, 'Must be between 0% and 50%'),
});

/**
 * Complete retirement inputs schema with cross-field validations.
 *
 * Refinements:
 * - current_age < target_retirement_age < life_expectancy
 * - If EPF is enabled, annual_basic must be > 0
 * - If NPS is enabled, at least one of balance or contribution must be > 0
 * - One-time inflow years must be ≤ years to retirement
 */
export const retirementSchema = baseSchema.superRefine((data, ctx) => {
  // Age ordering
  if (data.current_age >= data.target_retirement_age) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Must be greater than current age',
      path: ['target_retirement_age'],
    });
  }

  if (data.target_retirement_age >= data.life_expectancy) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Must be greater than retirement age',
      path: ['life_expectancy'],
    });
  }

  // EPF conditional: annual_basic required when enabled
  if (data.epf_enabled && data.annual_basic <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Annual basic salary is required when EPF is enabled',
      path: ['annual_basic'],
    });
  }

  // NPS conditional: at least one of balance or contribution
  if (
    data.nps_enabled &&
    data.nps_annual_contribution <= 0 &&
    data.nps_current_balance <= 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        'Either current balance or annual contribution must be positive when NPS is enabled',
      path: ['nps_annual_contribution'],
    });
  }

  // One-time inflow years must be within years to retirement
  const nYears = data.target_retirement_age - data.current_age;
  data.one_time_inflows.forEach((inflow, index) => {
    if (inflow.year_from_now > nYears) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Must be within ${nYears} years (before retirement)`,
        path: ['one_time_inflows', index, 'year_from_now'],
      });
    }
  });
});

/**
 * Inferred TypeScript type from the schema.
 * Structurally identical to RetirementInputs from finance/types.ts.
 */
export type RetirementFormData = z.infer<typeof retirementSchema>;
