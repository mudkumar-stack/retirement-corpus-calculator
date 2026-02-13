/**
 * localStorage persistence for form inputs.
 * Validates saved data against the Zod schema on load so stale/incompatible
 * data is handled gracefully.
 */

import type { RetirementInputs } from '../finance/types';
import { retirementSchema } from './schema';

const STORAGE_KEY = 'retirement-corpus-calculator-inputs';

/**
 * Save form inputs to localStorage.
 */
export function saveInputs(data: RetirementInputs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Silently fail if localStorage is unavailable
  }
}

/**
 * Load form inputs from localStorage.
 *
 * Validates against the current Zod schema. If validation passes, returns
 * the parsed data. If validation fails but the stored value is a plausible
 * object (e.g., an older schema version), it is still returned so that
 * `useRetirementForm` can merge it with defaults for forward-compatibility.
 *
 * Returns null only when the stored value is unparseable or not an object.
 */
export function loadInputs(): RetirementInputs | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);

    // Must be a non-null object
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }

    // Ideal path: full schema validation passes
    const result = retirementSchema.safeParse(parsed);
    if (result.success) {
      return result.data as RetirementInputs;
    }

    // Fallback: return raw object — the form hook merges with defaults
    return parsed as RetirementInputs;
  } catch {
    return null;
  }
}

/**
 * Clear saved inputs from localStorage.
 */
export function clearInputs(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently fail
  }
}
