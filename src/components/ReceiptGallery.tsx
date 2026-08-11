import React, { useState } from 'react';
import { Camera, Search, Filter, X, Download, FileText, Calendar, Tag, ExternalLink } from 'lucide-react';
import { Expense } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface ReceiptGalleryProps {
  expenses: Expense[];
  onClose?: () => void;
}

export default function ReceiptGallery({ expenses, onClose }: ReceiptGalleryProps) {
  const { formatAmount } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeReceipt, setActiveReceipt] = useState<Expense | null>(null);

  // Filter expenses that have receiptImage
  const receiptExpenses = expenses.filter(e => Boolean(e.receiptImage));

  const filteredReceipts = receiptExpenses.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (e.notes && e.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleDownloadImage = (expense: Expense) => {
    if (!expense.receiptImage) return;
    const link = document.createElement('a');
    link.href = expense.receiptImage;
    link.download = `Receipt_${expense.title.replace(/\s+/g, '_')}_${expense.date}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs transition-colors duration-300" id="receipt-gallery-module">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Camera className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">
              Visual Receipt Gallery & Lightbox
            </h2>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Browse scanned receipts, line-item breakdowns, and proof-of-purchase images.
          </p>
        </div>

        {onClose && (
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Filter Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search merchant or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="All">All Categories</option>
            <option value="Food & Dining">Food & Dining</option>
            <option value="Transportation">Transportation</option>
            <option value="Utilities & Bills">Utilities & Bills</option>
            <option value="Shopping & Retail">Shopping & Retail</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Healthcare & Medical">Healthcare & Medical</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Grid of Receipts */}
      {filteredReceipts.length === 0 ? (
        <div className="py-12 text-center text-slate-400 dark:text-slate-500 text-xs">
          No scanned receipts found matching your filter criteria. Try scanning a receipt image in "Scan & Quick Add".
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredReceipts.map((expense) => (
            <div
              key={expense.id}
              onClick={() => setActiveReceipt(expense)}
              className="group relative bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80 overflow-hidden cursor-pointer hover:border-indigo-500 dark:hover:border-indigo-400 hover:shadow-md transition-all"
            >
              <div className="aspect-3/4 w-full bg-slate-100 dark:bg-slate-900 relative overflow-hidden">
                <img
                  src={expense.receiptImage}
                  alt={expense.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2.5">
                  <span className="text-xxs font-semibold text-white flex items-center gap-1">
                    <ExternalLink className="h-3 w-3" /> View Full Receipt
                  </span>
                </div>
              </div>

              <div className="p-2.5">
                <h4 className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">{expense.title}</h4>
                <div className="flex items-center justify-between mt-1 text-xxs text-slate-500 dark:text-slate-400">
                  <span>{expense.date}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{formatAmount(expense.amount)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Overlay Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in" id="receipt-lightbox-modal">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-display font-semibold text-sm text-slate-800 dark:text-slate-100">{activeReceipt.title}</h3>
                <span className="text-xxs text-slate-400">{activeReceipt.category} • {activeReceipt.date}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownloadImage(activeReceipt)}
                  className="flex items-center gap-1 px-3 py-1 bg-indigo-600 text-white rounded-xl text-xs font-medium hover:bg-indigo-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Download Image
                </button>
                <button
                  onClick={() => setActiveReceipt(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Image Preview */}
              <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center min-h-[280px]">
                <img
                  src={activeReceipt.receiptImage}
                  alt={activeReceipt.title}
                  className="max-h-[420px] object-contain w-full"
                />
              </div>

              {/* Expense Details */}
              <div className="space-y-4">
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Total Outflow:</span>
                    <strong className="text-indigo-600 dark:text-indigo-400 font-bold text-sm">{formatAmount(activeReceipt.amount)}</strong>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Entry Type:</span>
                    <span className="capitalize text-slate-700 dark:text-slate-300 font-medium">{activeReceipt.type}</span>
                  </div>
                  {activeReceipt.notes && (
                    <div className="text-xs pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                      <strong>Notes:</strong> {activeReceipt.notes}
                    </div>
                  )}
                </div>

                {/* Line Items */}
                {activeReceipt.lineItems && activeReceipt.lineItems.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">Detected Line Items</h4>
                    <div className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-950/50 space-y-1.5 text-xs">
                      {activeReceipt.lineItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-600 dark:text-slate-300">
                          <span>{item.name} {item.quantity ? `x${item.quantity}` : ''}</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{formatAmount(item.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
