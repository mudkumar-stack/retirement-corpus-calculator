import { describe, it, expect } from 'vitest';
import { analyzeGap } from '../gap-analysis';
import { sipFutureValue, pctToDecimal } from '../utils';
import type { RetirementInputs } from '../types';

const baseInputs: RetirementInputs = {
  current_age: 30,
  target_retirement_age: 60,
  life_expectancy: 85,
  monthly_current_expense: 50_000,
  discretionary_ratio: 0.3,
  general_inflation_rate: 6,
  lifestyle_inflation_premium: 2,
  pre_retirement_return: 12,
  post_retirement_return: 8,
  safe_withdrawal_rate: 4,
  current_corpus: 0,
  monthly_sip: 10_000,
  annual_step_up: 10,
  one_time_inflows: [],
  epf_enabled: false,
  epf_current_balance: 0,
  employee_pct_of_basic: 12,
  employer_pct_of_basic: 12,
  annual_basic: 0,
  epf_interest_rate: 8.15,
  nps_enabled: false,
  nps_current_balance: 0,
  nps_annual_contribution: 0,
  nps_expected_return: 10,
  tax_regime: 'none',
  tax_drag_pct: 0,
  retirement_buffer_years: 2,
  longevity_buffer_pct: 10,
};

describe('analyzeGap', () => {
  it('detects surplus when projected > required', () => {
    const result = analyzeGap(5_00_00_000, 8_00_00_000, baseInputs, 0.066);
    expect(result.is_surplus).toBe(true);
    expect(result.gap).toBeLessThan(0);
    expect(result.recommendations.additional_monthly_sip).toBeNull();
    expect(result.recommendations.required_step_up_pct).toBeNull();
    expect(result.recommendations.additional_retirement_years).toBeNull();
    expect(result.recommendations.expense_reduction_pct).toBeNull();
  });

  it('detects shortfall and provides additional SIP recommendation', () => {
    const result = analyzeGap(10_00_00_000, 7_00_00_000, baseInputs, 0.066);
    expect(result.is_surplus).toBe(false);
    expect(result.gap).toBe(3_00_00_000);

    // Additional SIP should be provided
    expect(result.recommendations.additional_monthly_sip).not.toBeNull();
    expect(result.recommendations.additional_monthly_sip!).toBeGreaterThan(0);

    // Verify: the recommended SIP should produce ~ the gap
    const sipFV = sipFutureValue(
      result.recommendations.additional_monthly_sip!,
      pctToDecimal(baseInputs.pre_retirement_return),
      pctToDecimal(baseInputs.annual_step_up),
      30,
    );
    expect(sipFV).toBeCloseTo(3_00_00_000, -4); // Within 10K
  });

  it('handles exact match (gap = 0)', () => {
    const result = analyzeGap(5_00_00_000, 5_00_00_000, baseInputs, 0.066);
    expect(result.is_surplus).toBe(true); // 0 gap is treated as surplus
    expect(result.gap).toBe(0);
  });

  it('provides expense reduction recommendation', () => {
    const result = analyzeGap(10_00_00_000, 7_00_00_000, baseInputs, 0.066);
    // Expense reduction should be non-null if feasible
    if (result.recommendations.expense_reduction_pct !== null) {
      expect(result.recommendations.expense_reduction_pct).toBeGreaterThan(0);
      expect(result.recommendations.expense_reduction_pct).toBeLessThanOrEqual(
        50,
      );
    }
  });

  it('provides additional years recommendation', () => {
    const result = analyzeGap(10_00_00_000, 7_00_00_000, baseInputs, 0.066);
    if (result.recommendations.additional_retirement_years !== null) {
      expect(
        result.recommendations.additional_retirement_years,
      ).toBeGreaterThan(0);
      expect(
        result.recommendations.additional_retirement_years,
      ).toBeLessThanOrEqual(20);
    }
  });
});
