/**
 * Nominal vs Real Corpus — Line chart with inflation erosion shading.
 *
 * Shows two lines (nominal corpus and real/inflation-adjusted corpus)
 * across the entire lifetime, with the area between filled to
 * visualize the value lost to inflation.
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
import annotationPlugin from 'chartjs-plugin-annotation';
import { Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChartModal } from '@/components/charts/ChartModal';
import type { CalculationResults } from '@/hooks/useCalculation';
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

interface NominalVsRealChartProps {
  results: CalculationResults;
}

export function NominalVsRealChart({ results }: NominalVsRealChartProps) {
  const [expanded, setExpanded] = useState(false);
  const { yearByYear } = results;

  const retirementAge = useMemo(() => {
    const entry = yearByYear.find((e) => e.phase === 'drawdown');
    return entry ? entry.age - 1 : yearByYear[yearByYear.length - 1].age;
  }, [yearByYear]);

  const chartData = useMemo(() => {
    const labels = yearByYear.map((e) => e.age.toString());

    return {
      labels,
      datasets: [
        {
          label: 'Nominal Corpus',
          data: yearByYear.map((e) => e.corpus_nominal),
          borderColor: 'oklch(0.457 0.24 277.023)',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2.5,
        },
        {
          label: 'Real Corpus (Today\'s value)',
          data: yearByYear.map((e) => e.corpus_real),
          borderColor: 'oklch(0.488 0.149 178.961)', // teal-600
          backgroundColor: 'transparent',
          fill: {
            target: 0, // Fill toward dataset 0 (Nominal)
            above: 'transparent',
            below: 'oklch(0.654 0.182 26.152 / 0.10)', // light red-orange for inflation erosion
          },
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
      ],
    };
  }, [yearByYear]);

  const options = useMemo((): ChartOptions<'line'> => {
    return {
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
              const entry = yearByYear[idx];
              return `Age ${entry.age} (Year ${entry.year})`;
            },
            label: (item) => {
              const val = item.raw as number | null;
              if (val == null) return '';
              return ` ${item.dataset.label}: ${formatINR(val)}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx == null) return '';
              const entry = yearByYear[idx];
              const nominal = entry.corpus_nominal;
              const real = entry.corpus_real;
              if (nominal <= 0) return '';
              const erosionPct = ((nominal - real) / nominal * 100).toFixed(1);
              return `\n Inflation erosion: ${formatINR(nominal - real)} (${erosionPct}%)`;
            },
          },
        },
        annotation: {
          annotations: {
            retirementLine: {
              type: 'line' as const,
              xMin: retirementAge.toString(),
              xMax: retirementAge.toString(),
              borderColor: 'oklch(0.554 0.022 257.417 / 0.5)',
              borderWidth: 1.5,
              borderDash: [6, 3],
              label: {
                display: true,
                content: 'Retirement',
                position: 'start' as const,
                backgroundColor: 'oklch(0.968 0.007 264.536)',
                color: 'oklch(0.554 0.022 257.417)',
                font: { family: 'Inter, sans-serif', size: 11, weight: 500 as const },
                padding: 4,
              },
            },
          },
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: 'Age',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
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
            text: 'Corpus (INR)',
            font: { family: 'Inter, sans-serif', size: 12, weight: 500 as const },
          },
          ticks: {
            font: { family: 'JetBrains Mono, monospace', size: 11 },
            callback: (value) => formatINRCompact(value as number),
          },
          grid: { color: 'oklch(0.929 0.013 255.508 / 0.5)' },
          beginAtZero: true,
        },
      },
    };
  }, [yearByYear, retirementAge]);

  if (yearByYear.length === 0) return null;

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
              Nominal vs Real Corpus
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
          <p className="mb-2 text-xs text-muted-foreground">
            The shaded area shows purchasing power lost to inflation over time.
          </p>
          <div className="h-[350px]">{chart}</div>
        </CardContent>
      </Card>

      <ChartModal
        open={expanded}
        onClose={() => setExpanded(false)}
        title="Nominal vs Real Corpus"
      >
        {chart}
      </ChartModal>
    </>
  );
}
