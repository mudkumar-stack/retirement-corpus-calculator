import { describe, it, expect } from 'vitest';
import { computeProjectedCorpus, generateYearByYearProjection } from '../corpus-projected';
import { projectExpenses } from '../expense';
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

describe('computeProjectedCorpus', () => {
  it('computes basic projection with SIP only', () => {
    const result = computeProjectedCorpus(baseInputs, 0.066);
    expect(result.fv_current_corpus).toBe(0); // No initial corpus
    expect(result.fv_sip).toBeGreaterThan(0);
    expect(result.epf_balance).toBe(0); // EPF disabled
    expect(result.nps_balance).toBe(0); // NPS disabled
    expect(result.fv_one_time_inflows).toBe(0); // No inflows
    expect(result.total_nominal).toBeCloseTo(result.fv_sip, 0);
    expect(result.total_real).toBeLessThan(result.total_nominal);
  });

  it('includes current corpus grown', () => {
    const inputs = { ...baseInputs, current_corpus: 10_00_000 };
    const result = computeProjectedCorpus(inputs, 0.066);
    expect(result.fv_current_corpus).toBeGreaterThan(10_00_000);
    expect(result.total_nominal).toBeGreaterThan(result.fv_sip);
  });

  it('includes EPF when enabled', () => {
    const inputs = {
      ...baseInputs,
      epf_enabled: true,
      epf_current_balance: 5_00_000,
      annual_basic: 6_00_000,
    };
    const result = computeProjectedCorpus(inputs, 0.066);
    expect(result.epf_balance).toBeGreaterThan(0);
    expect(result.total_nominal).toBeGreaterThan(
      computeProjectedCorpus(baseInputs, 0.066).total_nominal,
    );
  });

  it('includes NPS when enabled', () => {
    const inputs = {
      ...baseInputs,
      nps_enabled: true,
      nps_current_balance: 2_00_000,
      nps_annual_contribution: 50_000,
    };
    const result = computeProjectedCorpus(inputs, 0.066);
    expect(result.nps_balance).toBeGreaterThan(0);
  });

  it('includes one-time inflows', () => {
    const inputs = {
      ...baseInputs,
      one_time_inflows: [
        { year_from_now: 5, amount: 10_00_000 },
        { year_from_now: 10, amount: 20_00_000 },
      ],
    };
    const result = computeProjectedCorpus(inputs, 0.066);
    expect(result.fv_one_time_inflows).toBeGreaterThan(0);
  });

  it('skips inflows beyond retirement', () => {
    const inputs = {
      ...baseInputs,
      one_time_inflows: [{ year_from_now: 35, amount: 10_00_000 }],
    };
    const result = computeProjectedCorpus(inputs, 0.066);
    expect(result.fv_one_time_inflows).toBe(0);
  });

  it('real value is less than nominal', () => {
    const result = computeProjectedCorpus(baseInputs, 0.066);
    expect(result.total_real).toBeLessThan(result.total_nominal);
    expect(result.total_real).toBeGreaterThan(0);
  });
});

describe('generateYearByYearProjection', () => {
  it('generates correct number of entries', () => {
    const expenseResult = projectExpenses(50_000, 0.3, 6, 2, 30);
    const projected = computeProjectedCorpus(baseInputs, 0.066);
    const entries = generateYearByYearProjection(
      baseInputs,
      expenseResult,
      projected.total_nominal,
    );
    // current_age (30) to life_expectancy (85) = 55 years + year 0 = 56 entries
    expect(entries).toHaveLength(56);
  });

  it('first entry is current state', () => {
    const expenseResult = projectExpenses(50_000, 0.3, 6, 2, 30);
    const projected = computeProjectedCorpus(baseInputs, 0.066);
    const entries = generateYearByYearProjection(
      baseInputs,
      expenseResult,
      projected.total_nominal,
    );
    expect(entries[0].year).toBe(0);
    expect(entries[0].age).toBe(30);
    expect(entries[0].phase).toBe('accumulation');
  });

  it('retirement year entry transitions to drawdown', () => {
    const expenseResult = projectExpenses(50_000, 0.3, 6, 2, 30);
    const projected = computeProjectedCorpus(baseInputs, 0.066);
    const entries = generateYearByYearProjection(
      baseInputs,
      expenseResult,
      projected.total_nominal,
    );
    // Year 30 is the last accumulation year, year 31 is first drawdown
    const lastAccumulation = entries.find(
      (e) => e.year === 30 && e.phase === 'accumulation',
    );
    const firstDrawdown = entries.find((e) => e.phase === 'drawdown');
    expect(lastAccumulation).toBeDefined();
    expect(firstDrawdown).toBeDefined();
    expect(firstDrawdown!.age).toBe(61);
  });

  it('corpus is monotonically increasing during accumulation (with SIP > 0)', () => {
    const expenseResult = projectExpenses(50_000, 0.3, 6, 2, 30);
    const projected = computeProjectedCorpus(baseInputs, 0.066);
    const entries = generateYearByYearProjection(
      baseInputs,
      expenseResult,
      projected.total_nominal,
    );
    const accumulationEntries = entries.filter(
      (e) => e.phase === 'accumulation' && e.year > 0,
    );
    for (let i = 1; i < accumulationEntries.length; i++) {
      expect(accumulationEntries[i].corpus_nominal).toBeGreaterThan(
        accumulationEntries[i - 1].corpus_nominal,
      );
    }
  });

  it('last accumulation year corpus matches projected total', () => {
    const expenseResult = projectExpenses(50_000, 0.3, 6, 2, 30);
    const projected = computeProjectedCorpus(baseInputs, 0.066);
    const entries = generateYearByYearProjection(
      baseInputs,
      expenseResult,
      projected.total_nominal,
    );
    const lastAccum = entries.filter((e) => e.phase === 'accumulation').pop()!;
    // Should be very close to the projected total (may differ slightly due to method)
    expect(lastAccum.corpus_nominal).toBeCloseTo(
      projected.total_nominal,
      -2, // within hundreds
    );
  });
});
