import React, { useState, useMemo } from 'react';
import { 
  X, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  Calendar, 
  Filter, 
  Check, 
  Copy, 
  ExternalLink, 
  Sparkles, 
  CheckSquare, 
  Square, 
  Eye,
  Info
} from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import { 
  exportExpensesToCsv, 
  exportExpensesToGoogleSheets, 
  copyTsvForGoogleSheets, 
  exportExpensesToPdf 
} from '../utils/exportCsv';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
}

const ALL_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transportation',
  'Utilities & Bills',
  'Shopping & Retail',
  'Entertainment',
  'Healthcare & Medical',
  'Other'
];

export default function ExportModal({ isOpen, onClose, expenses }: ExportModalProps) {
  const { selectedCurrency, formatAmount } = useCurrency();

  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedCategories, setSelectedCategories] = useState<ExpenseCategory[]>(ALL_CATEGORIES);
  const [copiedSuccess, setCopiedSuccess] = useState(false);

  // Filter expenses based on modal preview criteria
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      if (startDate && expense.date < startDate) return false;
      if (endDate && expense.date > endDate) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(expense.category)) return false;
      return true;
    });
  }, [expenses, startDate, endDate, selectedCategories]);

  const filteredTotal = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [filteredExpenses]);

  if (!isOpen) return null;

  const handleToggleCategory = (cat: ExpenseCategory) => {
    if (selectedCategories.includes(cat)) {
      if (selectedCategories.length === 1) return; // Keep at least one or allow empty
      setSelectedCategories(selectedCategories.filter(c => c !== cat));
    } else {
      setSelectedCategories([...selectedCategories, cat]);
    }
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.length === ALL_CATEGORIES.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(ALL_CATEGORIES);
    }
  };

  // Quick Date Range Presets
  const applyPreset = (preset: 'all' | 'this_month' | 'last_30' | 'ytd') => {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'this_month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      setStartDate(firstDay.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (preset === 'last_30') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (preset === 'ytd') {
      const jan1 = new Date(today.getFullYear(), 0, 1);
      setStartDate(jan1.toISOString().split('T')[0]);
      setEndDate(todayStr);
    }
  };

  const handleCopyTsv = () => {
    const tsvData = copyTsvForGoogleSheets(filteredExpenses, selectedCurrency.code);
    navigator.clipboard.writeText(tsvData);
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 3000);
  };

  const getDateFilterLabel = () => {
    if (!startDate && !endDate) return 'All Time';
    if (startDate && !endDate) return `From ${startDate}`;
    if (!startDate && endDate) return `Up to ${endDate}`;
    return `${startDate} to ${endDate}`;
  };

  const getCategoryFilterLabel = () => {
    if (selectedCategories.length === ALL_CATEGORIES.length) return 'All Categories';
    if (selectedCategories.length === 0) return 'None';
    return selectedCategories.join(', ');
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 my-8 animate-in zoom-in-95 relative flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-slate-900 dark:text-white text-lg">
                  Export Expenses Preview & Options
                </h2>
                <span className="text-xxs font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 uppercase tracking-wider">
                  Live Preview
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Filter date ranges, customize categories, preview matching rows, and export as CSV, Google Sheets, or PDF.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
            title="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="py-4 space-y-5 overflow-y-auto pr-1 flex-1">

          {/* Filter Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Date Range Selection Box */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                  <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Date Range Filter</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 mb-1">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 mb-1">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Date Presets */}
              <div className="flex flex-wrap gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => applyPreset('all')}
                  className="px-2 py-1 text-xxs rounded-md bg-white dark:bg-slate-800 hover:bg-indigo-50 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  All Time
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('this_month')}
                  className="px-2 py-1 text-xxs rounded-md bg-white dark:bg-slate-800 hover:bg-indigo-50 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  This Month
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('last_30')}
                  className="px-2 py-1 text-xxs rounded-md bg-white dark:bg-slate-800 hover:bg-indigo-50 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Last 30 Days
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('ytd')}
                  className="px-2 py-1 text-xxs rounded-md bg-white dark:bg-slate-800 hover:bg-indigo-50 text-slate-600 dark:text-slate-300 font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  YTD
                </button>
              </div>
            </div>

            {/* Category Filter Box */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xxs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                  <Filter className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Categories Selection</span>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAllCategories}
                  className="text-xxs text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                >
                  {selectedCategories.length === ALL_CATEGORIES.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {ALL_CATEGORIES.map((cat) => {
                  const isChecked = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xxs text-left font-medium border transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 font-semibold'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      ) : (
                        <Square className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
                      )}
                      <span className="truncate">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Matching Records Preview Stats Bar */}
          <div className="p-3 rounded-xl bg-indigo-900 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm border border-indigo-700">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-indigo-300" />
              <span className="text-xs font-semibold">
                Export Target: <strong className="text-white font-bold">{filteredExpenses.length}</strong> of {expenses.length} expenses
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-indigo-200 font-medium">Filtered Valuation:</span>
              <span className="font-mono font-bold text-emerald-300 text-sm">{formatAmount(filteredTotal)}</span>
            </div>
          </div>

          {/* Table Data Preview Box */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-850">
            <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-xxs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <span>Preview Data (Showing up to 5 items)</span>
              <span>{filteredExpenses.length} Total Matching</span>
            </div>

            {filteredExpenses.length > 0 ? (
              <div className="overflow-x-auto max-h-44">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/50 dark:bg-slate-800/50 text-slate-400 text-xxs uppercase font-semibold">
                    <tr>
                      <th className="p-2 pl-3">Date</th>
                      <th className="p-2">Merchant</th>
                      <th className="p-2">Category</th>
                      <th className="p-2">Source</th>
                      <th className="p-2 pr-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50 text-slate-700 dark:text-slate-300">
                    {filteredExpenses.slice(0, 5).map((exp) => (
                      <tr key={exp.id} className="hover:bg-white dark:hover:bg-slate-800/80">
                        <td className="p-2 pl-3 font-mono text-xxs text-slate-500">{exp.date}</td>
                        <td className="p-2 font-semibold text-slate-800 dark:text-white truncate max-w-[140px]">{exp.title}</td>
                        <td className="p-2">
                          <span className="px-1.5 py-0.5 text-xxs rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">
                            {exp.category}
                          </span>
                        </td>
                        <td className="p-2 text-xxs text-slate-400 capitalize">{exp.type}</td>
                        <td className="p-2 pr-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {formatAmount(exp.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 italic">
                No expenses match the selected date range and category filters.
              </div>
            )}
          </div>

          {/* Export Format Action Cards */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Select Export Format</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

              {/* 1. Standard CSV Export Option */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 text-emerald-600 dark:text-emerald-400">
                    <FileSpreadsheet className="h-5 w-5" />
                    <span className="font-bold text-xs text-slate-800 dark:text-white">Standard CSV</span>
                  </div>
                  <p className="text-xxs text-slate-500 dark:text-slate-400 leading-normal mb-3">
                    Universal `.csv` file format for Excel, Apple Numbers, and accounting software.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={filteredExpenses.length === 0}
                  onClick={() => exportExpensesToCsv(filteredExpenses, selectedCurrency.code)}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download CSV</span>
                </button>
              </div>

              {/* 2. Google Sheets Export Option */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 text-emerald-600 dark:text-emerald-400">
                    <FileSpreadsheet className="h-5 w-5" />
                    <span className="font-bold text-xs text-slate-800 dark:text-white">Google Sheets</span>
                  </div>
                  <p className="text-xxs text-slate-500 dark:text-slate-400 leading-normal mb-3">
                    Includes Google Sheets sum formula `=SUM(...)` and 1-click clipboard paste.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={filteredExpenses.length === 0}
                    onClick={() => exportExpensesToGoogleSheets(filteredExpenses, selectedCurrency.code)}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Sheets CSV</span>
                  </button>

                  <button
                    type="button"
                    disabled={filteredExpenses.length === 0}
                    onClick={handleCopyTsv}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 font-semibold text-xxs transition-all cursor-pointer border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center gap-1"
                  >
                    {copiedSuccess ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedSuccess ? 'Copied TSV Data!' : 'Copy TSV for Google Sheets'}</span>
                  </button>
                </div>
              </div>

              {/* 3. PDF Document Export Option */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 text-indigo-600 dark:text-indigo-400">
                    <FileText className="h-5 w-5" />
                    <span className="font-bold text-xs text-slate-800 dark:text-white">PDF Document</span>
                  </div>
                  <p className="text-xxs text-slate-500 dark:text-slate-400 leading-normal mb-3">
                    Formatted PDF report with summary metrics, filter info, and printable layout.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={filteredExpenses.length === 0}
                  onClick={() => exportExpensesToPdf(
                    filteredExpenses, 
                    selectedCurrency.symbol, 
                    selectedCurrency.code,
                    getDateFilterLabel(),
                    getCategoryFilterLabel()
                  )}
                  className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Download / Print PDF</span>
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <a
            href="https://sheets.new"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xxs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-semibold"
          >
            <span>Open blank Google Sheets (sheets.new)</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
