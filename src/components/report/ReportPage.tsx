/**
 * Full-page report view opened in a new tab.
 *
 * Reads results + inputs from localStorage, renders a comprehensive
 * print-friendly report with inputs, formulas (KaTeX), calculation
 * walkthroughs, charts, and plain-English explanations.
 *
 * The user can Ctrl+P to save as PDF.
 */

import { useEffect, useState, useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

import type { RetirementInputs, YearProjectionEntry } from '@/finance/types';
import type { CalculationResults } from '@/hooks/useCalculation';
import { formatINR, formatPercent, formatYears } from '@/lib/format';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  BarElement,
  BarController,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
import { Line, Chart } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { formatINRCompact } from '@/lib/format';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  LineController,
  BarElement,
  BarController,
  Filler,
  Tooltip,
  Legend,
  annotationPlugin,
);

// ─── Helpers ──────────────────────────────────────────────────

/** Render a LaTeX string to HTML */
function tex(latex: string): string {
  return katex.renderToString(latex, { throwOnError: false, displayMode: false });
}

/** Render display-mode LaTeX to HTML */
function texBlock(latex: string): string {
  return katex.renderToString(latex, { throwOnError: false, displayMode: true });
}

/** Block (display) KaTeX component */
function KBlock({ children }: { children: string }) {
  return (
    <div
      className="report-formula"
      dangerouslySetInnerHTML={{ __html: texBlock(children) }}
    />
  );
}

/** Styled formula block: label, expression = result */
function Formula({
  label,
  expression,
  result,
}: {
  label: string;
  expression: string;
  result: string;
}) {
  return (
    <div className="report-calc-step">
      <span className="report-calc-label">{label}:</span>{' '}
      <span dangerouslySetInnerHTML={{ __html: tex(expression) }} />{' '}
      <span className="report-calc-result">= {result}</span>
    </div>
  );
}

/** Format a number with commas (Indian system) for display */
function fmtNum(n: number): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/** Section wrapper */
function Section({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="report-section">
      <h2>
        {number}. {title}
      </h2>
      {children}
    </section>
  );
}

/** Explanation paragraph for non-finance readers */
function Explain({ children }: { children: React.ReactNode }) {
  return <div className="report-explain">{children}</div>;
}

// ─── Main Component ───────────────────────────────────────────

export function ReportPage() {
  const [data, setData] = useState<{
    results: CalculationResults;
    inputs: RetirementInputs;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('report-data');
      if (raw) {
        const parsed = JSON.parse(raw);
        setData(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  if (!data) {
    return (
      <div className="report-page">
        <p style={{ padding: '4rem', textAlign: 'center', color: '#666' }}>
          No report data found. Please generate a report from the calculator.
        </p>
      </div>
    );
  }

  const { results, inputs } = data;
  return <ReportContent results={results} inputs={inputs} />;
}

function ReportContent({
  results,
  inputs,
}: {
  results: CalculationResults;
  inputs: RetirementInputs;
}) {
  const nYears = inputs.target_retirement_age - inputs.current_age;
  const retYears = inputs.life_expectancy - inputs.target_retirement_age;
  const isSurplus = results.gap.is_surplus;
  const higherRequired = Math.max(
    results.required.swr.total,
    results.required.annuity.total,
  );

  return (
    <div className="report-page">
      {/* ── Header ──────────────────────────────────────── */}
      <header className="report-header">
        <h1>Retirement Corpus Plan</h1>
        <p className="report-date">
          Generated on {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} at{' '}
          {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </p>
        <div className={`report-verdict ${isSurplus ? 'surplus' : 'deficit'}`}>
          {isSurplus ? 'On Track' : 'Action Needed'}
        </div>
        <div className="report-summary-row">
          <div className="report-summary-item">
            <span className="report-summary-label">Required Corpus</span>
            <span className="report-summary-value">{formatINR(higherRequired)}</span>
          </div>
          <div className="report-summary-item">
            <span className="report-summary-label">Projected Corpus</span>
            <span className="report-summary-value">{formatINR(results.projected.total_nominal)}</span>
          </div>
          <div className={`report-summary-item ${isSurplus ? 'surplus' : 'deficit'}`}>
            <span className="report-summary-label">{isSurplus ? 'Surplus' : 'Shortfall'}</span>
            <span className="report-summary-value">{formatINR(Math.abs(results.gap.gap))}</span>
          </div>
        </div>
      </header>

      {/* ── Section 1: Your Inputs ─────────────────────── */}
      <Section number={1} title="Your Inputs">
        <Explain>
          These are the values you entered into the calculator. They form the basis for all
          projections and calculations in this report.
        </Explain>

        <h3>Demographics</h3>
        <table className="report-table">
          <tbody>
            <tr><td>Current Age</td><td>{inputs.current_age} years</td></tr>
            <tr><td>Target Retirement Age</td><td>{inputs.target_retirement_age} years</td></tr>
            <tr><td>Life Expectancy</td><td>{inputs.life_expectancy} years</td></tr>
            <tr><td>Years to Retirement</td><td>{nYears} years</td></tr>
            <tr><td>Years in Retirement</td><td>{retYears} years</td></tr>
          </tbody>
        </table>

        <h3>Expenses &amp; Inflation</h3>
        <table className="report-table">
          <tbody>
            <tr><td>Monthly Current Expense</td><td>{formatINR(inputs.monthly_current_expense)}</td></tr>
            <tr><td>Discretionary Ratio</td><td>{(inputs.discretionary_ratio * 100).toFixed(0)}%</td></tr>
            <tr><td>General Inflation Rate</td><td>{formatPercent(inputs.general_inflation_rate)} p.a.</td></tr>
            <tr><td>Lifestyle Inflation Premium</td><td>{formatPercent(inputs.lifestyle_inflation_premium)} p.a.</td></tr>
          </tbody>
        </table>

        <h3>Returns &amp; Risk</h3>
        <table className="report-table">
          <tbody>
            <tr><td>Pre-Retirement Return</td><td>{formatPercent(inputs.pre_retirement_return)} p.a.</td></tr>
            <tr><td>Post-Retirement Return</td><td>{formatPercent(inputs.post_retirement_return)} p.a.</td></tr>
            <tr><td>Safe Withdrawal Rate (SWR)</td><td>{formatPercent(inputs.safe_withdrawal_rate)} p.a.</td></tr>
          </tbody>
        </table>

        <h3>Contributions</h3>
        <table className="report-table">
          <tbody>
            <tr><td>Current Corpus</td><td>{formatINR(inputs.current_corpus)}</td></tr>
            <tr><td>Monthly SIP</td><td>{formatINR(inputs.monthly_sip)}</td></tr>
            <tr><td>Annual Step-Up</td><td>{formatPercent(inputs.annual_step_up)}</td></tr>
            {inputs.one_time_inflows.length > 0 && (
              <tr>
                <td>One-Time Inflows</td>
                <td>
                  {inputs.one_time_inflows.map((inf, i) => (
                    <div key={i}>{formatINR(inf.amount)} in year {inf.year_from_now}</div>
                  ))}
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {inputs.epf_enabled && (
          <>
            <h3>EPF (Employee Provident Fund)</h3>
            <table className="report-table">
              <tbody>
                <tr><td>Current Balance</td><td>{formatINR(inputs.epf_current_balance)}</td></tr>
                <tr><td>Employee Contribution</td><td>{formatPercent(inputs.employee_pct_of_basic)} of basic</td></tr>
                <tr><td>Employer Contribution</td><td>{formatPercent(inputs.employer_pct_of_basic)} of basic</td></tr>
                <tr><td>Annual Basic Salary</td><td>{formatINR(inputs.annual_basic)}</td></tr>
                <tr><td>EPF Interest Rate</td><td>{formatPercent(inputs.epf_interest_rate)} p.a.</td></tr>
              </tbody>
            </table>
          </>
        )}

        {inputs.nps_enabled && (
          <>
            <h3>NPS (National Pension System)</h3>
            <table className="report-table">
              <tbody>
                <tr><td>Current Balance</td><td>{formatINR(inputs.nps_current_balance)}</td></tr>
                <tr><td>Annual Contribution</td><td>{formatINR(inputs.nps_annual_contribution)}</td></tr>
                <tr><td>Expected Return</td><td>{formatPercent(inputs.nps_expected_return)} p.a.</td></tr>
              </tbody>
            </table>
          </>
        )}

        {inputs.tax_regime !== 'none' && (
          <>
            <h3>Tax</h3>
            <table className="report-table">
              <tbody>
                <tr><td>Tax Regime</td><td>{inputs.tax_regime === 'old' ? 'Old Regime' : 'New Regime'}</td></tr>
                <tr><td>Tax Drag</td><td>{formatPercent(inputs.tax_drag_pct)}</td></tr>
              </tbody>
            </table>
          </>
        )}

        <h3>Safety Buffers</h3>
        <table className="report-table">
          <tbody>
            <tr><td>Retirement Buffer</td><td>{inputs.retirement_buffer_years} extra years of expenses</td></tr>
            <tr><td>Longevity Buffer</td><td>{formatPercent(inputs.longevity_buffer_pct)} additional corpus</td></tr>
          </tbody>
        </table>
      </Section>

      {/* ── Section 2: Expense Projection ──────────────── */}
      <Section number={2} title="Expense Projection at Retirement">
        <Explain>
          Your current monthly expense is split into two parts: non-discretionary (essentials like
          rent, groceries, utilities) and discretionary (dining out, travel, entertainment). Each
          grows at a different inflation rate because lifestyle expenses tend to inflate faster
          than essentials.
        </Explain>

        <p>
          Your monthly expense of <strong>{formatINR(inputs.monthly_current_expense)}</strong> is split as:
        </p>
        <ul>
          <li>
            <strong>{((1 - inputs.discretionary_ratio) * 100).toFixed(0)}%</strong> non-discretionary =
            {' '}{formatINR(inputs.monthly_current_expense * (1 - inputs.discretionary_ratio))}/month
          </li>
          <li>
            <strong>{(inputs.discretionary_ratio * 100).toFixed(0)}%</strong> discretionary =
            {' '}{formatINR(inputs.monthly_current_expense * inputs.discretionary_ratio)}/month
          </li>
        </ul>

        <p>Each portion is compounded at its respective inflation rate over {nYears} years:</p>

        <KBlock>{`\\text{Non-discretionary at retirement} = ${fmtNum(Math.round(inputs.monthly_current_expense * (1 - inputs.discretionary_ratio)))} \\times (1 + ${(inputs.general_inflation_rate / 100).toFixed(2)})^{${nYears}}`}</KBlock>

        <Formula
          label="Non-discretionary (monthly)"
          expression={`${fmtNum(Math.round(inputs.monthly_current_expense * (1 - inputs.discretionary_ratio)))} \\times ${(Math.pow(1 + inputs.general_inflation_rate / 100, nYears)).toFixed(2)}`}
          result={formatINR(results.expense.monthly_non_discretionary)}
        />

        <KBlock>{`\\text{Discretionary at retirement} = ${fmtNum(Math.round(inputs.monthly_current_expense * inputs.discretionary_ratio))} \\times (1 + ${((inputs.general_inflation_rate + inputs.lifestyle_inflation_premium) / 100).toFixed(2)})^{${nYears}}`}</KBlock>

        <Formula
          label="Discretionary (monthly)"
          expression={`${fmtNum(Math.round(inputs.monthly_current_expense * inputs.discretionary_ratio))} \\times ${(Math.pow(1 + (inputs.general_inflation_rate + inputs.lifestyle_inflation_premium) / 100, nYears)).toFixed(2)}`}
          result={formatINR(results.expense.monthly_discretionary)}
        />

        <Formula
          label="Total annual expense at retirement"
          expression={`(${formatINR(results.expense.monthly_non_discretionary)} + ${formatINR(results.expense.monthly_discretionary)}) \\times 12`}
          result={formatINR(results.expense.annual_expense_at_retirement)}
        />

        <Formula
          label="Weighted inflation"
          expression={`${(inputs.general_inflation_rate / 100).toFixed(2)} \\times ${(1 - inputs.discretionary_ratio).toFixed(1)} + ${((inputs.general_inflation_rate + inputs.lifestyle_inflation_premium) / 100).toFixed(2)} \\times ${inputs.discretionary_ratio.toFixed(1)}`}
          result={`${(results.expense.weighted_inflation * 100).toFixed(1)}% p.a.`}
        />

        <Explain>
          <strong>What this means:</strong> By the time you retire in {nYears} years, your current monthly
          expense of {formatINR(inputs.monthly_current_expense)} will have grown to approximately{' '}
          {formatINR((results.expense.monthly_non_discretionary + results.expense.monthly_discretionary))}/month,
          or {formatINR(results.expense.annual_expense_at_retirement)}/year. This is the baseline
          your retirement corpus must sustain.
        </Explain>
      </Section>

      {/* ── Section 3: Required Corpus ─────────────────── */}
      <Section number={3} title="How Much Corpus Do You Need?">
        <Explain>
          We compute the required corpus using two independent methods. Comparing both gives you
          a more robust picture of how much you need:
        </Explain>

        <h3>Method A: Safe Withdrawal Rate (SWR)</h3>
        <p>
          The SWR method asks: <em>"How large must my corpus be so that withdrawing {formatPercent(inputs.safe_withdrawal_rate)}/year covers my expenses?"</em>
        </p>
        <KBlock>{`\\text{Required Corpus}_{\\text{SWR}} = \\frac{\\text{Annual Expense}}{\\text{SWR}} = \\frac{${fmtNum(Math.round(results.expense.annual_expense_at_retirement))}}{${(inputs.safe_withdrawal_rate / 100).toFixed(2)}}`}</KBlock>
        <Formula
          label="Base corpus (SWR)"
          expression={`\\frac{${fmtNum(Math.round(results.expense.annual_expense_at_retirement))}}{${(inputs.safe_withdrawal_rate / 100).toFixed(2)}}`}
          result={formatINR(results.required.swr.base_corpus)}
        />

        <h3>Method B: Present Value of Real Annuity</h3>
        <p>
          The annuity method calculates the lump sum needed today (at retirement) to fund
          inflation-adjusted withdrawals for exactly {retYears} years.
        </p>
        {(() => {
          const postReturn = inputs.post_retirement_return / 100;
          const wInf = results.expense.weighted_inflation;
          const realReturn = (1 + postReturn) / (1 + wInf) - 1;
          return (
            <>
              <KBlock>{`r_{\\text{real}} = \\frac{1 + r_{\\text{nominal}}}{1 + \\pi} - 1 = \\frac{1 + ${postReturn.toFixed(2)}}{1 + ${wInf.toFixed(3)}} - 1 = ${(realReturn * 100).toFixed(2)}\\%`}</KBlock>
              {realReturn > 0 ? (
                <KBlock>{`\\text{PV}_{\\text{annuity}} = \\text{Expense} \\times \\frac{1 - (1 + r_{\\text{real}})^{-n}}{r_{\\text{real}}} = ${fmtNum(Math.round(results.expense.annual_expense_at_retirement))} \\times \\frac{1 - (1 + ${realReturn.toFixed(4)})^{-${retYears}}}{${realReturn.toFixed(4)}}`}</KBlock>
              ) : (
                <p>Since the real return is zero or negative, the fallback is: Expense x Retirement Years.</p>
              )}
            </>
          );
        })()}
        <Formula
          label="Base corpus (Annuity)"
          expression={`\\text{PV of } ${retYears} \\text{ years of inflation-adjusted withdrawals}`}
          result={formatINR(results.required.annuity.base_corpus)}
        />

        <h3>Safety Buffers Applied</h3>
        <p>
          To both methods, we add safety margins:
        </p>
        <ul>
          <li><strong>Retirement buffer:</strong> {inputs.retirement_buffer_years} extra years of expenses = {formatINR(results.required.swr.buffer_years_amount)}</li>
          <li><strong>Longevity buffer:</strong> {formatPercent(inputs.longevity_buffer_pct)} additional corpus to protect against living longer than expected</li>
        </ul>

        <KBlock>{`\\text{Final Required} = \\text{Base} \\times (1 + ${(inputs.longevity_buffer_pct / 100).toFixed(2)}) + \\text{Buffer Years Amount}`}</KBlock>

        <table className="report-table">
          <thead>
            <tr><th>Method</th><th>Base Corpus</th><th>Buffer (Years)</th><th>Buffer (Longevity)</th><th>Total Required</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>SWR</td>
              <td>{formatINR(results.required.swr.base_corpus)}</td>
              <td>{formatINR(results.required.swr.buffer_years_amount)}</td>
              <td>{formatINR(results.required.swr.longevity_buffer_amount)}</td>
              <td><strong>{formatINR(results.required.swr.total)}</strong></td>
            </tr>
            <tr>
              <td>Annuity</td>
              <td>{formatINR(results.required.annuity.base_corpus)}</td>
              <td>{formatINR(results.required.annuity.buffer_years_amount)}</td>
              <td>{formatINR(results.required.annuity.longevity_buffer_amount)}</td>
              <td><strong>{formatINR(results.required.annuity.total)}</strong></td>
            </tr>
          </tbody>
        </table>

        <Explain>
          <strong>What this means:</strong> You need between {formatINR(Math.min(results.required.swr.total, results.required.annuity.total))} and{' '}
          {formatINR(Math.max(results.required.swr.total, results.required.annuity.total))} at retirement to sustain your lifestyle
          for {retYears} years. The higher figure ({results.required.swr.total > results.required.annuity.total ? 'SWR' : 'Annuity'} method)
          is a more conservative target.
        </Explain>
      </Section>

      {/* ── Section 4: Projected Corpus ────────────────── */}
      <Section number={4} title="What Will You Have at Retirement?">
        <Explain>
          This section shows how your current savings and ongoing investments will grow over
          the next {nYears} years at your assumed pre-retirement return of {formatPercent(inputs.pre_retirement_return)} p.a.
        </Explain>

        {inputs.current_corpus > 0 && (
          <>
            <h3>Current Corpus Growth</h3>
            <KBlock>{`\\text{FV} = \\text{PV} \\times (1 + r)^n = ${fmtNum(inputs.current_corpus)} \\times (1 + ${(inputs.pre_retirement_return / 100).toFixed(2)})^{${nYears}}`}</KBlock>
            <Formula
              label="FV of current corpus"
              expression={`${formatINR(inputs.current_corpus)} \\times ${Math.pow(1 + inputs.pre_retirement_return / 100, nYears).toFixed(2)}`}
              result={formatINR(results.projected.fv_current_corpus)}
            />
          </>
        )}

        {inputs.monthly_sip > 0 && (
          <>
            <h3>SIP with Annual Step-Up</h3>
            <p>
              Your monthly SIP of {formatINR(inputs.monthly_sip)} grows by {formatPercent(inputs.annual_step_up)} each year.
              By year {nYears}, your monthly SIP will be {formatINR(inputs.monthly_sip * Math.pow(1 + inputs.annual_step_up / 100, nYears - 1))}/month.
            </p>
            <KBlock>{`\\text{For each year } y: \\quad \\text{SIP}_y = ${fmtNum(inputs.monthly_sip)} \\times (1 + ${(inputs.annual_step_up / 100).toFixed(2)})^y`}</KBlock>
            <KBlock>{`\\text{Year's FV} = \\text{SIP}_y \\times \\frac{(1+r_m)^{12} - 1}{r_m} \\times (1+r)^{n-y-1}`}</KBlock>
            <Formula
              label="Total FV of SIP"
              expression={`\\sum_{y=0}^{${nYears - 1}} \\text{FV of year } y`}
              result={formatINR(results.projected.fv_sip)}
            />
            <Explain>
              Each year, 12 monthly payments are invested and compounded. The total from earlier years compounds
              for longer, creating a snowball effect. The step-up means you invest more each year as your income grows.
            </Explain>
          </>
        )}

        {inputs.epf_enabled && results.projected.epf_balance > 0 && (
          <>
            <h3>EPF Balance at Retirement</h3>
            <p>
              Employee ({formatPercent(inputs.employee_pct_of_basic)}) + Employer ({formatPercent(inputs.employer_pct_of_basic)})
              contributions on annual basic of {formatINR(inputs.annual_basic)}, compounding at {formatPercent(inputs.epf_interest_rate)} p.a.
            </p>
            <Formula
              label="EPF at retirement"
              expression={`\\text{Iterative: balance + contributions each year, compounded at } ${formatPercent(inputs.epf_interest_rate)}`}
              result={formatINR(results.projected.epf_balance)}
            />
          </>
        )}

        {inputs.nps_enabled && results.projected.nps_balance > 0 && (
          <>
            <h3>NPS Balance at Retirement</h3>
            <p>
              Annual contribution of {formatINR(inputs.nps_annual_contribution)} compounding at {formatPercent(inputs.nps_expected_return)} p.a.
            </p>
            <Formula
              label="NPS at retirement"
              expression={`\\text{Iterative: balance + } ${formatINR(inputs.nps_annual_contribution)} \\text{/year, compounded at } ${formatPercent(inputs.nps_expected_return)}`}
              result={formatINR(results.projected.nps_balance)}
            />
          </>
        )}

        {results.projected.fv_one_time_inflows > 0 && (
          <>
            <h3>One-Time Inflows</h3>
            {inputs.one_time_inflows.map((inf, i) => {
              const remYears = nYears - inf.year_from_now;
              return (
                <Formula
                  key={i}
                  label={`Inflow in year ${inf.year_from_now}`}
                  expression={`${formatINR(inf.amount)} \\times (1 + ${(inputs.pre_retirement_return / 100).toFixed(2)})^{${remYears}}`}
                  result={formatINR(inf.amount * Math.pow(1 + inputs.pre_retirement_return / 100, remYears))}
                />
              );
            })}
          </>
        )}

        <h3>Total Projected Corpus</h3>
        <table className="report-table">
          <tbody>
            {results.projected.fv_current_corpus > 0 && (
              <tr><td>Current Corpus (grown)</td><td>{formatINR(results.projected.fv_current_corpus)}</td></tr>
            )}
            {results.projected.fv_sip > 0 && (
              <tr><td>SIP with Step-Up</td><td>{formatINR(results.projected.fv_sip)}</td></tr>
            )}
            {results.projected.epf_balance > 0 && (
              <tr><td>EPF</td><td>{formatINR(results.projected.epf_balance)}</td></tr>
            )}
            {results.projected.nps_balance > 0 && (
              <tr><td>NPS</td><td>{formatINR(results.projected.nps_balance)}</td></tr>
            )}
            {results.projected.fv_one_time_inflows > 0 && (
              <tr><td>One-Time Inflows</td><td>{formatINR(results.projected.fv_one_time_inflows)}</td></tr>
            )}
            <tr className="report-total-row">
              <td><strong>Total (Nominal)</strong></td>
              <td><strong>{formatINR(results.projected.total_nominal)}</strong></td>
            </tr>
            <tr>
              <td>Total (Inflation-Adjusted)</td>
              <td>{formatINR(results.projected.total_real)}</td>
            </tr>
          </tbody>
        </table>

        <Explain>
          <strong>What this means:</strong> At retirement (age {inputs.target_retirement_age}), you are projected to have{' '}
          {formatINR(results.projected.total_nominal)} in nominal terms. Adjusting for inflation, this is worth{' '}
          {formatINR(results.projected.total_real)} in today's money. The nominal number is what your bank
          statement will show; the real number is its actual purchasing power.
        </Explain>
      </Section>

      {/* ── Section 5: Gap Analysis ────────────────────── */}
      <Section number={5} title="Gap Analysis">
        <p>
          The gap is the difference between what you need and what you are projected to have:
        </p>
        <KBlock>{`\\text{Gap} = \\text{Required Corpus} - \\text{Projected Corpus}`}</KBlock>
        <Formula
          label="Gap"
          expression={`${formatINR(higherRequired)} - ${formatINR(results.projected.total_nominal)}`}
          result={`${results.gap.gap < 0 ? '-' : ''}${formatINR(Math.abs(results.gap.gap))}`}
        />

        <div className={`report-gap-box ${isSurplus ? 'surplus' : 'deficit'}`}>
          <span className="report-gap-label">{isSurplus ? 'Surplus' : 'Shortfall'}</span>
          <span className="report-gap-value">{formatINR(Math.abs(results.gap.gap))}</span>
        </div>

        {isSurplus ? (
          <Explain>
            <strong>Good news!</strong> Your projected corpus exceeds the requirement by{' '}
            {formatINR(Math.abs(results.gap.gap))}. You are on track for a comfortable retirement.
            This surplus provides an additional safety margin beyond the buffers already included.
          </Explain>
        ) : (
          <>
            <Explain>
              Your projected corpus falls short of the requirement. Here are four independent
              ways to close this gap — you can use any one or a combination:
            </Explain>
            <table className="report-table">
              <tbody>
                <tr>
                  <td>Increase monthly SIP by</td>
                  <td>
                    {results.gap.recommendations.additional_monthly_sip != null
                      ? `${formatINR(results.gap.recommendations.additional_monthly_sip)}/month`
                      : 'Not feasible within constraints'}
                  </td>
                </tr>
                <tr>
                  <td>Increase annual step-up to</td>
                  <td>
                    {results.gap.recommendations.required_step_up_pct != null
                      ? formatPercent(results.gap.recommendations.required_step_up_pct)
                      : 'Not feasible within constraints'}
                  </td>
                </tr>
                <tr>
                  <td>Delay retirement by</td>
                  <td>
                    {results.gap.recommendations.additional_retirement_years != null
                      ? formatYears(results.gap.recommendations.additional_retirement_years)
                      : 'Not feasible within constraints'}
                  </td>
                </tr>
                <tr>
                  <td>Reduce monthly expenses by</td>
                  <td>
                    {results.gap.recommendations.expense_reduction_pct != null
                      ? formatPercent(results.gap.recommendations.expense_reduction_pct)
                      : 'Not feasible within constraints'}
                  </td>
                </tr>
              </tbody>
            </table>
            <Explain>
              Each recommendation independently closes the full gap. For example, if you start an
              additional SIP of {results.gap.recommendations.additional_monthly_sip != null ? `${formatINR(results.gap.recommendations.additional_monthly_sip)}/month` : 'the suggested amount'}{' '}
              (on top of your current {formatINR(inputs.monthly_sip)}/month), you would exactly meet the target.
              Combining strategies (e.g., a smaller SIP increase + slightly later retirement) also works.
            </Explain>
          </>
        )}
      </Section>

      {/* ── Section 6: Year-by-Year Table ──────────────── */}
      <YearByYearSection yearByYear={results.yearByYear} retirementAge={inputs.target_retirement_age} />

      {/* ── Section 7: Charts ──────────────────────────── */}
      <ChartsSection results={results} inputs={inputs} />

      {/* ── Footer ──────────────────────────────────────── */}
      <footer className="report-footer">
        <p>This report is for educational purposes only. It is not financial advice.</p>
        <p>Retirement Corpus Calculator &mdash; Generated {new Date().toISOString().slice(0, 10)}</p>
      </footer>
    </div>
  );
}

// ─── Year-by-Year Table ───────────────────────────────────────

function YearByYearSection({
  yearByYear,
  retirementAge,
}: {
  yearByYear: YearProjectionEntry[];
  retirementAge: number;
}) {
  // Show every 5th year, plus year 0, retirement year, and last year
  const displayEntries = useMemo(() => {
    const set = new Set<number>();
    set.add(0); // first
    set.add(yearByYear.length - 1); // last

    // Find retirement year index
    const retIdx = yearByYear.findIndex((e) => e.age === retirementAge);
    if (retIdx >= 0) set.add(retIdx);
    // Year before retirement (last accumulation year)
    if (retIdx > 0) set.add(retIdx - 1);

    // Every 5th year
    for (let i = 0; i < yearByYear.length; i += 5) {
      set.add(i);
    }

    return Array.from(set)
      .sort((a, b) => a - b)
      .map((i) => ({ idx: i, entry: yearByYear[i] }));
  }, [yearByYear, retirementAge]);

  return (
    <Section number={6} title="Year-by-Year Projection">
      <Explain>
        This table shows your corpus at key milestones. During the accumulation phase,
        your corpus grows through investments. After retirement, it is drawn down to fund
        your expenses. A depleted corpus means your savings have run out.
      </Explain>

      <table className="report-table report-year-table">
        <thead>
          <tr>
            <th>Year</th>
            <th>Age</th>
            <th>Phase</th>
            <th>Corpus (Nominal)</th>
            <th>Corpus (Real)</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {displayEntries.map(({ idx, entry }) => {
            const isRetirement = entry.age === retirementAge;
            return (
              <tr
                key={idx}
                className={
                  isRetirement
                    ? 'report-highlight-row'
                    : entry.corpus_depleted
                      ? 'report-depleted-row'
                      : ''
                }
              >
                <td>{entry.year}</td>
                <td>{entry.age}</td>
                <td>{entry.phase === 'accumulation' ? 'Saving' : 'Spending'}</td>
                <td className="report-mono">{formatINR(entry.corpus_nominal)}</td>
                <td className="report-mono">{formatINR(entry.corpus_real)}</td>
                <td>
                  {isRetirement && 'Retirement year'}
                  {entry.corpus_depleted && 'Corpus depleted'}
                  {entry.phase === 'drawdown' &&
                    !entry.corpus_depleted &&
                    entry.annual_expense_withdrawn != null &&
                    `Withdrew ${formatINR(entry.annual_expense_withdrawn)}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

// ─── Charts Section ───────────────────────────────────────────

function ChartsSection({
  results,
  inputs,
}: {
  results: CalculationResults;
  inputs: RetirementInputs;
}) {
  const { yearByYear, required, projected, expense } = results;
  const retirementAge = inputs.target_retirement_age;

  return (
    <Section number={7} title="Visual Projections">
      <Explain>
        The charts below visualize the key projections from this report. Each chart is followed
        by an explanation of what it shows and how to read it.
      </Explain>

      {/* Chart 1: Corpus Growth */}
      <div className="report-chart-block">
        <h3>Corpus Growth Over Time</h3>
        <CorpusGrowthReportChart
          yearByYear={yearByYear}
          required={required}
          retirementAge={retirementAge}
        />
        <Explain>
          This chart shows your corpus trajectory from age {inputs.current_age} to {inputs.life_expectancy}.
          The solid line is your projected corpus. The dashed lines show the required corpus (SWR and
          Annuity methods) starting at retirement age. If the solid line stays above the dashed lines
          after retirement, your corpus is sufficient. The vertical dashed line marks retirement.
        </Explain>
      </div>

      {/* Chart 2: Drawdown */}
      <div className="report-chart-block">
        <h3>Retirement Drawdown</h3>
        <DrawdownReportChart yearByYear={yearByYear} postReturnPct={inputs.post_retirement_return} />
        <Explain>
          This chart zooms into the retirement phase. The blue area is your remaining corpus.
          Green bars show investment returns earned each year. Red bars show expenses withdrawn.
          When the red bars exceed green bars, your corpus is shrinking. If the blue area reaches
          zero, your corpus is depleted before life expectancy.
        </Explain>
      </div>

      {/* Chart 3: Expense Projection */}
      <div className="report-chart-block">
        <h3>Expense vs Sustainable Withdrawal</h3>
        <ExpenseReportChart
          yearByYear={yearByYear}
          swrPct={inputs.safe_withdrawal_rate}
          projectedCorpus={projected.total_nominal}
          expense={expense}
          weightedInflation={expense.weighted_inflation}
        />
        <Explain>
          The red line shows your annual expenses growing with inflation during retirement. The
          green dashed line shows the sustainable withdrawal amount ({formatPercent(inputs.safe_withdrawal_rate)} of
          your projected corpus). If the red line crosses above the green line, your expenses are
          exceeding the sustainable withdrawal rate, which erodes your corpus faster.
        </Explain>
      </div>
    </Section>
  );
}

// ─── Inline Report Charts (no modal, no card wrapper) ─────────

function CorpusGrowthReportChart({
  yearByYear,
  required,
  retirementAge,
}: {
  yearByYear: YearProjectionEntry[];
  required: CalculationResults['required'];
  retirementAge: number;
}) {
  const chartData = useMemo(() => {
    const labels = yearByYear.map((e) => e.age.toString());
    const swrLine = yearByYear.map((e) =>
      e.age >= retirementAge ? required.swr.total : null,
    );
    const annuityLine = yearByYear.map((e) =>
      e.age >= retirementAge ? required.annuity.total : null,
    );

    return {
      labels,
      datasets: [
        {
          label: 'Projected Corpus',
          data: yearByYear.map((e) => e.corpus_nominal),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.08)',
          fill: false,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2.5,
        },
        {
          label: 'Required (SWR)',
          data: swrLine,
          borderColor: '#64748b',
          borderDash: [8, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          borderWidth: 1.5,
        },
        {
          label: 'Required (Annuity)',
          data: annuityLine,
          borderColor: 'rgba(100,116,139,0.6)',
          borderDash: [4, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          borderWidth: 1.5,
        },
      ],
    };
  }, [yearByYear, required, retirementAge]);

  const options = useMemo(
    (): ChartOptions<'line'> => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { bottom: 8 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Inter, sans-serif', size: 11 }, usePointStyle: true, pointStyle: 'line', padding: 16 },
        },
        tooltip: { enabled: false },
        annotation: {
          annotations: {
            retirementLine: {
              type: 'line' as const,
              xMin: retirementAge.toString(),
              xMax: retirementAge.toString(),
              borderColor: 'rgba(100,116,139,0.5)',
              borderWidth: 1.5,
              borderDash: [6, 3],
              label: {
                display: true,
                content: 'Retirement',
                position: 'start' as const,
                backgroundColor: '#f1f5f9',
                color: '#64748b',
                font: { family: 'Inter, sans-serif', size: 10, weight: 500 as const },
                padding: 3,
              },
            },
          },
        },
      },
      scales: {
        x: {
          ticks: { font: { size: 10 }, maxTicksLimit: 12 },
          title: { display: true, text: 'Age', font: { size: 11 } },
        },
        y: {
          ticks: { font: { family: 'JetBrains Mono, monospace', size: 10 }, callback: (v) => formatINRCompact(v as number) },
          title: { display: true, text: 'Corpus (INR)', font: { size: 11 } },
          beginAtZero: true,
        },
      },
    }),
    [retirementAge],
  );

  return (
    <div className="report-chart-container">
      <Line data={chartData} options={options} />
    </div>
  );
}

function DrawdownReportChart({
  yearByYear,
}: {
  yearByYear: YearProjectionEntry[];
  postReturnPct?: number;
}) {
  const drawdown = useMemo(
    () => yearByYear.filter((e) => e.phase === 'drawdown'),
    [yearByYear],
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chartData: any = useMemo(() => {
    const labels = drawdown.map((e) => e.age.toString());
    return {
      labels,
      datasets: [
        {
          type: 'line' as const,
          label: 'Remaining Corpus',
          data: drawdown.map((e) => e.corpus_nominal),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.1)',
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
          yAxisID: 'y',
          order: 0,
        },
        {
          type: 'bar' as const,
          label: 'Returns Earned',
          data: drawdown.map((e) => e.return_earned ?? 0),
          backgroundColor: 'rgba(22,163,74,0.5)',
          borderColor: 'rgba(22,163,74,0.8)',
          borderWidth: 1,
          borderRadius: 2,
          yAxisID: 'y1',
          order: 1,
        },
        {
          type: 'bar' as const,
          label: 'Expenses Withdrawn',
          data: drawdown.map((e) => -(e.annual_expense_withdrawn ?? 0)),
          backgroundColor: 'rgba(220,38,38,0.5)',
          borderColor: 'rgba(220,38,38,0.8)',
          borderWidth: 1,
          borderRadius: 2,
          yAxisID: 'y1',
          order: 2,
        },
      ],
    };
  }, [drawdown]);

  const options: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { bottom: 8 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Inter, sans-serif', size: 11 }, usePointStyle: true, padding: 16 },
        },
        tooltip: { enabled: false },
      },
      scales: {
        x: {
          ticks: { font: { size: 10 }, maxTicksLimit: 12 },
          title: { display: true, text: 'Age', font: { size: 11 } },
        },
        y: {
          type: 'linear' as const,
          display: true,
          position: 'left' as const,
          title: { display: true, text: 'Corpus (INR)', font: { size: 11 } },
          ticks: { font: { family: 'JetBrains Mono, monospace', size: 10 }, callback: (v) => formatINRCompact(v as number) },
          beginAtZero: true,
        },
        y1: {
          type: 'linear' as const,
          display: true,
          position: 'right' as const,
          title: { display: true, text: 'Annual Returns / Expenses (INR)', font: { size: 11 } },
          ticks: { font: { family: 'JetBrains Mono, monospace', size: 10 }, callback: (v) => formatINRCompact(v as number) },
          grid: { drawOnChartArea: false },
        },
      },
    }),
    [],
  );

  if (drawdown.length === 0) return null;

  return (
    <div className="report-chart-container">
      <Chart type="bar" data={chartData} options={options} />
    </div>
  );
}

function ExpenseReportChart({
  yearByYear,
  swrPct,
  projectedCorpus,
  expense,
  weightedInflation,
}: {
  yearByYear: YearProjectionEntry[];
  swrPct: number;
  projectedCorpus: number;
  expense: CalculationResults['expense'];
  weightedInflation: number;
}) {
  const drawdown = useMemo(
    () => yearByYear.filter((e) => e.phase === 'drawdown'),
    [yearByYear],
  );

  const sustainableWithdrawal = projectedCorpus * (swrPct / 100);

  const chartData = useMemo(() => {
    let annualExp = expense.annual_expense_at_retirement;
    const expenseData: number[] = [];
    for (let i = 0; i < drawdown.length; i++) {
      if (i > 0) annualExp *= 1 + weightedInflation;
      expenseData.push(annualExp);
    }

    return {
      labels: drawdown.map((e) => e.age.toString()),
      datasets: [
        {
          label: 'Annual Expense',
          data: expenseData,
          borderColor: '#dc2626',
          backgroundColor: 'rgba(220,38,38,0.08)',
          fill: false,
          tension: 0.3,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: `Sustainable Withdrawal (${swrPct}%)`,
          data: drawdown.map(() => sustainableWithdrawal),
          borderColor: '#16a34a',
          borderDash: [8, 4],
          fill: false,
          tension: 0,
          pointRadius: 0,
          borderWidth: 1.5,
        },
      ],
    };
  }, [drawdown, expense, weightedInflation, sustainableWithdrawal, swrPct]);

  const options: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { bottom: 8 } },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { font: { family: 'Inter, sans-serif', size: 11 }, usePointStyle: true, pointStyle: 'line', padding: 16 },
        },
        tooltip: { enabled: false },
      },
      scales: {
        x: {
          ticks: { font: { size: 10 }, maxTicksLimit: 12 },
          title: { display: true, text: 'Age', font: { size: 11 } },
        },
        y: {
          ticks: { font: { family: 'JetBrains Mono, monospace', size: 10 }, callback: (v) => formatINRCompact(v as number) },
          title: { display: true, text: 'Annual Amount (INR)', font: { size: 11 } },
          beginAtZero: true,
        },
      },
    }),
    [],
  );

  if (drawdown.length === 0) return null;

  return (
    <div className="report-chart-container">
      <Line data={chartData} options={options} />
    </div>
  );
}
