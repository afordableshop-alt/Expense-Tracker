import React from 'react';
import { Sun, Calendar, DollarSign, TrendingUp, AlertTriangle, CheckCircle2, Receipt, Plus, ChevronRight, Sparkles, Clock, ArrowUpRight } from 'lucide-react';
import { Expense, CategoryBudgets } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface DailyDigestProps {
  expenses: Expense[];
  monthlyBudgetGoal: number;
  categoryBudgets?: CategoryBudgets;
  onNavigateTab?: (tab: 'dashboard' | 'budgets' | 'recurring' | 'savings' | 'insights' | 'add' | 'list') => void;
  onQuickAdd?: () => void;
}

export default function DailyDigest({ expenses, monthlyBudgetGoal, categoryBudgets, onNavigateTab, onQuickAdd }: DailyDigestProps) {
  const { formatAmount } = useCurrency();

  // Get local date string YYYY-MM-DD
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  
  // Formatted date readable (e.g. "Monday, August 10, 2026")
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  // Today's expenses
  const todayExpenses = expenses.filter(e => e.date === todayStr);
  const todayTotal = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Daily budget target calculation (monthly goal / 30 days)
  const dailyBudgetLimit = monthlyBudgetGoal > 0 ? monthlyBudgetGoal / 30 : 50;
  const percentUsed = dailyBudgetLimit > 0 ? Math.min(100, Math.round((todayTotal / dailyBudgetLimit) * 100)) : 0;
  const rawPercent = dailyBudgetLimit > 0 ? (todayTotal / dailyBudgetLimit) * 100 : 0;
  const remainingDailyBudget = dailyBudgetLimit - todayTotal;

  // Status calculation
  let statusBadge = {
    label: 'On Track',
    color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
    message: 'Your spending is well within today’s target allowance.'
  };

  if (rawPercent > 100) {
    statusBadge = {
      label: 'Over Daily Target',
      color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      dot: 'bg-rose-500',
      icon: AlertTriangle,
      message: `You have exceeded today’s recommended target by ${formatAmount(Math.abs(remainingDailyBudget))}.`
    };
  } else if (rawPercent >= 80) {
    statusBadge = {
      label: 'Near Daily Limit',
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      dot: 'bg-amber-500',
      icon: AlertTriangle,
      message: 'You have used over 80% of today’s budget limit.'
    };
  }

  // Top expense today
  const topExpenseToday = todayExpenses.length > 0 
    ? [...todayExpenses].sort((a, b) => b.amount - a.amount)[0] 
    : null;

  return (
    <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-indigo-800/40 relative overflow-hidden transition-all duration-300" id="daily-digest-widget">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-indigo-800/40 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-amber-300 shrink-0 shadow-inner">
            <Sun className="h-5 w-5 animate-spin-slow" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-base text-white tracking-tight">Today’s Daily Digest</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/20">
                Live Summary
              </span>
            </div>
            <p className="text-xxs text-indigo-200/80 flex items-center gap-1.5 mt-0.5">
              <Calendar className="h-3 w-3 text-indigo-400" />
              <span>{dateFormatted}</span>
            </p>
          </div>
        </div>

        {/* Status Indicator Pill */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${statusBadge.color} backdrop-blur-md`}>
          <span className={`w-2 h-2 rounded-full ${statusBadge.dot} animate-pulse`} />
          <statusBadge.icon className="h-3.5 w-3.5" />
          <span className="font-semibold text-xs">{statusBadge.label}</span>
        </div>
      </div>

      {/* Main Grid Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4 relative z-10">
        {/* Today's Spend */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-xs flex flex-col justify-between">
          <div className="flex justify-between items-center text-xxs text-indigo-200/80 mb-1">
            <span>Spent Today</span>
            <span className="bg-indigo-500/20 px-1.5 py-0.5 rounded text-[10px] font-mono text-indigo-300">
              {todayExpenses.length} {todayExpenses.length === 1 ? 'txn' : 'txns'}
            </span>
          </div>
          <div className="font-display text-2xl font-bold text-white tracking-tight my-0.5">
            {formatAmount(todayTotal)}
          </div>
          <div className="text-xxs text-indigo-200/70 truncate flex items-center gap-1">
            {topExpenseToday ? (
              <>
                <span className="text-indigo-300 font-medium truncate">Top: {topExpenseToday.title}</span>
                <span className="text-white font-bold shrink-0">({formatAmount(topExpenseToday.amount)})</span>
              </>
            ) : (
              <span>No transactions logged today yet</span>
            )}
          </div>
        </div>

        {/* Daily Target Allowance */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-xs flex flex-col justify-between">
          <div className="flex justify-between items-center text-xxs text-indigo-200/80 mb-1">
            <span>Daily Target Allowance</span>
            <span className="text-[10px] font-mono text-indigo-300">Based on monthly goal</span>
          </div>
          <div className="font-display text-2xl font-bold text-indigo-200 tracking-tight my-0.5">
            {formatAmount(dailyBudgetLimit)}
          </div>
          <div className="text-xxs text-indigo-200/70 flex items-center justify-between">
            <span>Remaining today:</span>
            <span className={`font-bold ${remainingDailyBudget >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatAmount(remainingDailyBudget)}
            </span>
          </div>
        </div>

        {/* Daily Progress Gauge */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 backdrop-blur-xs flex flex-col justify-between">
          <div className="flex justify-between items-center text-xxs text-indigo-200/80 mb-1">
            <span>Daily Budget Used</span>
            <span className="font-bold text-white font-mono text-xs">{percentUsed}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden p-0.5 border border-indigo-900/50 my-1">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                rawPercent > 100 
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500' 
                  : rawPercent >= 80 
                  ? 'bg-gradient-to-r from-indigo-500 to-amber-500' 
                  : 'bg-gradient-to-r from-emerald-400 to-indigo-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(5, percentUsed))}%` }}
            />
          </div>

          <p className="text-xxs text-indigo-200/70 truncate">
            {statusBadge.message}
          </p>
        </div>
      </div>

      {/* Today's Transactions Quick List & CTA */}
      <div className="pt-3 border-t border-indigo-800/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar max-w-full text-xs">
          <span className="text-xxs font-semibold text-indigo-300 uppercase tracking-wider shrink-0 mr-1">
            Today's Activity:
          </span>
          {todayExpenses.length === 0 ? (
            <span className="text-xxs italic text-indigo-300/60">No expenses recorded today</span>
          ) : (
            todayExpenses.slice(0, 4).map(exp => (
              <div key={exp.id} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/15 px-2.5 py-1 rounded-lg border border-white/10 text-xxs shrink-0 transition-colors">
                <span className="font-semibold text-white truncate max-w-[100px]">{exp.title}</span>
                <span className="text-indigo-300 font-bold">{formatAmount(exp.amount)}</span>
              </div>
            ))
          )}
          {todayExpenses.length > 4 && (
            <span className="text-xxs text-indigo-300 font-semibold shrink-0">
              +{todayExpenses.length - 4} more
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          {onQuickAdd && (
            <button
              onClick={onQuickAdd}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-xs transition-all cursor-pointer"
              id="btn-daily-digest-add"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Expense</span>
            </button>
          )}

          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('list')}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-all cursor-pointer border border-white/10"
              id="btn-daily-digest-view-all"
            >
              <span>All Expenses</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-70" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
