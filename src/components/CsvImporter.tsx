import React, { useState } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2, X, Download } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';

interface CsvImporterProps {
  onImportExpenses: (newExpenses: Omit<Expense, 'id' | 'createdAt'>[]) => void;
  onClose?: () => void;
}

const VALID_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transportation',
  'Utilities & Bills',
  'Shopping & Retail',
  'Entertainment',
  'Healthcare & Medical',
  'Other'
];

export default function CsvImporter({ onImportExpenses, onClose }: CsvImporterProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<Omit<Expense, 'id' | 'createdAt'>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processCsvFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processCsvFile(e.dataTransfer.files[0]);
    }
  };

  const processCsvFile = (csvFile: File) => {
    setFile(csvFile);
    setError(null);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          throw new Error('Empty CSV file.');
        }

        const lines = text.split(/\r\n|\n/).map(l => l.trim()).filter(l => l.length > 0);
        if (lines.length < 2) {
          throw new Error('CSV file must contain a header row and at least 1 data row.');
        }

        // Helper to parse CSV line respecting quotes
        const parseCsvLine = (line: string): string[] => {
          const result: string[] = [];
          let current = '';
          let inQuotes = false;

          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"') {
              inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
              result.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
              current = '';
            } else {
              current += char;
            }
          }
          result.push(current.replace(/^"|"$/g, '').replace(/""/g, '"').trim());
          return result;
        };

        const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase());

        // Locate column indices
        const titleIdx = headers.findIndex(h => h.includes('title') || h.includes('merchant') || h.includes('description') || h.includes('name'));
        const amountIdx = headers.findIndex(h => h.includes('amount') || h.includes('price') || h.includes('cost') || h.includes('total'));
        const categoryIdx = headers.findIndex(h => h.includes('category'));
        const dateIdx = headers.findIndex(h => h.includes('date'));
        const typeIdx = headers.findIndex(h => h.includes('type'));
        const notesIdx = headers.findIndex(h => h.includes('notes') || h.includes('memo') || h.includes('comment'));

        if (titleIdx === -1 || amountIdx === -1) {
          throw new Error('CSV missing required "Title / Description" or "Amount" columns.');
        }

        const validExpenses: Omit<Expense, 'id' | 'createdAt'>[] = [];

        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if (cols.length < 2) continue;

          const rawTitle = cols[titleIdx] || 'Imported Transaction';
          const rawAmount = parseFloat((cols[amountIdx] || '').replace(/[^0-9.-]+/g, ''));
          if (isNaN(rawAmount) || rawAmount <= 0) continue;

          let rawCategory = cols[categoryIdx] as ExpenseCategory;
          if (!VALID_CATEGORIES.includes(rawCategory)) {
            rawCategory = 'Other';
          }

          let rawDate = cols[dateIdx] || new Date().toISOString().split('T')[0];
          // Simple validation of date YYYY-MM-DD
          if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
            const parsedD = new Date(rawDate);
            if (!isNaN(parsedD.getTime())) {
              rawDate = parsedD.toISOString().split('T')[0];
            } else {
              rawDate = new Date().toISOString().split('T')[0];
            }
          }

          const rawType = (cols[typeIdx] || 'manual') as Expense['type'];
          const rawNotes = cols[notesIdx] || 'Imported via CSV';

          validExpenses.push({
            title: rawTitle,
            amount: rawAmount,
            category: rawCategory,
            date: rawDate,
            type: ['receipt', 'bill', 'manual', 'voice', 'text-command'].includes(rawType) ? rawType : 'manual',
            notes: rawNotes
          });
        }

        if (validExpenses.length === 0) {
          throw new Error('No valid transaction rows found in the uploaded CSV.');
        }

        setParsedRows(validExpenses);
      } catch (err: any) {
        setError(err.message || 'Failed to parse CSV file.');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.readAsText(csvFile);
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;
    onImportExpenses(parsedRows);
    setImportedCount(parsedRows.length);
    setTimeout(() => {
      if (onClose) onClose();
    }, 1500);
  };

  const handleDownloadSampleCsv = () => {
    const sampleContent = `Title / Merchant,Amount,Category,Date,Type,Notes
Whole Foods Market,84.50,Food & Dining,2026-07-28,receipt,Weekly groceries
Metro Transit Pass,50.00,Transportation,2026-07-25,manual,Monthly subway fare
Electric Utility Bill,120.30,Utilities & Bills,2026-07-20,bill,July power bill
Pharmacy Prescription,35.00,Healthcare & Medical,2026-07-15,manual,Refill medicine`;

    const blob = new Blob([sampleContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Sample_Expense_Import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs" id="csv-importer-module">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-display font-semibold text-slate-800 dark:text-white text-base">
            Bulk CSV Expense Importer
          </h3>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {importedCount !== null ? (
        <div className="py-8 text-center space-y-3 animate-in fade-in">
          <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h4 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">
            Import Completed Successfully!
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Added <strong>{importedCount}</strong> transactions into your active expense log.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-400 rounded-2xl p-6 text-center bg-slate-50/50 dark:bg-slate-950/40 transition-all cursor-pointer"
          >
            <input
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
              id="csv-file-input"
            />
            <label htmlFor="csv-file-input" className="cursor-pointer space-y-2 block">
              <Upload className="h-8 w-8 text-indigo-500 mx-auto" />
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Click or drag CSV file here to upload
              </div>
              <p className="text-xxs text-slate-400 dark:text-slate-500">
                Supports standard headers: Title/Merchant, Amount, Category, Date, Type, Notes
              </p>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleDownloadSampleCsv}
              className="flex items-center gap-1.5 text-xxs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Download className="h-3 w-3" /> Download Sample CSV Template
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs rounded-xl">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Preview Parsed Rows */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Ready to Import: {parsedRows.length} items
                </span>
                <span className="text-xxs text-slate-400">Total: ${parsedRows.reduce((a, b) => a + b.amount, 0).toFixed(2)}</span>
              </div>

              <div className="max-h-48 overflow-y-auto border border-slate-100 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {parsedRows.map((row, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-100">{row.title}</span>
                      <span className="ml-2 text-xxs text-slate-400">({row.category} • {row.date})</span>
                    </div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">${row.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleConfirmImport}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                  id="btn-confirm-csv-import"
                >
                  <CheckCircle2 className="h-4 w-4" /> Import {parsedRows.length} Expenses
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
