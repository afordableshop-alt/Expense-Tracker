import React, { useState } from 'react';
import { PlusCircle, ShoppingBag, Loader2 } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface ManualFormProps {
  onExpenseAdded: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

export default function ManualForm({ onExpenseAdded }: ManualFormProps) {
  const { selectedCurrency } = useCurrency();
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<ExpenseCategory>('Food & Dining');
  const [type, setType] = useState<'receipt' | 'bill'>('receipt');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !amount) return;

    // Parse custom labels or tags: e.g. "business, personal" -> ["#business", "#personal"]
    const parsedTags = tagsInput
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
      .map(t => t.startsWith('#') ? t : `#${t}`);

    onExpenseAdded({
      title: title.trim(),
      amount: parseFloat(amount) || 0,
      date,
      category,
      type,
      notes: notes.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined
    });

    // Reset Form
    setTitle('');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    setCategory('Food & Dining');
    setType('receipt');
    setNotes('');
    setTagsInput('');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="manual-form-module">
      <div className="flex items-center gap-2 mb-4">
        <ShoppingBag className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">Quick Manual Register</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" id="form-manual-expense">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Merchant / Vendor / Bill Name</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Starbucks, PG&E, Gas Station"
            className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
            id="input-manual-title"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Amount ({selectedCurrency.symbol})</label>
            <input
              type="number"
              step="0.01"
              required
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
              id="input-manual-amount"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Date</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
              id="input-manual-date"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
              id="select-manual-category"
            >
              <option value="Food & Dining">Food & Dining</option>
              <option value="Transportation">Transportation</option>
              <option value="Utilities & Bills">Utilities & Bills</option>
              <option value="Shopping & Retail">Shopping & Retail</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Healthcare & Medical">Healthcare & Medical</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Register As</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'receipt' | 'bill')}
              className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
              id="select-manual-type"
            >
              <option value="receipt">Receipt (Instant Purchase)</option>
              <option value="bill">Bill / Monthly Invoice</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Notes / Description (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What was this for?"
            className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
            id="input-manual-notes"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Tags (Optional, e.g., #business, #personal)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="business, personal, promo"
            className="w-full text-sm text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
            id="input-manual-tags"
          />
        </div>

        <button
          type="submit"
          id="btn-submit-manual-expense"
          className="w-full bg-slate-800 hover:bg-slate-900 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-xl shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Add Expense
        </button>
      </form>
    </div>
  );
}
