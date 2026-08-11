import React, { useState } from 'react';
import { Target, PieChart as PieChartIcon, Save, RotateCcw, AlertCircle, CheckCircle2, AlertTriangle, ShieldCheck, DollarSign } from 'lucide-react';
import { Expense, ExpenseCategory, CategoryBudgets } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface BudgetSetupProps {
  expenses: Expense[];
  categoryBudgets: CategoryBudgets;
  onUpdateBudgets: (newBudgets: CategoryBudgets) => void;
}

export const DEFAULT_CATEGORY_BUDGETS: CategoryBudgets = {
  'Food & Dining': 600,
  'Transportation': 250,
  'Utilities & Bills': 350,
  'Shopping & Retail': 300,
  'Entertainment': 200,
  'Healthcare & Medical': 150,
  'Other': 150
};

const CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Transportation',
  'Utilities & Bills',
  'Shopping & Retail',
  'Entertainment',
  'Healthcare & Medical',
  'Other'
];

export default function BudgetSetup({ expenses, categoryBudgets, onUpdateBudgets }: BudgetSetupProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  const [localBudgets, setLocalBudgets] = useState<CategoryBudgets>(categoryBudgets);
  const [isSavedToast, setIsSavedToast] = useState(false);

  // Calculate current actual spend per category
  const actualSpendPerCategory = expenses.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
    return acc;
  }, {} as Record<ExpenseCategory, number>);

  const handleBudgetChange = (category: ExpenseCategory, val: number) => {
    const updated = {
      ...localBudgets,
      [category]: Math.max(0, val)
    };
    setLocalBudgets(updated);
  };

  const handleSave = () => {
    onUpdateBudgets(localBudgets);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  const handleReset = () => {
    setLocalBudgets(DEFAULT_CATEGORY_BUDGETS);
    onUpdateBudgets(DEFAULT_CATEGORY_BUDGETS);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  const applyPreset = (multiplier: number) => {
    const preset = Object.entries(DEFAULT_CATEGORY_BUDGETS).reduce((acc, [cat, amount]) => {
      acc[cat as ExpenseCategory] = Math.round(amount * multiplier);
      return acc;
    }, {} as CategoryBudgets);
    setLocalBudgets(preset);
    onUpdateBudgets(preset);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 3000);
  };

  const totalAllocated = (Object.values(localBudgets) as number[]).reduce((a: number, b: number) => a + b, 0);
  const totalActualSpend = (Object.values(actualSpendPerCategory) as number[]).reduce((a: number, b: number) => a + b, 0);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="budget-setup-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">
              Category Budget Limits
            </h2>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Set custom monthly spending caps per category to track limits and prevent overspending.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
            title="Reset to default budgets"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-xs transition-all cursor-pointer"
            id="btn-save-category-budgets"
          >
            <Save className="h-3.5 w-3.5" />
            Save Changes
          </button>
        </div>
      </div>

      {isSavedToast && (
        <div className="mb-6 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 p-3 rounded-xl animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Category budgets updated successfully!</span>
        </div>
      )}

      {/* Preset Buttons & Total Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Total Monthly Budget</span>
          <span className="text-xl font-bold font-display text-slate-800 dark:text-white">{formatAmount(totalAllocated)}</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Total Actual Spent</span>
          <span className={`text-xl font-bold font-display ${totalActualSpend > totalAllocated ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-white'}`}>
            {formatAmount(totalActualSpend)}
          </span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 flex flex-col justify-center">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-2">Quick Presets</span>
          <div className="flex gap-1.5">
            <button
              onClick={() => applyPreset(0.8)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xxs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 transition-all cursor-pointer"
            >
              Strict (-20%)
            </button>
            <button
              onClick={() => applyPreset(1.0)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xxs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 transition-all cursor-pointer"
            >
              Standard
            </button>
            <button
              onClick={() => applyPreset(1.25)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xxs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 transition-all cursor-pointer"
            >
              Relaxed (+25%)
            </button>
          </div>
        </div>
      </div>

      {/* Category Progress Bars & Inputs Grid */}
      <div className="space-y-4">
        {CATEGORIES.map((cat) => {
          const limit = localBudgets[cat] || 0;
          const actual = actualSpendPerCategory[cat] || 0;
          const pct = limit > 0 ? (actual / limit) * 100 : 0;

          let badgeColor = 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/40';
          let progressColor = 'bg-indigo-600 dark:bg-indigo-500';
          let statusText = 'Safe';

          if (pct >= 100) {
            badgeColor = 'bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/40';
            progressColor = 'bg-rose-500';
            statusText = 'Over Limit';
          } else if (pct >= 80) {
            badgeColor = 'bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/40';
            progressColor = 'bg-amber-500';
            statusText = 'Near Limit';
          }

          return (
            <div key={cat} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 transition-all hover:border-slate-200 dark:hover:border-slate-700">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{cat}</span>
                  <span className={`text-xxs px-2 py-0.5 rounded-full border font-semibold ${badgeColor}`}>
                    {statusText} ({pct.toFixed(0)}%)
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Spent <strong className="text-slate-800 dark:text-slate-200">{formatAmount(actual)}</strong>
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">/</span>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 dark:text-slate-500 font-medium">Limit:</span>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">{selectedCurrency.symbol}</span>
                      <input
                        type="number"
                        min="0"
                        step="10"
                        value={limit}
                        onChange={(e) => handleBudgetChange(cat, parseFloat(e.target.value) || 0)}
                        className="w-24 pl-6 pr-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${progressColor}`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
