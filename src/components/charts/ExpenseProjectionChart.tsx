/**
 * Expense Projection Chart — Chart.js line chart.
 *
 * Shows annual expenses (growing with inflation) vs SWR-sustainable
 * withdrawal from retirement age to life expectancy.
 */

import { useState, useMemo } from 'react';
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
import { Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartModal } from '@/components/charts/ChartModal';
import type { CalculationResults } from '@/hooks/useCalculation';
import { formatINR, formatINRCompact } from '@/lib/format';
import { Maximize2 } from 'lucide-react';

// Chart.js registrations are already done in CorpusGrowthChart,
// but register again for standalone usage safety.
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
);

interface ExpenseProjectionChartProps {
  results: CalculationResults;
}

export function ExpenseProjectionChart({ results }: ExpenseProjectionChartProps) {
  const [expanded, setExpanded] = useState(false);
  const { yearByYear, projected, required } = results;

  // Filter to drawdown phase only
  const drawdownEntries = useMemo(
    () => yearByYear.filter((e) => e.phase === 'drawdown'),
    [yearByYear],
  );

  // SWR-sustainable withdrawal: projected corpus * SWR (flat line)
  const swrSustainable = useMemo(() => {
    const swr = required.annual_expense / required.swr.base_corpus; // recover SWR rate
    return projected.total_nominal * swr;
  }, [projected, required]);

  const chartData = useMemo(() => {
    const labels = drawdownEntries.map((e) => e.age.toString());

    return {
      labels,
      datasets: [
        {
          label: 'Annual Expense',
          data: drawdownEntries.map((e) => e.annual_expense_withdrawn ?? 0),
          borderColor: 'oklch(0.577 0.245 27.325)', // red-600
          backgroundColor: 'oklch(0.577 0.245 27.325 / 0.08)',
          fill: false,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
        },
        {
          label: 'Sustainable Withdrawal (SWR)',
          data: drawdownEntries.map(() => swrSustainable),
          borderColor: 'oklch(0.627 0.194 149.214)', // green-600
          borderDash: [8, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 1.5,
        },
      ],
    };
  }, [drawdownEntries, swrSustainable]);

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top' as const,
          labels: {
            usePointStyle: true,
            pointStyle: 'line',
            padding: 16,
            font: { family: 'Inter, sans-serif', size: 12 },
          },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleFont: { family: 'Inter, sans-serif', size: 13 },
          bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
          padding: 12,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              const entry = drawdownEntries[idx];
              return `Age ${entry.age}`;
            },
            label: (item) => {
              const val = item.raw as number | null;
              if (val == null) return '';
              return ` ${item.dataset.label}: ${formatINR(val)}`;
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Age',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 },
          },
          ticks: {
            font: { family: 'Inter, sans-serif', size: 11 },
            maxTicksLimit: 15,
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
        },
        y: {
          title: {
            display: true,
            text: 'Annual Amount (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
            callback: (value) => formatINRCompact(value as number),
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
          beginAtZero: true,
        },
      },
    }),
    [drawdownEntries],
  );

  // Don't render if no drawdown data
  if (drawdownEntries.length === 0) return null;

  const chart = (
    <div className="h-full w-full">
      <Line data={chartData} options={options} />
    </div>
  );

  return (
    <>
      <Card>
        <CardContent className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              Expense vs Sustainable Withdrawal
            </h3>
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
          <div className="h-[350px]">{chart}</div>
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Expense vs Sustainable Withdrawal"
      >
        {chart}
      </ChartModal>
    </>
  );
}
