/**
 * localStorage persistence for form inputs.
 */

import type { RetirementInputs } from '../finance/types';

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
 * Returns null if no saved data or if data is invalid.
 */
export function loadInputs(): RetirementInputs | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RetirementInputs;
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
