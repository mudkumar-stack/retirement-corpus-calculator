/**
 * Number and currency formatting utilities for Indian numbering system.
 */

/**
 * Format a number in Indian Rupee notation with abbreviations.
 *
 * - Values >= 1 Cr → "Rs X.XX Cr"
 * - Values >= 1 L  → "Rs X.XX L"
 * - Below that     → "Rs X,XXX" with Indian commas
 *
 * @param value - Number to format
 * @returns Formatted string
 */
export function formatINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs >= 1_00_00_000) {
    const crores = abs / 1_00_00_000;
    return `${sign}Rs ${crores.toFixed(2)} Cr`;
  }

  if (abs >= 1_00_000) {
    const lakhs = abs / 1_00_000;
    return `${sign}Rs ${lakhs.toFixed(2)} L`;
  }

  return `${sign}Rs ${formatIndianCommas(Math.round(abs))}`;
}

/**
 * Format a number with full Indian comma-separated notation.
 * E.g., 1234567 → "12,34,567"
 *
 * @param value - Number to format
 * @returns Formatted string with Indian commas
 */
export function formatINRFull(value: number): string {
  const sign = value < 0 ? '-' : '';
  const rounded = Math.round(Math.abs(value));
  return `${sign}Rs ${formatIndianCommas(rounded)}`;
}

/**
 * Apply Indian numbering commas to an integer.
 * Indian system: rightmost 3 digits, then groups of 2.
 * E.g., 1234567 → "12,34,567"
 */
function formatIndianCommas(n: number): string {
  const str = n.toString();
  if (str.length <= 3) return str;

  const last3 = str.slice(-3);
  const rest = str.slice(0, -3);

  // Insert commas every 2 digits from the right in the remaining part
  const withCommas = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${withCommas},${last3}`;
}

/**
 * Format a decimal as a percentage with one decimal place.
 * E.g., 0.065 → "6.5%"
 *
 * @param value - Percentage value (as whole number, e.g., 6.5)
 * @returns Formatted percentage string
 */
export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Format a number of years with appropriate singular/plural.
 *
 * @param value - Number of years
 * @returns Formatted string
 */
export function formatYears(value: number): string {
  return value === 1 ? '1 year' : `${value} years`;
}

/**
 * Compact INR format for chart axis labels.
 * E.g., 10000000 → "1Cr", 500000 → "5L", 50000 → "50K"
 *
 * @param value - Number to format
 * @returns Short formatted string
 */
export function formatINRCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (abs >= 1_00_00_000) {
    const crores = abs / 1_00_00_000;
    const str = crores % 1 === 0 ? crores.toFixed(0) : crores.toFixed(1);
    return `${sign}${str}Cr`;
  }

  if (abs >= 1_00_000) {
    const lakhs = abs / 1_00_000;
    const str = lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1);
    return `${sign}${str}L`;
  }

  if (abs >= 1_000) {
    const thousands = abs / 1_000;
    const str = thousands % 1 === 0 ? thousands.toFixed(0) : thousands.toFixed(1);
    return `${sign}${str}K`;
  }

  return `${sign}${abs}`;
}
