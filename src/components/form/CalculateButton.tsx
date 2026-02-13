import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CalculateButtonProps {
  hasChanged: boolean;
  hasCalculated: boolean;
  isCalculating: boolean;
}

/**
 * Calculate/Recalculate button with three visual states:
 *
 * 1. First-time (no calculation yet): "Calculate" in accent color
 * 2. Inputs changed after last calc: "Recalculate" with gentle pulse animation
 * 3. Up-to-date (no changes): "Calculate" in muted/neutral style
 *
 * Shows a spinner and "Calculating..." when a computation is in progress.
 */
export function CalculateButton({
  hasChanged,
  hasCalculated,
  isCalculating,
}: CalculateButtonProps) {
  const label = isCalculating
    ? 'Calculating...'
    : hasCalculated && hasChanged
      ? 'Recalculate'
      : 'Calculate';

  const showPulse = hasChanged && hasCalculated && !isCalculating;
  const variant =
    hasChanged || !hasCalculated ? 'default' : ('secondary' as const);

  return (
    <Button
      type="submit"
      size="lg"
      variant={variant}
      disabled={isCalculating}
      className={cn(
        'w-full text-base font-semibold',
        showPulse && 'animate-gentle-pulse'
      )}
    >
      {isCalculating && <Loader2 className="h-4 w-4 animate-spin" />}
      {label}
    </Button>
  );
}
