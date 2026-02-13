import type { UseFormReturn } from 'react-hook-form';
import type { RetirementFormData } from '@/lib/schema';
import { FormField } from './FormField';
import { Input } from '@/components/ui/input';

interface ReturnsSectionProps {
  form: UseFormReturn<RetirementFormData>;
}

/**
 * Returns & Risk section: pre-retirement return, post-retirement return,
 * safe withdrawal rate. Three fields in a row on desktop.
 */
export function ReturnsSection({ form }: ReturnsSectionProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-foreground">
        Returns & Risk
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField
          label="Pre-retirement Return (%)"
          htmlFor="pre_retirement_return"
          error={errors.pre_retirement_return?.message}
          tooltip="Expected nominal annual return on your portfolio before retirement. Typically higher due to equity-heavy allocation."
        >
          <Input
            id="pre_retirement_return"
            type="number"
            step="0.5"
            placeholder="12"
            {...register('pre_retirement_return', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Post-retirement Return (%)"
          htmlFor="post_retirement_return"
          error={errors.post_retirement_return?.message}
          tooltip="Expected nominal return during retirement. Usually lower due to conservative, income-focused asset allocation."
        >
          <Input
            id="post_retirement_return"
            type="number"
            step="0.5"
            placeholder="8"
            {...register('post_retirement_return', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Safe Withdrawal Rate (%)"
          htmlFor="safe_withdrawal_rate"
          error={errors.safe_withdrawal_rate?.message}
          tooltip="Safe Withdrawal Rate — the percentage of your corpus you withdraw annually in retirement. 4% is a common rule of thumb."
        >
          <Input
            id="safe_withdrawal_rate"
            type="number"
            step="0.5"
            placeholder="4"
            {...register('safe_withdrawal_rate', { valueAsNumber: true })}
          />
        </FormField>
      </div>
    </div>
  );
}
