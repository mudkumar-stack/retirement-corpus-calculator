/**
 * Custom hook for the retirement calculator form.
 *
 * - Initializes React Hook Form with Zod validation
 * - Loads saved inputs from localStorage on mount (falls back to defaults)
 * - Auto-saves to localStorage on every change (200ms debounce)
 * - Exposes a `justSaved` flag for a brief "Saved" indicator
 */

import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { retirementSchema, type RetirementFormData } from '@/lib/schema';
import { defaultInputs } from '@/lib/defaults';
import { saveInputs, loadInputs } from '@/lib/storage';
import type { RetirementInputs } from '@/finance/types';

/**
 * Merge saved inputs with defaults to ensure forward compatibility.
 * If new fields are added in future versions, saved data missing those
 * fields will still get valid defaults.
 */
function getInitialValues(): RetirementFormData {
  const saved = loadInputs();
  if (!saved) return defaultInputs;
  return { ...defaultInputs, ...saved };
}

export function useRetirementForm() {
  const form = useForm<RetirementFormData>({
    resolver: zodResolver(retirementSchema),
    defaultValues: getInitialValues(),
    mode: 'onBlur',
  });

  const [justSaved, setJustSaved] = useState(false);

  // Debounced auto-save to localStorage
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedIndicatorRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const subscription = form.watch(() => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        const values = form.getValues();
        saveInputs(values as RetirementInputs);

        // Flash the "Saved" indicator
        setJustSaved(true);
        if (savedIndicatorRef.current) {
          clearTimeout(savedIndicatorRef.current);
        }
        savedIndicatorRef.current = setTimeout(
          () => setJustSaved(false),
          1500
        );
      }, 200);
    });

    return () => {
      subscription.unsubscribe();
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (savedIndicatorRef.current) {
        clearTimeout(savedIndicatorRef.current);
      }
    };
  }, [form]);

  return { form, justSaved };
}
