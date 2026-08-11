import React, { useState } from 'react';
import { Repeat, Plus, Trash2, Calendar, Edit2, CheckCircle2, Clock, AlertCircle, Sparkles, DollarSign, ArrowRight } from 'lucide-react';
import { RecurringBill, ExpenseCategory, Expense } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface RecurringBillsProps {
  recurringBills: RecurringBill[];
  onAddBill: (bill: Omit<RecurringBill, 'id'>) => void;
  onUpdateBill: (bill: RecurringBill) => void;
  onDeleteBill: (id: string) => void;
  onConvertBillToExpense?: (bill: RecurringBill) => void;
}

export const DEFAULT_RECURRING_BILLS: RecurringBill[] = [
  { id: 'rec-1', title: 'High-Speed Fiber Internet', amount: 79.99, category: 'Utilities & Bills', frequency: 'monthly', dueDay: 5, isActive: true, notes: 'Auto-debit on 5th' },
  { id: 'rec-2', title: 'Premium Streaming Service', amount: 19.99, category: 'Entertainment', frequency: 'monthly', dueDay: 12, isActive: true, notes: 'Shared family plan' },
  { id: 'rec-3', title: 'Fitness Club Membership', amount: 45.00, category: 'Healthcare & Medical', frequency: 'monthly', dueDay: 18, isActive: true, notes: 'Monthly recurring membership' },
  { id: 'rec-4', title: 'Apartment Rent & Storage', amount: 1450.00, category: 'Utilities & Bills', frequency: 'monthly', dueDay: 1, isActive: true, notes: 'Main rental payment' }
];

const CATEGORIES: ExpenseCategory[] = [
  'Utilities & Bills',
  'Food & Dining',
  'Transportation',
  'Shopping & Retail',
  'Entertainment',
  'Healthcare & Medical',
  'Other'
];

export default function RecurringBills({
  recurringBills,
  onAddBill,
  onUpdateBill,
  onDeleteBill,
  onConvertBillToExpense
}: RecurringBillsProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  const [isAdding, setIsAdding] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Utilities & Bills');
  const [frequency, setFrequency] = useState<'monthly' | 'yearly' | 'weekly'>('monthly');
  const [dueDay, setDueDay] = useState<number>(1);
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setTitle('');
    setAmount('');
    setCategory('Utilities & Bills');
    setFrequency('monthly');
    setDueDay(1);
    setNotes('');
    setIsAdding(false);
    setEditingBill(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!title.trim() || isNaN(parsedAmount) || parsedAmount <= 0) return;

    if (editingBill) {
      onUpdateBill({
        ...editingBill,
        title: title.trim(),
        amount: parsedAmount,
        category,
        frequency,
        dueDay: Math.min(31, Math.max(1, dueDay)),
        notes: notes.trim()
      });
    } else {
      onAddBill({
        title: title.trim(),
        amount: parsedAmount,
        category,
        frequency,
        dueDay: Math.min(31, Math.max(1, dueDay)),
        isActive: true,
        notes: notes.trim()
      });
    }
    resetForm();
  };

  const handleEditClick = (bill: RecurringBill) => {
    setEditingBill(bill);
    setTitle(bill.title);
    setAmount(bill.amount.toString());
    setCategory(bill.category);
    setFrequency(bill.frequency);
    setDueDay(bill.dueDay);
    setNotes(bill.notes || '');
    setIsAdding(true);
  };

  const totalActiveMonthly = recurringBills
    .filter(b => b.isActive)
    .reduce((sum, bill) => {
      if (bill.frequency === 'monthly') return sum + bill.amount;
      if (bill.frequency === 'yearly') return sum + (bill.amount / 12);
      if (bill.frequency === 'weekly') return sum + (bill.amount * 4.33);
      return sum + bill.amount;
    }, 0);

  const getDaysUntilDue = (dueDay: number) => {
    const now = new Date();
    const todayDate = now.getDate();
    const year = now.getFullYear();
    const month = now.getMonth();
    
    let target = new Date(year, month, dueDay);
    if (dueDay < todayDate) {
      target = new Date(year, month + 1, dueDay);
    }
    const diffMs = target.getTime() - new Date(year, month, todayDate).getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const dueSoonBills = recurringBills
    .filter(b => b.isActive)
    .map(b => ({
      ...b,
      daysLeft: getDaysUntilDue(b.dueDay)
    }))
    .filter(b => b.daysLeft >= 0 && b.daysLeft <= 3)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="recurring-bills-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Repeat className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">
              Recurring Fixed Bills
            </h2>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Define subscription fees, utility bills, and fixed monthly commitments for projection modeling.
          </p>
        </div>

        <button
          onClick={() => {
            if (isAdding) resetForm();
            else setIsAdding(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium shadow-xs transition-all cursor-pointer shrink-0"
          id="btn-add-recurring-bill"
        >
          <Plus className="h-4 w-4" />
          {isAdding ? 'Cancel' : 'Add Recurring Bill'}
        </button>
      </div>

      {/* Summary Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Active Subscriptions/Bills</span>
          <span className="text-xl font-bold font-display text-slate-800 dark:text-white">{recurringBills.filter(b => b.isActive).length} active</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Estimated Monthly Outflow</span>
          <span className="text-xl font-bold font-display text-indigo-600 dark:text-indigo-400">{formatAmount(totalActiveMonthly)}</span>
        </div>

        <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
          <span className="text-xxs font-semibold uppercase text-slate-400 dark:text-slate-500 tracking-wider block mb-1">Annual Commitment</span>
          <span className="text-xl font-bold font-display text-slate-800 dark:text-white">{formatAmount(totalActiveMonthly * 12)}</span>
        </div>
      </div>

      {/* Due Soon Warning Banner */}
      {dueSoonBills.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500 text-white shrink-0 shadow-2xs">
              <AlertCircle className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs">Recurring Bills Due Within 3 Days</span>
                <span className="px-2 py-0.5 rounded-full text-xxs font-extrabold bg-amber-200 dark:bg-amber-900 text-amber-800 dark:text-amber-200">
                  {dueSoonBills.length} Due Soon
                </span>
              </div>
              <p className="text-xxs text-amber-700 dark:text-amber-300/90 mt-0.5">
                {dueSoonBills.map(b => `${b.title} (${formatAmount(b.amount)}) in ${b.daysLeft === 0 ? 'Today' : `${b.daysLeft}d`}`).join(' • ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Form modal/panel */}
      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 space-y-4 animate-in fade-in">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
            {editingBill ? 'Edit Recurring Bill' : 'New Fixed Recurring Bill'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Title / Vendor</label>
              <input
                type="text"
                required
                placeholder="e.g. Fiber Internet"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Amount ({selectedCurrency.symbol})</label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xxs font-semibold text-slate-500 dark:text-slate-400 mb-1">Due Day of Month (1-31)</label>
              <input
                type="number"
                min="1"
                max="31"
                required
                value={dueDay}
                onChange={(e) => setDueDay(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Notes / Payment Method (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium shadow-xs transition-all cursor-pointer shrink-0"
            >
              {editingBill ? 'Update Bill' : 'Save Recurring Bill'}
            </button>
          </div>
        </form>
      )}

      {/* Bills List */}
      <div className="space-y-3">
        {recurringBills.length === 0 ? (
          <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-xs">
            No recurring bills defined yet. Click "Add Recurring Bill" above to track fixed expenses.
          </div>
        ) : (
          recurringBills.map((bill) => {
            const daysLeft = bill.isActive ? getDaysUntilDue(bill.dueDay) : 99;
            const isDueSoon = bill.isActive && daysLeft >= 0 && daysLeft <= 3;

            return (
              <div
                key={bill.id}
                className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isDueSoon
                    ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/80 shadow-xs'
                    : bill.isActive
                      ? 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 shadow-2xs'
                      : 'bg-slate-50/60 dark:bg-slate-950/40 border-slate-100 dark:border-slate-800 opacity-60'
                }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <button
                    onClick={() => onUpdateBill({ ...bill, isActive: !bill.isActive })}
                    className={`p-2 rounded-xl transition-all cursor-pointer ${
                      isDueSoon
                        ? 'bg-amber-500 text-white'
                        : bill.isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}
                    title={bill.isActive ? 'Deactivate bill' : 'Activate bill'}
                  >
                    <Repeat className="h-4 w-4" />
                  </button>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100">{bill.title}</h4>
                      <span className="text-xxs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                        {bill.category}
                      </span>
                      {isDueSoon && (
                        <span className="flex items-center gap-1 text-xxs font-extrabold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-800 animate-pulse">
                          <AlertCircle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                          Due in {daysLeft === 0 ? 'Today' : `${daysLeft} day${daysLeft > 1 ? 's' : ''}`}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xxs text-slate-400 dark:text-slate-500 mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Due on the {bill.dueDay}st/th of each month
                      </span>
                      {bill.notes && <span>• {bill.notes}</span>}
                    </div>
                  </div>
                </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-slate-800">
                <span className="font-display font-bold text-slate-800 dark:text-white text-base">
                  {formatAmount(bill.amount)} <span className="text-xxs text-slate-400 font-normal">/ mo</span>
                </span>

                <div className="flex items-center gap-2">
                  {onConvertBillToExpense && (
                    <button
                      onClick={() => onConvertBillToExpense(bill)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 text-xxs font-semibold hover:bg-emerald-100 transition-all cursor-pointer flex items-center gap-1"
                      title="Post as registered expense for today"
                    >
                      <ArrowRight className="h-3 w-3" /> Post as Expense
                    </button>
                  )}
                  <button
                    onClick={() => handleEditClick(bill)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                    title="Edit"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteBill(bill.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
    </div>
  );
}
