import React, { useState } from 'react';
import { Search, Filter, Calendar, Trash2, ChevronDown, ChevronUp, Eye, FileText, Receipt, Mic, Type, Sparkles, X, Edit2, Camera, FileSpreadsheet, RotateCcw, Tag, Plus, Check, Edit3, CheckSquare } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';
import { useCurrency } from '../context/CurrencyContext';
import CsvImporter from './CsvImporter';
import ReceiptGallery from './ReceiptGallery';

interface ExpenseListProps {
  expenses: Expense[];
  onDeleteExpense: (id: string) => void;
  onUpdateExpense: (updatedExpense: Expense) => void;
  onImportExpenses?: (newExpenses: Omit<Expense, 'id' | 'createdAt'>[]) => void;
  onOpenExportModal?: () => void;
}

const CATEGORY_STYLES: Record<ExpenseCategory, { bg: string; text: string; dot: string; darkBg: string; darkText: string }> = {
  'Food & Dining': { bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500', darkBg: 'dark:bg-indigo-950/40', darkText: 'dark:text-indigo-300' },
  'Transportation': { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', darkBg: 'dark:bg-amber-950/40', darkText: 'dark:text-amber-300' },
  'Utilities & Bills': { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', darkBg: 'dark:bg-red-950/40', darkText: 'dark:text-red-300' },
  'Shopping & Retail': { bg: 'bg-pink-50', text: 'text-pink-700', dot: 'bg-pink-500', darkBg: 'dark:bg-pink-950/40', darkText: 'dark:text-pink-300' },
  'Entertainment': { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', darkBg: 'dark:bg-emerald-950/40', darkText: 'dark:text-emerald-300' },
  'Healthcare & Medical': { bg: 'bg-cyan-50', text: 'text-cyan-700', dot: 'bg-cyan-500', darkBg: 'dark:bg-cyan-950/40', darkText: 'dark:text-cyan-300' },
  'Other': { bg: 'bg-slate-100', text: 'text-slate-700', dot: 'bg-slate-500', darkBg: 'dark:bg-slate-800', darkText: 'dark:text-slate-300' }
};

const getTagStyle = (tag: string) => {
  const normalized = tag.toLowerCase().trim();
  if (normalized.includes('business') || normalized.includes('work')) {
    return { bg: 'bg-indigo-50 dark:bg-indigo-950/60', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800' };
  }
  if (normalized.includes('tax') || normalized.includes('deduct')) {
    return { bg: 'bg-amber-50 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' };
  }
  if (normalized.includes('reimbursable') || normalized.includes('client')) {
    return { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' };
  }
  if (normalized.includes('vacation') || normalized.includes('trip') || normalized.includes('travel')) {
    return { bg: 'bg-rose-50 dark:bg-rose-950/60', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' };
  }
  if (normalized.includes('personal') || normalized.includes('family')) {
    return { bg: 'bg-violet-50 dark:bg-violet-950/60', text: 'text-violet-700 dark:text-violet-300', border: 'border-violet-200 dark:border-violet-800' };
  }

  const charSum = tag.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const colorList = [
    { bg: 'bg-indigo-50 dark:bg-indigo-950/60', text: 'text-indigo-700 dark:text-indigo-300', border: 'border-indigo-200 dark:border-indigo-800' },
    { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
    { bg: 'bg-amber-50 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
    { bg: 'bg-pink-50 dark:bg-pink-950/60', text: 'text-pink-700 dark:text-pink-300', border: 'border-pink-200 dark:border-pink-800' },
    { bg: 'bg-cyan-50 dark:bg-cyan-950/60', text: 'text-cyan-700 dark:text-cyan-300', border: 'border-cyan-200 dark:border-cyan-800' },
    { bg: 'bg-violet-50 dark:bg-violet-950/60', text: 'text-violet-700 dark:text-violet-300', border: 'border-violet-200 dark:border-violet-800' },
  ];
  return colorList[charSum % colorList.length];
};

export default function ExpenseList({ expenses, onDeleteExpense, onUpdateExpense, onImportExpenses, onOpenExportModal }: ExpenseListProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(null);

  // Modal views state
  const [showCsvImporter, setShowCsvImporter] = useState(false);
  const [showReceiptGallery, setShowReceiptGallery] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [newCustomTag, setNewCustomTag] = useState('');
  const [renamingTag, setRenamingTag] = useState<string | null>(null);
  const [renameInputValue, setRenameInputValue] = useState('');

  // Custom persistent tags list state
  const [customTags, setCustomTags] = useState<string[]>(() => {
    const saved = localStorage.getItem('expenses_custom_tag_list');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        // fallback
      }
    }
    return ['#tax-deductible', '#reimbursable', '#business', '#personal', '#vacation'];
  });
  
  // Image modal state
  const [modalImageUrl, setModalImageUrl] = useState<string | null>(null);

  // Edit modal state
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState<number>(0);
  const [editCategory, setEditCategory] = useState<ExpenseCategory>('Other');
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editTags, setEditTags] = useState('');

  // Bulk selection state
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [selectedExpenseIds, setSelectedExpenseIds] = useState<string[]>([]);
  const [showBulkConfirmModal, setShowBulkConfirmModal] = useState(false);
  const [bulkTagInput, setBulkTagInput] = useState('');
  const [showBulkTagModal, setShowBulkTagModal] = useState(false);

  const handleToggleSelectExpense = (id: string) => {
    setSelectedExpenseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedExpenseIds.length === filteredExpenses.length) {
      setSelectedExpenseIds([]);
    } else {
      setSelectedExpenseIds(filteredExpenses.map((e) => e.id));
    }
  };

  const handleConfirmBulkDelete = () => {
    selectedExpenseIds.forEach((id) => {
      onDeleteExpense(id);
    });
    setSelectedExpenseIds([]);
    setShowBulkConfirmModal(false);
  };

  const handleApplyBulkTag = () => {
    if (!bulkTagInput.trim()) return;
    const formatted = bulkTagInput.trim().startsWith('#') ? bulkTagInput.trim() : `#${bulkTagInput.trim()}`;
    selectedExpenseIds.forEach((id) => {
      const item = expenses.find((e) => e.id === id);
      if (item) {
        const existing = item.tags || [];
        if (!existing.includes(formatted)) {
          onUpdateExpense({
            ...item,
            tags: [...existing, formatted]
          });
        }
      }
    });
    setBulkTagInput('');
    setShowBulkTagModal(false);
  };

  const handleStartEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setEditTitle(expense.title);
    setEditAmount(expense.amount);
    setEditCategory(expense.category);
    setEditDate(expense.date);
    setEditNotes(expense.notes || '');
    setEditTags(expense.tags ? expense.tags.join(', ') : '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;

    // Parse edited tags: e.g. "business, personal" -> ["#business", "#personal"]
    const parsedTags = editTags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean)
      .map(t => t.startsWith('#') ? t : `#${t}`);

    const updatedExpense: Expense = {
      ...editingExpense,
      title: editTitle.trim(),
      amount: editAmount,
      category: editCategory,
      date: editDate,
      notes: editNotes.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : undefined
    };

    onUpdateExpense(updatedExpense);
    setEditingExpense(null);
  };

  // Toggle row expansion (to show itemization/line items)
  const toggleRow = (id: string) => {
    setExpandedExpenseId((prev) => (prev === id ? null : id));
  };

  // Extract all unique tags across all expenses
  const allTags = Array.from(
    new Set(expenses.flatMap(exp => exp.tags || []))
  ).sort();

  // Filter expenses based on user selection
  const filteredExpenses = expenses.filter((exp) => {
    const matchesSearch = 
      exp.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (exp.notes && exp.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (exp.tags && exp.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())));
    
    const matchesCategory = 
      selectedCategory === 'All' || exp.category === selectedCategory;
    
    const matchesType = 
      selectedType === 'All' || 
      (selectedType === 'receipt' && exp.type === 'receipt') ||
      (selectedType === 'bill' && exp.type === 'bill') ||
      (selectedType === 'voice' && exp.type === 'voice') ||
      (selectedType === 'manual' && exp.type === 'manual') ||
      (selectedType === 'text-command' && exp.type === 'text-command');

    const matchesTag =
      selectedTag === 'All' || (exp.tags && exp.tags.includes(selectedTag));

    const matchesStartDate = !startDate || exp.date >= startDate;
    const matchesEndDate = !endDate || exp.date <= endDate;

    return matchesSearch && matchesCategory && matchesType && matchesTag && matchesStartDate && matchesEndDate;
  });

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All');
    setSelectedType('All');
    setSelectedTag('All');
    setStartDate('');
    setEndDate('');
  };

  // Tag Management Actions
  const handleAddCustomTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomTag.trim()) return;
    const formatted = newCustomTag.trim().startsWith('#') 
      ? newCustomTag.trim().toLowerCase() 
      : `#${newCustomTag.trim().toLowerCase()}`;
    
    if (!customTags.includes(formatted)) {
      const updated = [...customTags, formatted];
      setCustomTags(updated);
      localStorage.setItem('expenses_custom_tag_list', JSON.stringify(updated));
    }
    setNewCustomTag('');
  };

  const handleDeleteTagGlobally = (tagToDelete: string) => {
    const updatedCustom = customTags.filter(t => t !== tagToDelete);
    setCustomTags(updatedCustom);
    localStorage.setItem('expenses_custom_tag_list', JSON.stringify(updatedCustom));

    expenses.forEach(exp => {
      if (exp.tags && exp.tags.includes(tagToDelete)) {
        const remaining = exp.tags.filter(t => t !== tagToDelete);
        onUpdateExpense({
          ...exp,
          tags: remaining.length > 0 ? remaining : undefined
        });
      }
    });
  };

  const handleRenameTagGlobally = (oldTag: string) => {
    if (!renameInputValue.trim()) return;
    const newTagFormatted = renameInputValue.trim().startsWith('#')
      ? renameInputValue.trim().toLowerCase()
      : `#${renameInputValue.trim().toLowerCase()}`;

    const updatedCustom = customTags.map(t => t === oldTag ? newTagFormatted : t);
    setCustomTags(updatedCustom);
    localStorage.setItem('expenses_custom_tag_list', JSON.stringify(updatedCustom));

    expenses.forEach(exp => {
      if (exp.tags && exp.tags.includes(oldTag)) {
        const updatedTags = exp.tags.map(t => t === oldTag ? newTagFormatted : t);
        onUpdateExpense({
          ...exp,
          tags: updatedTags
        });
      }
    });

    setRenamingTag(null);
    setRenameInputValue('');
  };

  // Render registration type badges
  const renderTypeIcon = (type: Expense['type']) => {
    switch (type) {
      case 'receipt':
        return <Receipt className="h-3 w-3 text-emerald-600" title="Scanned Receipt" />;
      case 'bill':
        return <FileText className="h-3 w-3 text-red-600" title="Scanned Bill" />;
      case 'voice':
        return <Mic className="h-3 w-3 text-indigo-600" title="Registered via Voice" />;
      case 'text-command':
        return <Sparkles className="h-3 w-3 text-violet-600" title="Registered via AI Text" />;
      default:
        return <Type className="h-3 w-3 text-slate-500" title="Manually Entered" />;
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-xs p-6 transition-colors duration-300" id="expenses-list-module">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">Transaction History</h2>
          <p className="text-xs text-slate-400 dark:text-slate-500">View, audit, filter by date/category/notes, and bulk import expenses.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bulk Selection Toggle */}
          <button
            type="button"
            onClick={() => {
              setBulkSelectMode(!bulkSelectMode);
              if (bulkSelectMode) {
                setSelectedExpenseIds([]);
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium text-xs transition-all cursor-pointer border ${
              bulkSelectMode
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 border-indigo-200/50 dark:border-indigo-900/50'
            }`}
            id="btn-toggle-bulk-select"
          >
            <CheckSquare className="h-3.5 w-3.5" />
            <span>{bulkSelectMode ? 'Exit Bulk Mode' : 'Bulk Select'}</span>
          </button>

          <button
            onClick={() => setShowTagManager(!showTagManager)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 text-violet-700 dark:text-violet-300 font-medium text-xs transition-all cursor-pointer border border-violet-200/50 dark:border-violet-900/50"
            id="btn-open-tag-manager"
          >
            <Tag className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>Manage Custom Tags ({Array.from(new Set([...customTags, ...allTags])).length})</span>
          </button>

          <button
            onClick={() => setShowReceiptGallery(!showReceiptGallery)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 font-medium text-xs transition-all cursor-pointer border border-indigo-200/50 dark:border-indigo-900/50"
            id="btn-open-receipt-gallery"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Receipt Gallery ({expenses.filter(e => Boolean(e.receiptImage)).length})</span>
          </button>

          {onImportExpenses && (
            <button
              onClick={() => setShowCsvImporter(!showCsvImporter)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-medium text-xs transition-all cursor-pointer border border-slate-200/50 dark:border-slate-700/50"
              id="btn-open-csv-importer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Import CSV</span>
            </button>
          )}

          {onOpenExportModal && (
            <button
              onClick={onOpenExportModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 font-semibold text-xs transition-all cursor-pointer border border-emerald-200/50 dark:border-emerald-900/50"
              id="btn-open-export-modal"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Export & Preview</span>
            </button>
          )}
        </div>
      </div>

      {/* Tag Management Modal Component */}
      {showTagManager && (
        <div className="mb-6 p-5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 animate-in fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300">
                <Tag className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-800 dark:text-white text-sm">Custom Tag Management</h3>
                <p className="text-xxs text-slate-400 dark:text-slate-500">Create custom tags, customize pill labels, or rename/delete labels globally.</p>
              </div>
            </div>
            <button
              onClick={() => setShowTagManager(false)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Add New Custom Tag Form */}
          <form onSubmit={handleAddCustomTag} className="flex items-center gap-2 mb-4">
            <input
              type="text"
              placeholder="Enter new tag name (e.g. #tax-deductible)"
              value={newCustomTag}
              onChange={(e) => setNewCustomTag(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
              id="input-create-custom-tag"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer flex items-center gap-1 shrink-0"
              id="btn-save-custom-tag"
            >
              <Plus className="h-3.5 w-3.5" /> Add Label
            </button>
          </form>

          {/* Tags List Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {Array.from(new Set([...customTags, ...allTags])).map((tag) => {
              const count = expenses.filter(e => e.tags && e.tags.includes(tag)).length;
              const style = getTagStyle(tag);
              const isRenaming = renamingTag === tag;

              return (
                <div key={tag} className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 shadow-2xs">
                  {isRenaming ? (
                    <div className="flex items-center gap-1.5 flex-1 mr-1">
                      <input
                        type="text"
                        value={renameInputValue}
                        onChange={(e) => setRenameInputValue(e.target.value)}
                        className="w-full px-2 py-0.5 text-xs bg-slate-50 dark:bg-slate-900 border border-violet-300 rounded-lg"
                        autoFocus
                      />
                      <button
                        onClick={() => handleRenameTagGlobally(tag)}
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md"
                        title="Save Rename"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setRenamingTag(null)}
                        className="p-1 text-slate-400 hover:bg-slate-100 rounded-md"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xxs font-extrabold rounded-md border ${style.bg} ${style.text} ${style.border}`}>
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </span>
                        <span className="text-xxs font-medium text-slate-400 dark:text-slate-500 truncate">
                          {count} {count === 1 ? 'item' : 'items'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setRenamingTag(tag);
                            setRenameInputValue(tag);
                          }}
                          className="p-1 text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 rounded-md transition-colors"
                          title="Rename Tag"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTagGlobally(tag)}
                          className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors"
                          title="Delete Tag Globally"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CSV Importer Modal Component */}
      {showCsvImporter && onImportExpenses && (
        <div className="mb-6">
          <CsvImporter
            onImportExpenses={(newExp) => {
              onImportExpenses(newExp);
            }}
            onClose={() => setShowCsvImporter(false)}
          />
        </div>
      )}

      {/* Receipt Gallery Modal Component */}
      {showReceiptGallery && (
        <div className="mb-6">
          <ReceiptGallery
            expenses={expenses}
            onClose={() => setShowReceiptGallery(false)}
          />
        </div>
      )}

      {/* Filter and Search controls */}
      <div className="space-y-3 mb-6 bg-slate-50/50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800" id="list-filters-bar">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/60 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="font-display font-semibold text-slate-800 dark:text-slate-100 text-sm">Real-time Expense Search & Filter</h3>
          </div>
          <div className="text-xxs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span>Showing <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{filteredExpenses.length}</strong> of {expenses.length} expenses</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>Total Matching: <strong className="text-slate-800 dark:text-slate-100 font-bold">{formatAmount(filteredExpenses.reduce((s, e) => s + e.amount, 0))}</strong></span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="Search title, notes, tags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-9 pr-8 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all"
              id="input-search-expenses"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all appearance-none"
              id="select-filter-category"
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
            <div className="absolute right-3 top-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <Filter className="h-3 w-3" />
            </div>
          </div>

          {/* Type Filter */}
          <div className="relative">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all appearance-none"
              id="select-filter-type"
            >
              <option value="All">All Source Types</option>
              <option value="receipt">Scanned Receipts</option>
              <option value="bill">Scanned Bills</option>
              <option value="voice">Voice Recordings</option>
              <option value="text-command">AI Text Input</option>
              <option value="manual">Manual Register</option>
            </select>
            <div className="absolute right-3 top-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <Filter className="h-3 w-3" />
            </div>
          </div>

          {/* Tag Filter */}
          <div className="relative">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="w-full text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all appearance-none"
              id="select-filter-tag"
            >
              <option value="All">All Tags</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
            <div className="absolute right-3 top-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <Filter className="h-3 w-3" />
            </div>
          </div>
        </div>

        {/* Quick Clickable Tag Pills */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xxs font-semibold text-slate-400 dark:text-slate-500 mr-1 flex items-center gap-1">
              <Tag className="h-2.5 w-2.5" /> Quick Tag Filter:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('All')}
              className={`text-xxs px-2 py-0.5 rounded-md font-semibold transition-all cursor-pointer ${
                selectedTag === 'All'
                  ? 'bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => {
              const isSelected = selectedTag === tag;
              const style = getTagStyle(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(isSelected ? 'All' : tag)}
                  className={`text-xxs px-2 py-0.5 rounded-md font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? 'ring-2 ring-indigo-500 bg-indigo-600 text-white border-indigo-600'
                      : `${style.bg} ${style.text} ${style.border}`
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        {/* Date Range Row with Quick Preset Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
              <span>Date Range:</span>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                id="input-filter-start-date"
              />
              <span className="text-slate-400 text-xs font-medium">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                id="input-filter-end-date"
              />
            </div>

            {/* Quick Date Range Presets */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
                  const todayStr = now.toISOString().split('T')[0];
                  setStartDate(firstDay);
                  setEndDate(todayStr);
                }}
                className="text-xxs px-2 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 transition-all cursor-pointer font-medium"
              >
                This Month
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const thirtyAgo = new Date();
                  thirtyAgo.setDate(now.getDate() - 30);
                  setStartDate(thirtyAgo.toISOString().split('T')[0]);
                  setEndDate(now.toISOString().split('T')[0]);
                }}
                className="text-xxs px-2 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 transition-all cursor-pointer font-medium"
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const firstJan = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
                  setStartDate(firstJan);
                  setEndDate(now.toISOString().split('T')[0]);
                }}
                className="text-xxs px-2 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 transition-all cursor-pointer font-medium"
              >
                This Year
              </button>
            </div>
          </div>

          {(searchTerm || selectedCategory !== 'All' || selectedType !== 'All' || selectedTag !== 'All' || startDate || endDate) && (
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1 px-3 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200/60 dark:border-rose-900/60 rounded-xl transition-all cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Active Bulk Operations Toolbar */}
      {bulkSelectMode && (
        <div className="mb-4 p-4 rounded-2xl bg-indigo-900 text-white shadow-lg border border-indigo-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-2.5 py-1 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-white text-xs font-semibold border border-indigo-600 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              <span>{selectedExpenseIds.length === filteredExpenses.length ? 'Deselect All' : 'Select All'}</span>
            </button>
            <div className="text-xs font-medium text-indigo-200">
              <span className="font-bold text-white text-sm mr-1">{selectedExpenseIds.length}</span>
              <span>expenses selected</span>
              {selectedExpenseIds.length > 0 && (
                <span className="ml-2 pl-2 border-l border-indigo-700 font-bold text-emerald-300">
                  Valued at {formatAmount(expenses.filter(e => selectedExpenseIds.includes(e.id)).reduce((s, e) => s + e.amount, 0))}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {selectedExpenseIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setShowBulkTagModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 border border-indigo-500"
                >
                  <Tag className="h-3.5 w-3.5" /> Tag ({selectedExpenseIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkConfirmModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer flex items-center gap-1 border border-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete ({selectedExpenseIds.length})
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setBulkSelectMode(false);
                setSelectedExpenseIds([]);
              }}
              className="p-1.5 rounded-xl text-indigo-300 hover:text-white hover:bg-indigo-800"
              title="Cancel Bulk Mode"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Expenses Table */}
      <div className="overflow-x-auto">
        {filteredExpenses.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-xxs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {bulkSelectMode && (
                  <th className="pb-3 pl-2 w-10">
                    <input
                      type="checkbox"
                      checked={filteredExpenses.length > 0 && selectedExpenseIds.length === filteredExpenses.length}
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                    />
                  </th>
                )}
                <th className="pb-3 pl-2">Source</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Merchant / Vendor</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Notes</th>
                <th className="pb-3 text-right pr-4">Amount</th>
                <th className="pb-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/50 dark:divide-slate-800/50">
              {filteredExpenses.map((expense) => {
                const isExpanded = expandedExpenseId === expense.id;
                const isSelected = selectedExpenseIds.includes(expense.id);
                const catStyle = CATEGORY_STYLES[expense.category] || CATEGORY_STYLES['Other'];

                return (
                  <React.Fragment key={expense.id}>
                    <tr 
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-all cursor-pointer ${
                        isSelected ? 'bg-indigo-50/50 dark:bg-indigo-950/40' : isExpanded ? 'bg-indigo-50/20 dark:bg-indigo-950/20' : ''
                      }`}
                      onClick={() => {
                        if (bulkSelectMode) {
                          handleToggleSelectExpense(expense.id);
                        } else {
                          toggleRow(expense.id);
                        }
                      }}
                    >
                      {/* Bulk checkbox column */}
                      {bulkSelectMode && (
                        <td className="py-4 pl-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectExpense(expense.id)}
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                          />
                        </td>
                      )}

                      {/* Source type icon */}
                      <td className="py-4 pl-2">
                        <div className="w-7 h-7 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center">
                          {renderTypeIcon(expense.type)}
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-4 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {expense.date}
                      </td>

                      {/* Merchant name & tags */}
                      <td className="py-4 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <span>{expense.title}</span>
                            {expense.receiptImage && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setModalImageUrl(expense.receiptImage || null);
                                }}
                                className="text-indigo-500 hover:text-indigo-700 p-0.5 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                                title="View Document"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          {expense.tags && expense.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {expense.tags.map(tag => (
                                <span key={tag} className="inline-block px-1.5 py-0.5 text-xxs font-normal bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xxs font-medium ${catStyle.bg} ${catStyle.text} ${catStyle.darkBg} ${catStyle.darkText}`}>
                          <span className={`w-1 h-1 rounded-full ${catStyle.dot}`}></span>
                          {expense.category}
                        </span>
                      </td>

                      {/* Notes / Details */}
                      <td className="py-4 text-xs text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                        {expense.notes || <span className="text-slate-300 dark:text-slate-600 italic">No notes</span>}
                      </td>

                      {/* Amount */}
                      <td className="py-4 text-right pr-4 font-display font-bold text-slate-800 dark:text-slate-100 text-sm whitespace-nowrap">
                        {formatAmount(expense.amount)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEdit(expense);
                            }}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/20 transition-all"
                            title="Edit Record"
                            id={`edit-btn-${expense.id}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteExpense(expense.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-all"
                            title="Delete Record"
                            id={`delete-btn-${expense.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <div>
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable row for line items & full details */}
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} className="px-4 py-3 bg-slate-50/50 dark:bg-slate-900/40 border-t border-b border-slate-100 dark:border-slate-800">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-1 duration-200">
                            {/* Line items list */}
                            <div>
                              <span className="text-xxs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-2">Itemized Purchase details</span>
                              {expense.lineItems && expense.lineItems.length > 0 ? (
                                <div className="space-y-1.5 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl p-3 shadow-xxs">
                                  {expense.lineItems.map((item, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-xs pb-1 border-b border-slate-50 dark:border-slate-800/50 last:border-b-0 last:pb-0">
                                      <span className="text-slate-600 dark:text-slate-300 font-medium">{item.name} {item.quantity ? `x${item.quantity}` : ''}</span>
                                      <span className="text-slate-800 dark:text-slate-100 font-semibold">{formatAmount(item.amount)}</span>
                                    </div>
                                  ))}
                                  <div className="flex justify-between items-center text-xs pt-1.5 border-t border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-100">
                                    <span>Calculated Total</span>
                                    <span>{formatAmount(expense.lineItems.reduce((acc, curr) => acc + curr.amount, 0))}</span>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 dark:text-slate-500 italic">No line items extracted for this record.</p>
                              )}
                            </div>

                            {/* Additional metadata & receipt view link */}
                            <div className="flex flex-col justify-between">
                              <div className="space-y-2">
                                <span className="text-xxs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Scan Source Information</span>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div className="bg-white dark:bg-slate-950 p-2 border border-slate-100 dark:border-slate-800 rounded-lg">
                                    <span className="text-xxs text-slate-400 dark:text-slate-500 block">Registration Method</span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-200 uppercase">{expense.type}</span>
                                  </div>
                                  <div className="bg-white dark:bg-slate-950 p-2 border border-slate-100 dark:border-slate-800 rounded-lg">
                                    <span className="text-xxs text-slate-400 dark:text-slate-500 block">Logged On</span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">{expense.createdAt.split('T')[0]}</span>
                                  </div>
                                </div>
                              </div>

                              {expense.receiptImage && (
                                <button
                                  onClick={() => setModalImageUrl(expense.receiptImage || null)}
                                  className="mt-4 flex items-center justify-center gap-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-medium py-2 px-3 rounded-xl text-xs hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-all shadow-xxs cursor-pointer"
                                >
                                  <Eye className="h-4 w-4" />
                                  View Scanned Receipt Image
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="text-center py-12">
            <p className="text-slate-400 dark:text-slate-500 text-sm">No expenses match your search or filter requirements.</p>
            <button 
              onClick={() => { setSearchTerm(''); setSelectedCategory('All'); setSelectedType('All'); setSelectedTag('All'); }}
              className="mt-2 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Image Modal Backdrop Overlay */}
      {modalImageUrl && (
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          onClick={() => setModalImageUrl(null)}
          id="receipt-image-modal"
        >
          <div 
            className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-850">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">Scanned Document Proof</span>
              <button
                onClick={() => setModalImageUrl(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 flex justify-center bg-slate-950/5 dark:bg-slate-950/40">
              <img 
                src={modalImageUrl} 
                alt="Full Proof Document" 
                className="max-h-[500px] object-contain rounded-lg shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editingExpense && (
        <div 
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setEditingExpense(null)}
          id="edit-expense-modal"
        >
          <div 
            className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-850">
              <div>
                <h3 className="font-display font-semibold text-slate-800 dark:text-white text-sm">Correct Transaction Details</h3>
                <p className="text-xxs text-slate-400 dark:text-slate-500">Edit and fix scanned or entered fields below</p>
              </div>
              <button
                onClick={() => setEditingExpense(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-300 dark:hover:bg-slate-800 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4">
              {/* Merchant / Vendor (Title) */}
              <div>
                <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Merchant / Vendor</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
                  placeholder="e.g. Starbucks"
                />
              </div>

              {/* Amount & Date row */}
              <div className="grid grid-cols-2 gap-4">
                {/* Amount */}
                <div>
                  <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Total Amount ({selectedCurrency.symbol})</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs text-slate-400 dark:text-slate-500 font-semibold">{selectedCurrency.symbol}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={editAmount || ''}
                      onChange={(e) => setEditAmount(parseFloat(e.target.value) || 0)}
                      className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-6 pr-3 py-2.5 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                {/* Date */}
                <div>
                  <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as ExpenseCategory)}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all appearance-none animate-none"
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

              {/* Notes */}
              <div>
                <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Notes / Description</label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={2}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all resize-none"
                  placeholder="Optional notes or tag annotations..."
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="w-full text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all"
                  placeholder="e.g. #business, #personal"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md dark:shadow-none transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkConfirmModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95">
            <div className="flex items-center gap-3 mb-4 text-rose-600">
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Confirm Bulk Deletion</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Irreversible action</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 mb-6">
              Are you sure you want to permanently delete <strong className="text-rose-600 font-bold">{selectedExpenseIds.length}</strong> selected expenses totaling <strong className="text-slate-900 dark:text-white font-bold">{formatAmount(expenses.filter(e => selectedExpenseIds.includes(e.id)).reduce((s, e) => s + e.amount, 0))}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkConfirmModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs cursor-pointer"
              >
                Yes, Delete All {selectedExpenseIds.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Add Tag Modal */}
      {showBulkTagModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 dark:border-slate-800 animate-in zoom-in-95">
            <div className="flex items-center gap-3 mb-4 text-indigo-600">
              <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-900">
                <Tag className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">Bulk Add Tag</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Apply custom label to {selectedExpenseIds.length} items</p>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-xxs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Tag Name</label>
              <input
                type="text"
                placeholder="e.g. #tax-deductible or #reimbursable"
                value={bulkTagInput}
                onChange={(e) => setBulkTagInput(e.target.value)}
                className="w-full text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkTagModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyBulkTag}
                className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer"
              >
                Apply Tag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
