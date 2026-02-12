import { describe, it, expect } from 'vitest';
import { projectEpf } from '../epf';

describe('projectEpf', () => {
  it('projects EPF for a typical scenario', () => {
    // 5L balance, 6L basic, 12%/12% contribution, 8.15% interest, no tax, 30 years
    const result = projectEpf(5_00_000, 6_00_000, 12, 12, 8.15, 0, 'none', 30);
    expect(result.final_balance).toBeGreaterThan(5_00_000);
    expect(result.year_by_year).toHaveLength(31); // year 0 to 30
    expect(result.year_by_year[0].balance).toBe(5_00_000);
    expect(result.year_by_year[30].balance).toBeCloseTo(
      result.final_balance,
      0,
    );
  });

  it('applies tax drag when regime is active', () => {
    const noTax = projectEpf(5_00_000, 6_00_000, 12, 12, 8.15, 0, 'none', 30);
    const withTax = projectEpf(
      5_00_000, 6_00_000, 12, 12, 8.15, 10, 'old', 30,
    );
    // With tax drag, final balance should be lower
    expect(withTax.final_balance).toBeLessThan(noTax.final_balance);
  });

  it('handles 0 years', () => {
    const result = projectEpf(5_00_000, 6_00_000, 12, 12, 8.15, 0, 'none', 0);
    expect(result.final_balance).toBe(5_00_000);
    expect(result.year_by_year).toHaveLength(1);
  });

  it('handles 0 balance and 0 basic', () => {
    const result = projectEpf(0, 0, 12, 12, 8.15, 0, 'none', 10);
    // No contributions, no balance → stays at 0
    expect(result.final_balance).toBeCloseTo(0, 0);
  });

  it('handles 0 interest rate', () => {
    // 5L balance + 1.44L/year contributions × 10 years = 5L + 14.4L = 19.4L
    const result = projectEpf(5_00_000, 6_00_000, 12, 12, 0, 0, 'none', 10);
    // With 0% interest, just cumulative contributions
    // Each year: (balance + 72000 + 72000) × 1.0 = balance + 1,44,000
    const expected = 5_00_000 + 1_44_000 * 10;
    expect(result.final_balance).toBeCloseTo(expected, 0);
  });

  it('year-by-year is monotonically increasing', () => {
    const result = projectEpf(5_00_000, 6_00_000, 12, 12, 8.15, 0, 'none', 20);
    for (let i = 1; i < result.year_by_year.length; i++) {
      expect(result.year_by_year[i].balance).toBeGreaterThan(
        result.year_by_year[i - 1].balance,
      );
    }
  });

  it('hand-calculated 1-year check', () => {
    // 1L balance, 3L basic, 12%+12%, 8.15% interest, no tax, 1 year
    // Contribution: 36000 + 36000 = 72000
    // Balance: (100000 + 72000) × 1.0815 = 172000 × 1.0815 = 186,018
    const result = projectEpf(1_00_000, 3_00_000, 12, 12, 8.15, 0, 'none', 1);
    expect(result.final_balance).toBeCloseTo(1_86_018, 0);
  });
});
