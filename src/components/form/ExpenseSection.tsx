import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

interface ExpenseSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Expenses & Inflation section: monthly expense (with Rs prefix),
 * discretionary ratio, general inflation, lifestyle inflation premium.
 */
export function ExpenseSection({ form }: ExpenseSectionProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">
        Expenses & Inflation
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Monthly Expense"
          htmlFor="monthly_current_expense"
          error={errors.monthly_current_expense?.message}
          className="sm:col-span-2"
        >
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-mono-numbers">
              Rs
            </span>
            <Input
              id="monthly_current_expense"
              type="number"
              className="pl-10 font-mono-numbers"
              placeholder="50000"
              {...register('monthly_current_expense', { valueAsNumber: true })}
            />
          </div>
        </FormField>

        <FormField
          label="Discretionary Ratio"
          htmlFor="discretionary_ratio"
          error={errors.discretionary_ratio?.message}
          tooltip="Fraction of expenses that are discretionary (e.g., dining out, travel). These inflate faster due to lifestyle creep."
        >
          <Input
            id="discretionary_ratio"
            type="number"
            step="0.05"
            placeholder="0.3"
            {...register('discretionary_ratio', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="General Inflation (%)"
          htmlFor="general_inflation_rate"
          error={errors.general_inflation_rate?.message}
        >
          <Input
            id="general_inflation_rate"
            type="number"
            step="0.5"
            placeholder="6"
            {...register('general_inflation_rate', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Lifestyle Inflation Premium (%)"
          htmlFor="lifestyle_inflation_premium"
          error={errors.lifestyle_inflation_premium?.message}
          tooltip="Additional inflation applied to discretionary spending beyond general CPI. Captures lifestyle creep."
        >
          <Input
            id="lifestyle_inflation_premium"
            type="number"
            step="0.5"
            placeholder="2"
            {...register('lifestyle_inflation_premium', { valueAsNumber: true })}
          />
        </FormField>
      </div>
    </div>
  );
}
