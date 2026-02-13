/**
 * JSON export/import for retirement plan data.
 *
 * Export: serializes form inputs to a `.json` file download.
 * Import: reads a `.json` file, validates via Zod, populates the form.
 */

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { retirementSchema } from '@/lib/schema';
import type { RetirementFormData } from '@/lib/schema';
import { Download, Upload } from 'lucide-react';

interface ExportImportProps {
  /** Current form values to export */
  getValues: () => RetirementFormData;
  /** Reset the form with imported values */
  reset: (values: RetirementFormData) => void;
}

export function ExportImport({ getValues, reset }: ExportImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);

  function handleExport() {
    const data = getValues();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const date = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retirement-plan-${date}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setImportError(null);
    setImportSuccess(false);

    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result;
        if (typeof text !== 'string') {
          setImportError('Could not read file.');
          return;
        }

        const parsed = JSON.parse(text);
        const result = retirementSchema.safeParse(parsed);

        if (!result.success) {
          setImportError('Invalid file format. Please import a valid retirement plan JSON.');
          return;
        }

        reset(result.data as RetirementFormData);
        setImportSuccess(true);
        setTimeout(() => setImportSuccess(false), 3000);
      } catch {
        setImportError('Invalid JSON file.');
      }
    };

    reader.readAsText(file);
    // Reset the input so the same file can be re-imported
    e.target.value = '';
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={handleExport}>
          <Download className="h-3.5 w-3.5" />
          Export Plan
        </Button>
        <Button variant="outline" size="sm" onClick={handleImportClick}>
          <Upload className="h-3.5 w-3.5" />
          Import Plan
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Import retirement plan JSON"
        />
      </div>
      {importError && (
        <p className="text-sm text-destructive">{importError}</p>
      )}
      {importSuccess && (
        <p className="text-sm text-surplus">Plan imported successfully.</p>
      )}
    </div>
  );
}
