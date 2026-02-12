import { describe, it, expect } from 'vitest';
import { projectExpenses } from '../expense';

describe('projectExpenses', () => {
  it('projects expenses correctly with default inputs', () => {
    // Rs 50,000/month, 30% discretionary, 6% general, 2% lifestyle, 30 years
    const result = projectExpenses(50_000, 0.3, 6, 2, 30);

    // Non-disc (70%): 35,000 × (1.06)^30
    const expectedNonDisc = 35_000 * Math.pow(1.06, 30);
    expect(result.monthly_non_discretionary).toBeCloseTo(expectedNonDisc, 0);

    // Disc (30%): 15,000 × (1.08)^30
    const expectedDisc = 15_000 * Math.pow(1.08, 30);
    expect(result.monthly_discretionary).toBeCloseTo(expectedDisc, 0);

    // Total annual = (non-disc + disc) × 12
    const expectedAnnual = (expectedNonDisc + expectedDisc) * 12;
    expect(result.annual_expense_at_retirement).toBeCloseTo(expectedAnnual, 0);
  });

  it('computes weighted inflation correctly', () => {
    const result = projectExpenses(50_000, 0.3, 6, 2, 30);
    // weighted = 0.06 × 0.7 + 0.08 × 0.3 = 0.042 + 0.024 = 0.066
    expect(result.weighted_inflation).toBeCloseTo(0.066, 6);
  });

  it('handles 0% discretionary ratio', () => {
    const result = projectExpenses(50_000, 0, 6, 2, 30);
    // All non-discretionary
    const expected = 50_000 * Math.pow(1.06, 30);
    expect(result.monthly_non_discretionary).toBeCloseTo(expected, 0);
    expect(result.monthly_discretionary).toBeCloseTo(0, 0);
    expect(result.weighted_inflation).toBeCloseTo(0.06, 6);
  });

  it('handles 100% discretionary ratio', () => {
    const result = projectExpenses(50_000, 1, 6, 2, 30);
    const expected = 50_000 * Math.pow(1.08, 30);
    expect(result.monthly_non_discretionary).toBeCloseTo(0, 0);
    expect(result.monthly_discretionary).toBeCloseTo(expected, 0);
    expect(result.weighted_inflation).toBeCloseTo(0.08, 6);
  });

  it('handles 0 years to retirement', () => {
    const result = projectExpenses(50_000, 0.3, 6, 2, 0);
    expect(result.monthly_non_discretionary).toBeCloseTo(35_000, 0);
    expect(result.monthly_discretionary).toBeCloseTo(15_000, 0);
    expect(result.annual_expense_at_retirement).toBeCloseTo(6_00_000, 0);
  });

  it('handles 0% inflation', () => {
    const result = projectExpenses(50_000, 0.3, 0, 0, 30);
    expect(result.monthly_non_discretionary).toBeCloseTo(35_000, 0);
    expect(result.monthly_discretionary).toBeCloseTo(15_000, 0);
    expect(result.annual_expense_at_retirement).toBeCloseTo(6_00_000, 0);
  });

  it('handles single year', () => {
    const result = projectExpenses(1_00_000, 0.5, 6, 2, 1);
    // Non-disc: 50,000 × 1.06 = 53,000
    expect(result.monthly_non_discretionary).toBeCloseTo(53_000, 0);
    // Disc: 50,000 × 1.08 = 54,000
    expect(result.monthly_discretionary).toBeCloseTo(54_000, 0);
  });
});
