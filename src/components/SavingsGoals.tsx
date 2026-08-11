import React, { useState } from 'react';
import { PiggyBank, Plus, Trash2, Edit2, Target, TrendingUp, CheckCircle2, ArrowUpRight, ArrowDownRight, Sparkles } from 'lucide-react';
import { SavingsGoal } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface SavingsGoalsProps {
  savingsGoals: SavingsGoal[];
  onAddGoal: (goal: Omit<SavingsGoal, 'id'>) => void;
  onUpdateGoal: (goal: SavingsGoal) => void;
  onDeleteGoal: (id: string) => void;
}

export const DEFAULT_SAVINGS_GOALS: SavingsGoal[] = [
  { id: 'goal-1', title: 'Emergency Reserve Fund', targetAmount: 5000, currentAmount: 3250, targetDate: '2026-12-31', color: '#6366f1' },
  { id: 'goal-2', title: 'Summer Vacation Trip', targetAmount: 2500, currentAmount: 1800, targetDate: '2026-08-15', color: '#10b981' },
  { id: 'goal-3', title: 'New Tech Workstation', targetAmount: 1800, currentAmount: 600, targetDate: '2026-11-30', color: '#f59e0b' }
];

export default function SavingsGoals({
  savingsGoals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal
}: SavingsGoalsProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  const [isAdding, setIsAdding] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState('#6366f1');

  // Transaction quick deposit/withdraw modal state
  const [adjustingGoal, setAdjustingGoal] = useState<SavingsGoal | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustType, setAdjustType] = useState<'deposit' | 'withdraw'>('deposit');

  const resetForm = () => {
    setTitle('');
    setTargetAmount('');
    setCurrentAmount('');
    setTargetDate('');
    setColor('#6366f1');
    setIsAdding(false);
    setEditingGoal(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = parseFloat(targetAmount);
    const parsedCurrent = parseFloat(currentAmount) || 0;
    if (!title.trim() || isNaN(parsedTarget) || parsedTarget <= 0) return;

    if (editingGoal) {
      onUpdateGoal({
        ...editingGoal,
        title: title.trim(),
        targetAmount: parsedTarget,
        currentAmount: Math.max(0, parsedCurrent),
        targetDate: targetDate || undefined,
        color
      });
    } else {
      onAddGoal({
        title: title.trim(),
        targetAmount: parsedTarget,
        currentAmount: Math.max(0, parsedCurrent),
        targetDate: targetDate || undefined,
        color
      });
    }
    resetForm();
  };

  const handleEditClick = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetAmount(goal.targetAmount.toString());
    setCurrentAmount(goal.currentAmount.toString());
    setTargetDate(goal.targetDate || '');
    setColor(goal.color || '#6366f1');
    setIsAdding(true);
  };

  const handleDepositWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingGoal) return;
    const delta = parseFloat(adjustAmount);
    if (isNaN(delta) || delta <= 0) return;

    const newCurrent = adjustType === 'deposit'
      ? adjustingGoal.currentAmount + delta
      : Math.max(0, adjustingGoal.currentAmount - delta);

    onUpdateGoal({
      ...adjustingGoal,
      currentAmount: newCurrent
    });

    setAdjustingGoal(null);
    setAdjustAmount('');
  };

  const totalSavedAllGoals = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const totalTargetAllGoals = savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0);
  const overallProgress = totalTargetAllGoals > 0 ? (totalSavedAllGoals / totalTargetAllGoals) * 100 : 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="savings-goals-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <PiggyBank className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">
              Savings & Reserve Goals
            </h2>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Track dedicated reserve funds, emergency savings, and future major purchase milestones.
          </p>
        </div>

        <button
          onClick={() => {
            if (isAdding) resetForm();
            else setIsAdding(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-xs transition-all cursor-pointer shrink-0"
          id="btn-add-savings-goal"
        >
          <Plus className="h-4 w-4" />
          {isAdding ? 'Cancel' : 'Create Savings Goal'}
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Total Savings Accumulated</span>
          <span className="text-xl font-bold font-display text-indigo-600 dark:text-indigo-400">{formatAmount(totalSavedAllGoals)}</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Combined Target Milestone</span>
          <span className="text-xl font-bold font-display text-slate-800 dark:text-white">{formatAmount(totalTargetAllGoals)}</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center gap-3">
          {/* Progress Ring for Overall Savings */}
          <div className="relative w-12 h-12 shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-indigo-600 dark:text-indigo-400 transition-all duration-700"
                strokeDasharray={`${Math.min(100, Math.round(overallProgress))}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xxs font-bold text-slate-700 dark:text-slate-200">
              {overallProgress.toFixed(0)}%
            </span>
          </div>
          <div>
            <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">Savings Completion</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {totalTargetAllGoals - totalSavedAllGoals > 0 ? `${formatAmount(totalTargetAllGoals - totalSavedAllGoals)} left to save` : 'All goals reached! 🎉'}
            </span>
          </div>
        </div>
      </div>

      {/* Goal Form */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 space-y-4 animate-in fade-in">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
            {editingGoal ? 'Edit Savings Goal' : 'Create New Savings Goal'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Goal Purpose Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Emergency Fund"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Target Amount ({selectedCurrency.symbol})</label>
              <input
                type="number"
                step="1"
                required
                placeholder="5000"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Current Saved ({selectedCurrency.symbol})</label>
              <input
                type="number"
                step="1"
                placeholder="0"
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Target Date (Optional)</label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium shadow-xs transition-all cursor-pointer"
            >
              {editingGoal ? 'Update Goal' : 'Save New Goal'}
            </button>
          </div>
        </form>
      )}

      {/* Deposit/Withdraw Quick Modal Form */}
      {adjustingGoal && (
        <form onSubmit={handleDepositWithdraw} className="mb-6 p-4 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200 dark:border-indigo-900/50 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in">
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              Quick Transaction: {adjustingGoal.title}
            </h4>
            <span className="text-xxs text-slate-500 dark:text-slate-400">Current balance: {formatAmount(adjustingGoal.currentAmount)}</span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={adjustType}
              onChange={(e) => setAdjustType(e.target.value as 'deposit' | 'withdraw')}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="deposit">+ Deposit</option>
              <option value="withdraw">- Withdraw</option>
            </select>

            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">{selectedCurrency.symbol}</span>
              <input
                type="number"
                step="1"
                required
                placeholder="100"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                className="w-28 pl-6 pr-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl text-xs font-medium shadow-xs cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setAdjustingGoal(null)}
              className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {savingsGoals.length === 0 ? (
          <div className="col-span-full text-center py-8 text-slate-400 dark:text-slate-500 text-xs">
            No savings goals established. Click "Create Savings Goal" to define target reserve milestones.
          </div>
        ) : (
          savingsGoals.map((goal) => {
            const pct = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
            const isCompleted = pct >= 100;

            return (
              <div
                key={goal.id}
                className="p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col justify-between space-y-4 hover:border-slate-200 dark:hover:border-slate-700 transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                        <Target className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100">{goal.title}</h4>
                        {goal.targetDate && (
                          <span className="text-xxs text-slate-400 dark:text-slate-500">Target Date: {goal.targetDate}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditClick(goal)}
                        className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                        title="Edit Goal"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteGoal(goal.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Delete Goal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* SVG Progress Ring + Amount Details */}
                  <div className="flex items-center gap-4 my-3">
                    <div className="relative w-14 h-14 shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-slate-200 dark:text-slate-800"
                          strokeWidth="3.5"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                        <path
                          className={`${isCompleted ? 'text-emerald-500' : 'text-indigo-600 dark:text-indigo-400'} transition-all duration-700`}
                          strokeDasharray={`${Math.min(100, Math.round(pct))}, 100`}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xxs font-bold text-slate-800 dark:text-slate-100">
                        {pct.toFixed(0)}%
                      </span>
                    </div>

                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Saved: <strong className="text-indigo-600 dark:text-indigo-400 text-sm font-bold">{formatAmount(goal.currentAmount)}</strong>
                      </div>
                      <div className="text-xxs text-slate-400 dark:text-slate-500">
                        Goal Target: {formatAmount(goal.targetAmount)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                  <span className="text-xxs font-medium text-slate-500 dark:text-slate-400">
                    {isCompleted ? 'Target Achieved 🎉' : `${formatAmount(goal.targetAmount - goal.currentAmount)} remaining`}
                  </span>

                  <button
                    onClick={() => setAdjustingGoal(goal)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xxs font-semibold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Adjust Funds
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
