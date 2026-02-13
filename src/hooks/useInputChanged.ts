import { useRef, useCallback } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';

/**
 * Tracks whether form inputs have changed since the last calculation.
 *
 * Maintains a JSON snapshot of form values at the time of the last
 * `markCalculated()` call. Compares current values against the snapshot
 * to determine if the user has modified any inputs.
 *
 * @returns hasChanged — true if inputs differ from last calculation snapshot
 * @returns hasCalculated — true if at least one calculation has been performed
 * @returns markCalculated — call after a successful calculation to snapshot current values
 */
export function useInputChanged(form: UseFormReturn<RetirementFormData>) {
  const lastCalcSnapshotRef = useRef<string | null>(null);

  // watch() subscribes to all form values; re-renders on any change
  const currentValues = form.watch();
  const currentSnapshot = JSON.stringify(currentValues);

  const hasCalculated = lastCalcSnapshotRef.current !== null;
  const hasChanged =
    !hasCalculated || currentSnapshot !== lastCalcSnapshotRef.current;

  const markCalculated = useCallback(() => {
    lastCalcSnapshotRef.current = JSON.stringify(form.getValues());
  }, [form]);

  return { hasChanged, hasCalculated, markCalculated };
}
