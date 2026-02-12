import { describe, it, expect } from 'vitest';
import { projectNps } from '../nps';

describe('projectNps', () => {
  it('projects NPS for a typical scenario', () => {
    // 2L balance, 50K annual contribution, 10% return, no tax, 30 years
    const result = projectNps(2_00_000, 50_000, 10, 0, 'none', 30);
    expect(result.final_balance).toBeGreaterThan(2_00_000 + 50_000 * 30);
    expect(result.year_by_year).toHaveLength(31);
    expect(result.year_by_year[0].balance).toBe(2_00_000);
  });

  it('applies tax drag when regime is active', () => {
    const noTax = projectNps(2_00_000, 50_000, 10, 0, 'none', 30);
    const withTax = projectNps(2_00_000, 50_000, 10, 10, 'new', 30);
    expect(withTax.final_balance).toBeLessThan(noTax.final_balance);
  });

  it('handles 0 years', () => {
    const result = projectNps(2_00_000, 50_000, 10, 0, 'none', 0);
    expect(result.final_balance).toBe(2_00_000);
    expect(result.year_by_year).toHaveLength(1);
  });

  it('handles 0 balance and 0 contribution', () => {
    const result = projectNps(0, 0, 10, 0, 'none', 10);
    expect(result.final_balance).toBeCloseTo(0, 0);
  });

  it('hand-calculated 1-year check', () => {
    // 1L balance, 50K contribution, 10% return, no tax, 1 year
    // (100000 + 50000) × 1.10 = 150000 × 1.10 = 165000
    const result = projectNps(1_00_000, 50_000, 10, 0, 'none', 1);
    expect(result.final_balance).toBeCloseTo(1_65_000, 0);
  });

  it('year-by-year is monotonically increasing', () => {
    const result = projectNps(2_00_000, 50_000, 10, 0, 'none', 20);
    for (let i = 1; i < result.year_by_year.length; i++) {
      expect(result.year_by_year[i].balance).toBeGreaterThan(
        result.year_by_year[i - 1].balance,
      );
    }
  });
});
