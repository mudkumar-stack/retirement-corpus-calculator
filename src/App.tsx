import { useState, useCallback, useEffect } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRetirementForm } from '@/hooks/useRetirementForm';
import { useInputChanged } from '@/hooks/useInputChanged';
import { DemographicsSection } from '@/components/form/DemographicsSection';
import { ExpenseSection } from '@/components/form/ExpenseSection';
import { ReturnsSection } from '@/components/form/ReturnsSection';
import { ContributionsSection } from '@/components/form/ContributionsSection';
import { EpfSection } from '@/components/form/EpfSection';
import { NpsSection } from '@/components/form/NpsSection';
import { TaxSection } from '@/components/form/TaxSection';
import { BufferSection } from '@/components/form/BufferSection';
import { CalculateButton } from '@/components/form/CalculateButton';
import { ResultsSummary } from '@/components/results/ResultsSummary';
import { RecommendedActions } from '@/components/results/RecommendedActions';
import { InputSummaryBar } from '@/components/results/InputSummaryBar';
import { ExportImport } from '@/components/results/ExportImport';
import { CorpusGrowthChart } from '@/components/charts/CorpusGrowthChart';
import { NominalVsRealChart } from '@/components/charts/NominalVsRealChart';
import { RetirementDrawdownChart } from '@/components/charts/RetirementDrawdownChart';
import { CorpusRunwayChart } from '@/components/charts/CorpusRunwayChart';
import { InflationErosionChart } from '@/components/charts/InflationErosionChart';
import { GapSensitivityChart } from '@/components/charts/GapSensitivityChart';
import { useCalculation } from '@/hooks/useCalculation';
import type { RetirementFormData } from '@/lib/schema';
import type { RetirementInputs } from '@/finance/types';
import { cn } from '@/lib/utils';
import { EyeOff, PenLine, ArrowUp, FileText } from 'lucide-react';

type MobileTab = 'inputs' | 'results';

function App() {
  const { form, justSaved } = useRetirementForm();
  const { hasChanged, hasCalculated, markCalculated } = useInputChanged(form);
  const { results, lastInputs, isCalculating, calculate } = useCalculation();

  // Desktop: whether the form panel is visible
  const [formVisible, setFormVisible] = useState(true);

  // Mobile: which tab is active
  const [mobileTab, setMobileTab] = useState<MobileTab>('inputs');

  // Scroll-to-top FAB visibility
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    function onScroll() {
      setShowScrollTop(window.scrollY > 300);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  function onCalculate(data: RetirementFormData) {
    markCalculated();
    calculate(data as RetirementInputs);
    // Auto-hide form on desktop to show full-width results & charts
    setFormVisible(false);
    // On mobile, switch to results tab after calculation
    setMobileTab('results');
    // Scroll to top so user sees results from the beginning
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const handleRecalculate = useCallback(() => {
    form.handleSubmit(onCalculate)();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);

  const handleGenerateReport = useCallback(() => {
    if (!results || !lastInputs) return;
    localStorage.setItem(
      'report-data',
      JSON.stringify({ results, inputs: lastInputs }),
    );
    window.open(`${window.location.pathname}?report`, '_blank');
  }, [results, lastInputs]);

  const showForm = useCallback(() => {
    setFormVisible(true);
    setMobileTab('inputs');
  }, []);

  const hideForm = useCallback(() => {
    setFormVisible(false);
  }, []);

  // Determine if results-only (full-width) mode is active on desktop
  const isFullWidthResults = !formVisible && results;

  return (
    <TooltipProvider delayDuration={300}>
      <div className="min-h-screen flex flex-col bg-background">
        {/* Header */}
        <header className="border-b bg-card px-6 py-4">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <h1 className="text-xl font-bold text-foreground">
              Retirement Corpus Calculator
            </h1>
            {/* Desktop: Hide/Show Form toggle (only after first calculation) */}
            {hasCalculated && (
              <div className="hidden lg:block">
                {formVisible ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={hideForm}
                    className="text-muted-foreground"
                  >
                    <EyeOff className="h-4 w-4" />
                    Hide Form
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={showForm}>
                    <PenLine className="h-4 w-4" />
                    Edit Inputs
                  </Button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Desktop: Sticky input summary bar when form is hidden */}
        {isFullWidthResults && (
          <div className="hidden lg:block sticky top-0 z-30">
            <InputSummaryBar
              values={form.getValues() as RetirementFormData}
              onShowForm={showForm}
              hasChanged={hasChanged}
              onRecalculate={handleRecalculate}
            />
          </div>
        )}

        {/* Mobile: Tab bar (only shown after first calculation) */}
        {hasCalculated && (
          <div className="lg:hidden border-b bg-card">
            <div className="mx-auto flex max-w-7xl">
              <button
                className={cn(
                  'flex-1 py-3 text-sm font-medium text-center transition-colors border-b-2',
                  mobileTab === 'inputs'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
                onClick={() => setMobileTab('inputs')}
              >
                Inputs
              </button>
              <button
                className={cn(
                  'flex-1 py-3 text-sm font-medium text-center transition-colors border-b-2',
                  mobileTab === 'results'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
                onClick={() => setMobileTab('results')}
              >
                Results
              </button>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8">
          {/* Responsive layout: single grid that adapts */}
          <div
            className={cn(
              'grid gap-8',
              // Desktop: side-by-side when form visible, single-col otherwise
              formVisible
                ? 'lg:grid-cols-[13fr_7fr]'
                : 'lg:grid-cols-1',
              // Mobile: single column always
              'grid-cols-1',
            )}
          >
            {/* Form column — single instance, visibility managed by CSS + state */}
            {/* Desktop: hidden when formVisible=false; Mobile: hidden when on results tab */}
            <div
              className={cn(
                // Desktop: hide when form collapsed
                !formVisible && 'lg:hidden',
                // Mobile: hide when results tab active (after first calc)
                hasCalculated && mobileTab === 'results' && 'max-lg:hidden',
              )}
            >
              <Card>
                <CardContent className="p-4 sm:p-6">
                  <form
                    onSubmit={form.handleSubmit(onCalculate)}
                    className="space-y-6"
                  >
                    <DemographicsSection form={form} />
                    <Separator />
                    <ExpenseSection form={form} />
                    <Separator />
                    <ReturnsSection form={form} />
                    <Separator />
                    <ContributionsSection form={form} />
                    <Separator />
                    <EpfSection form={form} />
                    <Separator />
                    <NpsSection form={form} />
                    <Separator />
                    <TaxSection form={form} />
                    <Separator />
                    <BufferSection form={form} />
                    <Separator />

                    <div className="space-y-2">
                      <CalculateButton
                        hasChanged={hasChanged}
                        hasCalculated={hasCalculated}
                        isCalculating={isCalculating}
                      />
                      <p
                        className={cn(
                          'text-center text-xs text-muted-foreground transition-opacity duration-500',
                          justSaved ? 'opacity-100' : 'opacity-0',
                        )}
                      >
                        Saved
                      </p>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Results column */}
            {/* Desktop: sticky when form is visible; Mobile: hidden when on inputs tab */}
            <div
              className={cn(
                formVisible && 'lg:sticky lg:top-8 lg:self-start',
                // Mobile: hide results when on inputs tab (or before first calc)
                (!hasCalculated || mobileTab === 'inputs') && 'hidden lg:block',
              )}
            >
              {results ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-foreground">Results</h2>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateReport}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Generate Report
                    </Button>
                  </div>
                  <ResultsSummary results={results} fullWidth={!formVisible} />
                  {!results.gap.is_surplus && (
                    <RecommendedActions recommendations={results.gap.recommendations} />
                  )}
                  {/* Charts & export only in full-width mode (form hidden) or on mobile */}
                  {(!formVisible || mobileTab === 'results') && (
                    <>
                      {/* Section: Corpus Trajectory */}
                      <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-foreground">Corpus Trajectory</h2>
                        <CorpusGrowthChart results={results} />
                        <NominalVsRealChart results={results} />
                      </div>

                      {/* Section: Retirement Sustainability */}
                      <div className="space-y-4">
                        <h2 className="text-lg font-semibold text-foreground">Retirement Sustainability</h2>
                        <RetirementDrawdownChart results={results} />
                        <CorpusRunwayChart results={results} />
                      </div>

                      {/* Section: Understanding Your Inputs */}
                      {lastInputs && (
                        <div className="space-y-4">
                          <h2 className="text-lg font-semibold text-foreground">Understanding Your Inputs</h2>
                          <InflationErosionChart results={results} inputs={lastInputs} />
                          <GapSensitivityChart results={results} inputs={lastInputs} />
                        </div>
                      )}

                      <Separator />

                      <ExportImport
                        getValues={() => form.getValues() as RetirementFormData}
                        reset={(values) => form.reset(values)}
                      />
                    </>
                  )}
                  {/* Hint when form is visible (desktop only) */}
                  {formVisible && (
                    <p className="hidden lg:block text-center text-xs text-muted-foreground">
                      Click Calculate or hide the form to view charts and export options.
                    </p>
                  )}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex min-h-[300px] items-center justify-center p-6">
                    <p className="text-center text-muted-foreground">
                      Fill in your details and click Calculate to see your
                      retirement projection.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t bg-card px-6 py-4 text-center text-sm text-muted-foreground">
          This tool provides estimates for educational purposes only. Not
          financial advice.
        </footer>

        {/* Scroll-to-top FAB */}
        {showScrollTop && (
          <Button
            variant="outline"
            size="icon"
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="fixed bottom-6 right-6 z-40 h-10 w-10 rounded-full shadow-lg bg-card border-border hover:bg-accent transition-opacity duration-200"
          >
            <ArrowUp className="h-5 w-5" />
          </Button>
        )}
      </div>
    </TooltipProvider>
  );
}

export default App;
