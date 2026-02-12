/**
 * Tax drag calculation.
 *
 * Simple MVP implementation: applies a flat tax drag percentage to nominal returns.
 * Designed so v2 can replace the internals without changing the interface.
 */

import { pctToDecimal } from './utils';

/**
 * Compute effective (post-tax) return rate.
 *
 * @param nominalReturnPct - Nominal return rate (% p.a., e.g., 12)
 * @param taxDragPct - Tax drag percentage (e.g., 10)
 * @param taxRegime - Tax regime ('old' | 'new' | 'none')
 * @returns Effective return rate as decimal (e.g., 0.108 for 10.8%)
 */
export function effectiveReturn(
  nominalReturnPct: number,
  taxDragPct: number,
  taxRegime: 'old' | 'new' | 'none',
): number {
  const nominal = pctToDecimal(nominalReturnPct);

  if (taxRegime === 'none') {
    return nominal;
  }

  return nominal * (1 - pctToDecimal(taxDragPct));
}
