import type { UseFormReturn } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const TAX_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'old', label: 'Old Regime' },
  { value: 'new', label: 'New Regime' },
] as const;

interface TaxSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Tax Regime section: segmented control for old/new/none,
 * with conditional tax drag percentage input.
 */
export function TaxSection({ form }: TaxSectionProps) {
  const {
    register,
    formState: { errors },
    watch,
    control,
  } = form;

  const taxRegime = watch('tax_regime');
  const showTaxDrag = taxRegime === 'old' || taxRegime === 'new';

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">Tax Regime</h3>
      <div className="space-y-4">
        <Controller
          control={control}
          name="tax_regime"
          render={({ field }) => (
            <div className="inline-flex rounded-md border border-input overflow-hidden">
              {TAX_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => field.onChange(option.value)}
                  className={cn(
                    'px-4 py-2 text-sm font-medium transition-colors border-r last:border-r-0 border-input',
                    field.value === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background text-foreground hover:bg-accent'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        />

        {showTaxDrag && (
          <FormField
            label="Tax Drag (%)"
            htmlFor="tax_drag_pct"
            error={errors.tax_drag_pct?.message}
            tooltip="Flat percentage applied to reduce the effective return on provident fund and pension contributions. An approximation of actual tax impact."
            className="max-w-xs"
          >
            <Input
              id="tax_drag_pct"
              type="number"
              step="1"
              placeholder="0"
              {...register('tax_drag_pct', { valueAsNumber: true })}
            />
          </FormField>
        )}
      </div>
    </div>
  );
}
