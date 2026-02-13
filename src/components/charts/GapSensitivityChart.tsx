/**
 * Gap Sensitivity Analysis — 2×2 grid of mini charts showing how
 * the gap changes as the user adjusts a single lever.
 *
 * Each chart sweeps one parameter (SIP, step-up, retirement age, expenses)
 * and shows the resulting gap. Red above zero (shortfall), green below (surplus).
 * The user's current value is marked with a dot.
 */

import { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Line } from 'react-chartjs-2';
import type { ChartOptions, ChartData } from 'chart.js';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartModal } from '@/components/charts/ChartModal';
import type { CalculationResults } from '@/hooks/useCalculation';
import type { RetirementInputs } from '@/finance/types';
import { projectExpenses } from '@/finance/expense';
import { computeRequiredCorpus } from '@/finance/corpus-required';
import { computeProjectedCorpus } from '@/finance/corpus-projected';
import { formatINR, formatINRCompact } from '@/lib/format';
import { Maximize2 } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  annotationPlugin,
);

interface SweepPoint {
  value: number;
  gap: number;
}

interface GapSensitivityChartProps {
  results: CalculationResults;
  inputs: RetirementInputs;
}

// ── Sweep functions (pure, no React) ────────────────────────

function linspace(start: number, end: number, n: number): number[] {
  if (n <= 1) return [start];
  const step = (end - start) / (n - 1);
  return Array.from({ length: n }, (_, i) => start + i * step);
}

function sweepSip(
  inputs: RetirementInputs,
  weightedInflation: number,
  requiredTarget: number,
  values: number[],
): SweepPoint[] {
  return values.map((v) => {
    const modified = { ...inputs, monthly_sip: v };
    const projected = computeProjectedCorpus(modified, weightedInflation);
    return { value: v, gap: requiredTarget - projected.total_nominal };
  });
}

function sweepStepUp(
  inputs: RetirementInputs,
  weightedInflation: number,
  requiredTarget: number,
  values: number[],
): SweepPoint[] {
  return values.map((v) => {
    const modified = { ...inputs, annual_step_up: v };
    const projected = computeProjectedCorpus(modified, weightedInflation);
    return { value: v, gap: requiredTarget - projected.total_nominal };
  });
}

function sweepRetirementAge(
  inputs: RetirementInputs,
  values: number[],
): SweepPoint[] {
  return values.map((retAge) => {
    const nYears = retAge - inputs.current_age;
    if (nYears <= 0) return { value: retAge, gap: 0 };

    const expense = projectExpenses(
      inputs.monthly_current_expense,
      inputs.discretionary_ratio,
      inputs.general_inflation_rate,
      inputs.lifestyle_inflation_premium,
      nYears,
    );
    const required = computeRequiredCorpus(
      expense.annual_expense_at_retirement,
      inputs.safe_withdrawal_rate,
      inputs.post_retirement_return,
      expense.weighted_inflation,
      retAge,
      inputs.life_expectancy,
      inputs.retirement_buffer_years,
      inputs.longevity_buffer_pct,
    );
    const modified = { ...inputs, target_retirement_age: retAge };
    const projected = computeProjectedCorpus(modified, expense.weighted_inflation);
    const target = Math.max(required.swr.total, required.annuity.total);
    return { value: retAge, gap: target - projected.total_nominal };
  });
}

function sweepExpense(
  inputs: RetirementInputs,
  projectedNominal: number,
  values: number[],
): SweepPoint[] {
  const nYears = inputs.target_retirement_age - inputs.current_age;
  return values.map((exp) => {
    const expense = projectExpenses(
      exp,
      inputs.discretionary_ratio,
      inputs.general_inflation_rate,
      inputs.lifestyle_inflation_premium,
      nYears,
    );
    const required = computeRequiredCorpus(
      expense.annual_expense_at_retirement,
      inputs.safe_withdrawal_rate,
      inputs.post_retirement_return,
      expense.weighted_inflation,
      inputs.target_retirement_age,
      inputs.life_expectancy,
      inputs.retirement_buffer_years,
      inputs.longevity_buffer_pct,
    );
    const target = Math.max(required.swr.total, required.annuity.total);
    return { value: exp, gap: target - projectedNominal };
  });
}

// ── Mini chart sub-component ────────────────────────────────

interface MiniGapChartProps {
  title: string;
  data: SweepPoint[];
  currentValue: number;
  xFormatter: (v: number) => string;
}

function MiniGapChart({ title, data, currentValue, xFormatter }: MiniGapChartProps) {
  // Find the index closest to the current value
  const currentIdx = useMemo(
    () =>
      data.reduce(
        (best, d, i, arr) =>
          Math.abs(d.value - currentValue) < Math.abs(arr[best].value - currentValue)
            ? i
            : best,
        0,
      ),
    [data, currentValue],
  );

  const chartData = useMemo(
    (): ChartData<'line'> => ({
      labels: data.map((d) => xFormatter(d.value)),
      datasets: [
        {
          label: 'Gap',
          data: data.map((d) => d.gap),
          borderColor: 'oklch(0.457 0.24 277.023)',
          borderWidth: 2,
          tension: 0.3,
          fill: {
            target: 'origin',
            above: 'oklch(0.577 0.245 27.325 / 0.12)', // red for shortfall
            below: 'oklch(0.627 0.194 149.214 / 0.12)', // green for surplus
          },
          pointRadius: data.map((_, i) => (i === currentIdx ? 6 : 0)),
          pointBackgroundColor: data.map((_, i) =>
            i === currentIdx ? 'oklch(0.457 0.24 277.023)' : 'transparent',
          ),
          pointBorderColor: data.map((_, i) =>
            i === currentIdx ? 'white' : 'transparent',
          ),
          pointBorderWidth: data.map((_, i) => (i === currentIdx ? 2 : 0)),
          pointHoverRadius: 5,
        },
      ],
    }),
    [data, currentIdx, xFormatter],
  );

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleFont: { family: 'Inter, sans-serif', size: 11 },
          bodyFont: { family: 'JetBrains Mono, monospace', size: 11 },
          padding: 8,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              return `${title}: ${xFormatter(data[idx].value)}`;
            },
            label: (item) => {
              const gap = item.raw as number;
              if (gap > 0) return ` Shortfall: ${formatINR(gap)}`;
              if (gap < 0) return ` Surplus: ${formatINR(Math.abs(gap))}`;
              return ' Exactly funded';
            },
          },
        },
        annotation: {
          annotations: {
            zeroLine: {
              type: 'line' as const,
              yMin: 0,
              yMax: 0,
              borderColor: 'oklch(0.554 0.022 257.417 / 0.5)',
              borderWidth: 1,
              borderDash: [4, 3],
              label: {
                display: true,
                content: 'Funded',
                position: 'end' as const,
                backgroundColor: 'transparent',
                color: 'oklch(0.554 0.022 257.417)',
                font: { family: 'Inter, sans-serif', size: 9 },
                padding: 2,
              },
            },
          },
        },
      },
      scales: {
        x: {
          ticks: {
            font: { family: 'Inter, sans-serif', size: 9 },
            maxTicksLimit: 6,
            maxRotation: 0,
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.3)' },
        },
        y: {
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 9 },
            callback: (value) => formatINRCompact(value as number),
            maxTicksLimit: 5,
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.3)' },
        },
      },
    }),
    [title, data, xFormatter],
  );

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <div className="h-[200px]">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
}

// ── Main component ──────────────────────────────────────────

export function GapSensitivityChart({ results, inputs }: GapSensitivityChartProps) {
  const [expanded, setExpanded] = useState(false);

  const weightedInflation = results.expense.weighted_inflation;
  const requiredTarget = Math.max(
    results.required.swr.total,
    results.required.annuity.total,
  );
  const projectedNominal = results.projected.total_nominal;

  // Generate sweep data for all 4 parameters
  const sipSweep = useMemo(() => {
    const maxSip = Math.max(inputs.monthly_sip * 5, 100000);
    const values = linspace(0, maxSip, 15).map(Math.round);
    return sweepSip(inputs, weightedInflation, requiredTarget, values);
  }, [inputs, weightedInflation, requiredTarget]);

  const stepUpSweep = useMemo(() => {
    const values = linspace(0, 50, 15).map((v) => Math.round(v * 10) / 10);
    return sweepStepUp(inputs, weightedInflation, requiredTarget, values);
  }, [inputs, weightedInflation, requiredTarget]);

  const retAgeSweep = useMemo(() => {
    const minAge = inputs.current_age + 5;
    const maxAge = Math.min(inputs.current_age + 45, inputs.life_expectancy - 1);
    if (minAge >= maxAge) return [];
    const values = linspace(minAge, maxAge, Math.min(maxAge - minAge + 1, 20)).map(
      Math.round,
    );
    // Deduplicate after rounding
    const unique = [...new Set(values)];
    return sweepRetirementAge(inputs, unique);
  }, [inputs]);

  const expenseSweep = useMemo(() => {
    const minExp = inputs.monthly_current_expense * 0.5;
    const maxExp = inputs.monthly_current_expense * 2.0;
    const values = linspace(minExp, maxExp, 15).map(Math.round);
    return sweepExpense(inputs, projectedNominal, values);
  }, [inputs, projectedNominal]);

  const formatSip = (v: number) => formatINRCompact(v);
  const formatStepUp = (v: number) => `${v.toFixed(0)}%`;
  const formatAge = (v: number) => `${Math.round(v)}`;
  const formatExpense = (v: number) => formatINRCompact(v);

  const content = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <MiniGapChart
        title="Monthly SIP"
        data={sipSweep}
        currentValue={inputs.monthly_sip}
        xFormatter={formatSip}
      />
      <MiniGapChart
        title="Annual Step-Up %"
        data={stepUpSweep}
        currentValue={inputs.annual_step_up}
        xFormatter={formatStepUp}
      />
      {retAgeSweep.length > 0 && (
        <MiniGapChart
          title="Retirement Age"
          data={retAgeSweep}
          currentValue={inputs.target_retirement_age}
          xFormatter={formatAge}
        />
      )}
      <MiniGapChart
        title="Monthly Expenses"
        data={expenseSweep}
        currentValue={inputs.monthly_current_expense}
        xFormatter={formatExpense}
      />
    </div>
  );

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Sensitivity Analysis
              </h3>
              <p className="text-xs text-muted-foreground">
                What moves the needle? See how changing each input affects your gap.
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setExpanded(true)}
              aria-label="Expand chart"
              className="h-8 w-8"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
          {content}
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Sensitivity Analysis — What Moves the Needle?"
      >
        <div className="h-full overflow-y-auto p-2">{content}</div>
      </ChartModal>
    </>
  );
}
