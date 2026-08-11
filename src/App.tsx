import React, { useState, useEffect } from 'react';
import { Sparkles, Trash2, ShieldCheck, Database, Calendar, RefreshCw, RefreshCcw, HelpCircle, Sun, Moon, Coins, Download, Target, Brain, LayoutDashboard, Receipt, ListFilter, FileSpreadsheet, Repeat, PiggyBank, Layers, ChevronDown, Settings as SettingsIcon, Globe, Languages, Plus } from 'lucide-react';
import { Expense, CategoryBudgets, RecurringBill, SavingsGoal } from './types';
import Dashboard from './components/Dashboard';
import QuickAdd from './components/QuickAdd';
import ReceiptScanner from './components/ReceiptScanner';
import ManualForm from './components/ManualForm';
import ExpenseList from './components/ExpenseList';
import BudgetSetup, { DEFAULT_CATEGORY_BUDGETS } from './components/BudgetSetup';
import Insights from './components/Insights';
import RecurringBills, { DEFAULT_RECURRING_BILLS } from './components/RecurringBills';
import SavingsGoals, { DEFAULT_SAVINGS_GOALS } from './components/SavingsGoals';
import DrawdownMenu from './components/DrawdownMenu';
import ExportModal from './components/ExportModal';
import Settings from './components/Settings';
import AdminDashboard from './components/AdminDashboard';
import Footer from './components/Footer';
import { exportExpensesToCsv } from './utils/exportCsv';
import { useCurrency } from './context/CurrencyContext';
import { useLanguage } from './context/LanguageContext';

// Exquisite starting seed data to populate the charts beautifully on first load
const SEED_EXPENSES: Expense[] = [
  {
    id: 'seed-1',
    title: 'Starbucks Coffee',
    amount: 14.85,
    category: 'Food & Dining',
    date: '2026-07-16',
    type: 'receipt',
    notes: 'Coffee and pastries for quick sync',
    lineItems: [
      { name: 'Caffè Latte Grande', amount: 5.45, quantity: 1 },
      { name: 'Cold Brew Trenta', amount: 4.95, quantity: 1 },
      { name: 'Butter Croissant', amount: 4.45, quantity: 1 }
    ],
    tags: ['#business', '#social'],
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'seed-2',
    title: 'Pacific Gas & Electric',
    amount: 84.20,
    category: 'Utilities & Bills',
    date: '2026-07-14',
    type: 'bill',
    notes: 'Monthly utility billing statement',
    lineItems: [
      { name: 'Electricity Delivery Charges', amount: 52.10, quantity: 1 },
      { name: 'Gas Delivery Charges', amount: 32.10, quantity: 1 }
    ],
    tags: ['#home', '#utilities'],
    createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'seed-3',
    title: 'Uber Ride',
    amount: 18.40,
    category: 'Transportation',
    date: '2026-07-15',
    type: 'voice',
    notes: 'Commute to the office meeting, registered via AI voice recording',
    tags: ['#commute', '#business'],
    createdAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
  },
  {
    id: 'seed-4',
    title: 'Safeway Supermarket',
    amount: 45.10,
    category: 'Shopping & Retail',
    date: '2026-07-17',
    type: 'text-command',
    notes: 'Weekly fresh grocery essentials',
    lineItems: [
      { name: 'Organic Milk 1Gal', amount: 6.50, quantity: 1 },
      { name: 'Fresh Strawberries', amount: 4.99, quantity: 2 },
      { name: 'Premium Salmon Fillet', amount: 18.62, quantity: 1 },
      { name: 'Avocados Bag', amount: 5.00, quantity: 1 }
    ],
    tags: ['#personal', '#groceries'],
    createdAt: new Date().toISOString()
  }
];

export default function App() {
  const { selectedCurrency, currencies, changeCurrency, formatAmount } = useCurrency();
  const { selectedLanguage, languages, changeLanguage, t } = useLanguage();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const isInitialAdminPath = () => {
    const path = window.location.pathname.toLowerCase();
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    return path === '/admin' || path.startsWith('/admin') || search.includes('admin') || hash.includes('admin');
  };

  const [activeTab, setActiveTab] = useState<'dashboard' | 'budgets' | 'recurring' | 'savings' | 'insights' | 'drawdown' | 'add' | 'list' | 'settings' | 'admin'>(() => {
    return isInitialAdminPath() ? 'admin' : 'dashboard';
  });

  // Listen to popstate / hashchange for URL-driven route updates
  useEffect(() => {
    const handleRouting = () => {
      const path = window.location.pathname.toLowerCase();
      const search = window.location.search.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      if (path === '/admin' || path.startsWith('/admin') || search.includes('admin') || hash.includes('admin')) {
        setActiveTab('admin');
      } else if (activeTab === 'admin') {
        setActiveTab('dashboard');
      }
    };

    window.addEventListener('popstate', handleRouting);
    window.addEventListener('hashchange', handleRouting);
    return () => {
      window.removeEventListener('popstate', handleRouting);
      window.removeEventListener('hashchange', handleRouting);
    };
  }, [activeTab]);
  const [categoryBudgets, setCategoryBudgets] = useState<CategoryBudgets>(() => {
    const saved = localStorage.getItem('expenses_category_budgets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_CATEGORY_BUDGETS;
      }
    }
    return DEFAULT_CATEGORY_BUDGETS;
  });

  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>(() => {
    const saved = localStorage.getItem('expenses_recurring_bills');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_RECURRING_BILLS;
      }
    }
    return DEFAULT_RECURRING_BILLS;
  });

  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() => {
    const saved = localStorage.getItem('expenses_savings_goals');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEFAULT_SAVINGS_GOALS;
      }
    }
    return DEFAULT_SAVINGS_GOALS;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPlannerOpen, setIsPlannerOpen] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  // Dark mode effect hook
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  // 1. Initial State Load
  useEffect(() => {
    const saved = localStorage.getItem('expenses_tracker_data');
    if (saved) {
      try {
        setExpenses(JSON.parse(saved));
      } catch (e) {
        console.error('Error loading expenses from storage:', e);
        setExpenses(SEED_EXPENSES);
      }
    } else {
      setExpenses(SEED_EXPENSES);
      localStorage.setItem('expenses_tracker_data', JSON.stringify(SEED_EXPENSES));
    }
  }, []);

  // 2. Real-time Clock display
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // 3. Helper to display temporary feedback notifications
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // 4. Trigger expense registration
  const handleAddExpense = (newExpense: Omit<Expense, 'id' | 'createdAt'>) => {
    const createdItem: Expense = {
      ...newExpense,
      id: `exp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date().toISOString(),
    };

    const updated = [createdItem, ...expenses];
    setExpenses(updated);
    localStorage.setItem('expenses_tracker_data', JSON.stringify(updated));
    showToast(`Successfully registered "${createdItem.title}" (${formatAmount(createdItem.amount)})!`);
  };

  // 5. Trigger expense deletion
  const handleDeleteExpense = (id: string) => {
    const expenseToDelete = expenses.find((exp) => exp.id === id);
    const updated = expenses.filter((exp) => exp.id !== id);
    setExpenses(updated);
    localStorage.setItem('expenses_tracker_data', JSON.stringify(updated));
    if (expenseToDelete) {
      showToast(`Deleted "${expenseToDelete.title}".`);
    }
  };

  // 5.5. Trigger expense update
  const handleUpdateExpense = (updatedExpense: Expense) => {
    const updated = expenses.map((exp) => (exp.id === updatedExpense.id ? updatedExpense : exp));
    setExpenses(updated);
    localStorage.setItem('expenses_tracker_data', JSON.stringify(updated));
    showToast(`Successfully updated "${updatedExpense.title}"!`);
  };

  const handleUpdateBudgets = (newBudgets: CategoryBudgets) => {
    setCategoryBudgets(newBudgets);
    localStorage.setItem('expenses_category_budgets', JSON.stringify(newBudgets));
    showToast('Updated monthly category budgets.');
  };

  const handleAddBill = (billData: Omit<RecurringBill, 'id'>) => {
    const newBill: RecurringBill = {
      ...billData,
      id: `rec-${Date.now()}`
    };
    const updated = [newBill, ...recurringBills];
    setRecurringBills(updated);
    localStorage.setItem('expenses_recurring_bills', JSON.stringify(updated));
    showToast(`Added recurring bill "${newBill.title}".`);
  };

  const handleUpdateBill = (updatedBill: RecurringBill) => {
    const updated = recurringBills.map(b => b.id === updatedBill.id ? updatedBill : b);
    setRecurringBills(updated);
    localStorage.setItem('expenses_recurring_bills', JSON.stringify(updated));
    showToast(`Updated recurring bill "${updatedBill.title}".`);
  };

  const handleDeleteBill = (id: string) => {
    const updated = recurringBills.filter(b => b.id !== id);
    setRecurringBills(updated);
    localStorage.setItem('expenses_recurring_bills', JSON.stringify(updated));
    showToast('Deleted recurring bill.');
  };

  const handleConvertBillToExpense = (bill: RecurringBill) => {
    const newExp: Omit<Expense, 'id' | 'createdAt'> = {
      title: bill.title,
      amount: bill.amount,
      category: bill.category,
      date: new Date().toISOString().split('T')[0],
      type: 'bill',
      notes: `Generated from recurring bill: ${bill.notes || bill.title}`,
      tags: ['#recurring', '#bill']
    };
    handleAddExpense(newExp);
  };

  const handleAddGoal = (goalData: Omit<SavingsGoal, 'id'>) => {
    const newGoal: SavingsGoal = {
      ...goalData,
      id: `goal-${Date.now()}`
    };
    const updated = [newGoal, ...savingsGoals];
    setSavingsGoals(updated);
    localStorage.setItem('expenses_savings_goals', JSON.stringify(updated));
    showToast(`Created savings goal "${newGoal.title}".`);
  };

  const handleUpdateGoal = (updatedGoal: SavingsGoal) => {
    const updated = savingsGoals.map(g => g.id === updatedGoal.id ? updatedGoal : g);
    setSavingsGoals(updated);
    localStorage.setItem('expenses_savings_goals', JSON.stringify(updated));
    showToast(`Updated savings goal "${updatedGoal.title}".`);
  };

  const handleDeleteGoal = (id: string) => {
    const updated = savingsGoals.filter(g => g.id !== id);
    setSavingsGoals(updated);
    localStorage.setItem('expenses_savings_goals', JSON.stringify(updated));
    showToast('Deleted savings goal.');
  };

  const handleImportExpenses = (newExpenses: Expense[]) => {
    const combined = [...newExpenses, ...expenses];
    setExpenses(combined);
    localStorage.setItem('expenses_tracker_data', JSON.stringify(combined));
    showToast(`Successfully imported ${newExpenses.length} expenses from CSV!`);
  };

  // 6. Reset to seed data
  const handleResetData = () => {
    if (window.confirm('Are you sure you want to restore default demo expenses? This will overwrite current entries.')) {
      setExpenses(SEED_EXPENSES);
      localStorage.setItem('expenses_tracker_data', JSON.stringify(SEED_EXPENSES));
      showToast('Restored seed demo expenses.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 dark:bg-slate-950 font-sans text-slate-700 dark:text-slate-300 antialiased pb-20 transition-colors duration-300">
      {/* Exquisite Top Bar / Navigation Header */}
      <header className="sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 z-40 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100 dark:shadow-none">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight flex items-center">
                <span className="text-blue-600 dark:text-blue-400">Track</span>
                <span className="text-purple-600 dark:text-purple-400">MyExp</span>
              </h1>
              <p className="text-xxs text-slate-400 dark:text-slate-500">Intelligent receipt scanning, voice memos, recurring bills & liquidity tracker</p>
            </div>
          </div>

          {/* Right hand metadata telemetry and actions - guaranteed single row */}
          <div className="flex items-center gap-2 sm:gap-2.5 text-xs flex-nowrap overflow-x-auto sm:overflow-visible max-w-full py-0.5 shrink-0 no-scrollbar">
            {/* 1. Live Clock Time Display */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-850 px-2.5 py-1.5 rounded-xl font-mono text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-800 shrink-0 text-xs font-semibold whitespace-nowrap" style={{ height: '38px' }} title="Live System Time">
              <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping shrink-0"></span>
              <span>{currentTime || '00:00:00'}</span>
            </div>

            {/* 2. Select Language */}
            <div className="relative shrink-0">
              <select
                value={selectedLanguage.code}
                onChange={(e) => {
                  changeLanguage(e.target.value);
                  showToast(`Language changed to ${languages.find(l => l.code === e.target.value)?.nativeName}`);
                }}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-1.5 pl-2.5 pr-7 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium text-xs cursor-pointer appearance-none transition-all duration-300 shadow-2xs whitespace-nowrap"
                style={{ height: '38px', minWidth: '125px' }}
                title="Select World Major Language"
                id="header-language-select"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100">
                    {lang.flag} {lang.nativeName}
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-500 dark:text-indigo-400">
                <Globe className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* 3. Export & Preview */}
            <button
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl transition-all font-semibold text-xs shadow-xs cursor-pointer shrink-0 whitespace-nowrap"
              style={{ height: '38px' }}
              title="Preview and Export Expenses (CSV, Google Sheets, PDF)"
              id="header-export-csv-btn"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Export & Preview</span>
            </button>

            {/* 4. Settings & Preferences */}
            <button
              onClick={() => {
                if (window.location.pathname === '/admin') {
                  window.history.pushState({}, '', '/');
                }
                setActiveTab('settings');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold text-xs transition-all cursor-pointer shrink-0 whitespace-nowrap bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-xs ${
                activeTab === 'settings' ? 'ring-2 ring-blue-400 ring-offset-1' : ''
              }`}
              style={{ height: '38px' }}
              title="Open Settings & Preferences"
              id="header-settings-btn"
            >
              <SettingsIcon className="h-4 w-4 shrink-0 text-white" />
              <span>{t('settings')}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-4 sm:px-6 lg:px-8 py-2">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            
            {/* Primary Navigation Cluster */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* 1. Dashboard & Trends */}
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
                id="tab-btn-dashboard"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard & Trends</span>
              </button>

              {/* 2. All Expenses */}
              <button
                onClick={() => setActiveTab('list')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === 'list'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
                id="tab-btn-expenses"
              >
                <ListFilter className="h-3.5 w-3.5" />
                <span>All Expenses</span>
                <span className={`px-1.5 py-0.2 text-xxs font-extrabold rounded-full ${
                  activeTab === 'list' ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                }`}>
                  {expenses.length}
                </span>
              </button>

              {/* 3. Financial Planning Group Dropdown Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsPlannerOpen(!isPlannerOpen)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer border ${
                    ['budgets', 'recurring', 'savings'].includes(activeTab)
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/60'
                  }`}
                  id="tab-btn-planner-group"
                >
                  <Target className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                  <span>Financial Planner</span>
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>

                {/* Dropdown Menu Items */}
                {isPlannerOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-1.5 space-y-0.5 animate-in fade-in slide-in-from-top-2">
                    <button
                      onClick={() => {
                        setActiveTab('budgets');
                        setIsPlannerOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'budgets' ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Target className="h-4 w-4 text-emerald-500" />
                      <div className="text-left">
                        <div className="block">Budget Setup</div>
                        <div className="text-xxs text-slate-400 font-normal">Monthly limits & alerts</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('recurring');
                        setIsPlannerOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'recurring' ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Repeat className="h-4 w-4 text-amber-500" />
                      <div className="text-left">
                        <div className="block">Recurring Bills</div>
                        <div className="text-xxs text-slate-400 font-normal">Subscriptions & auto-pay</div>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('savings');
                        setIsPlannerOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === 'savings' ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <PiggyBank className="h-4 w-4 text-sky-500" />
                      <div className="text-left">
                        <div className="block">Savings Goals</div>
                        <div className="text-xxs text-slate-400 font-normal">Vaults & liquidity target</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              {/* 4. AI Insights */}
              <button
                onClick={() => setActiveTab('insights')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
                  activeTab === 'insights'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
                id="tab-btn-insights"
              >
                <Brain className="h-3.5 w-3.5 text-amber-400" />
                <span>AI Insights</span>
              </button>

              {/* 5. Drawdown Hub */}
              <button
                onClick={() => {
                  if (window.location.pathname === '/admin') {
                    window.history.pushState({}, '', '/');
                  }
                  setActiveTab('drawdown');
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer border ${
                  activeTab === 'drawdown'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200/60 dark:border-indigo-900/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                }`}
                id="tab-btn-drawdown"
              >
                <Layers className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
                <span>Drawdown Hub</span>
              </button>
            </div>

            {/* Right Action Cluster */}
            <div className="flex items-center gap-2">
              {/* Primary Call to Action Button: Scan & Quick Add */}
              <button
                onClick={() => setActiveTab('add')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer shadow-xs ${
                  activeTab === 'add'
                    ? 'bg-emerald-600 text-white ring-2 ring-emerald-500 ring-offset-1'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
                id="tab-btn-quick-add-cta"
              >
                <Plus className="h-4 w-4" />
                <span>Scan & Quick Add</span>
              </button>
            </div>

          </div>
        </div>

        {/* Sub-Navigation Pills for Financial Planner Tabs */}
        {['budgets', 'recurring', 'savings'].includes(activeTab) && (
          <div className="bg-indigo-50/70 dark:bg-indigo-950/40 border-b border-indigo-100 dark:border-indigo-900/50 px-4 sm:px-6 lg:px-8 py-2 animate-in fade-in slide-in-from-top-1">
            <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs">
              <span className="text-xxs font-extrabold text-indigo-500 dark:text-indigo-400 uppercase tracking-wider mr-1">
                Planner Module:
              </span>
              <button
                onClick={() => setActiveTab('budgets')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  activeTab === 'budgets' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white'
                }`}
              >
                🎯 Budget Setup
              </button>
              <button
                onClick={() => setActiveTab('recurring')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  activeTab === 'recurring' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white'
                }`}
              >
                🔄 Recurring Bills
              </button>
              <button
                onClick={() => setActiveTab('savings')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  activeTab === 'savings' ? 'bg-indigo-600 text-white shadow-xs' : 'bg-white/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white'
                }`}
              >
                🐷 Savings Goals
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Grid Body Wrapper */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Dynamic feedback toast */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
            <div className="bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-xl border border-slate-800 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
            </div>
          </div>
        )}

        {/* Tab Views */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <Dashboard 
              expenses={expenses} 
              categoryBudgets={categoryBudgets} 
              recurringBills={recurringBills}
              savingsGoals={savingsGoals}
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-6">
                <QuickAdd onExpenseAdded={handleAddExpense} />
                <ExpenseList 
                  expenses={expenses} 
                  onDeleteExpense={handleDeleteExpense} 
                  onUpdateExpense={handleUpdateExpense}
                  onImportExpenses={handleImportExpenses}
                />
              </div>
              <div className="lg:col-span-4 space-y-6">
                <ReceiptScanner onExpenseAdded={handleAddExpense} />
                <ManualForm onExpenseAdded={handleAddExpense} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'budgets' && (
          <div className="space-y-8">
            <BudgetSetup 
              expenses={expenses} 
              categoryBudgets={categoryBudgets} 
              onUpdateBudgets={handleUpdateBudgets} 
            />
            <Dashboard 
              expenses={expenses} 
              categoryBudgets={categoryBudgets} 
              recurringBills={recurringBills}
              savingsGoals={savingsGoals}
            />
          </div>
        )}

        {activeTab === 'recurring' && (
          <div className="space-y-8">
            <RecurringBills 
              recurringBills={recurringBills} 
              onAddBill={handleAddBill}
              onUpdateBill={handleUpdateBill}
              onDeleteBill={handleDeleteBill}
              onConvertBillToExpense={handleConvertBillToExpense}
            />
          </div>
        )}

        {activeTab === 'savings' && (
          <div className="space-y-8">
            <SavingsGoals 
              savingsGoals={savingsGoals} 
              onAddGoal={handleAddGoal}
              onUpdateGoal={handleUpdateGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="space-y-8">
            <Insights expenses={expenses} categoryBudgets={categoryBudgets} />
            <Dashboard 
              expenses={expenses} 
              categoryBudgets={categoryBudgets} 
              recurringBills={recurringBills}
              savingsGoals={savingsGoals}
            />
          </div>
        )}

        {activeTab === 'drawdown' && (
          <div className="space-y-8">
            <DrawdownMenu
              expenses={expenses}
              recurringBills={recurringBills}
              categoryBudgets={categoryBudgets}
              onNavigateTab={(tab) => setActiveTab(tab as any)}
              onDeleteExpense={handleDeleteExpense}
            />
          </div>
        )}

        {activeTab === 'add' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-6">
              <QuickAdd onExpenseAdded={handleAddExpense} />
              <ManualForm onExpenseAdded={handleAddExpense} />
            </div>
            <div className="lg:col-span-5 space-y-6">
              <ReceiptScanner onExpenseAdded={handleAddExpense} />
            </div>
          </div>
        )}

        {activeTab === 'list' && (
          <div>
            <ExpenseList 
              expenses={expenses} 
              onDeleteExpense={handleDeleteExpense} 
              onUpdateExpense={handleUpdateExpense}
              onImportExpenses={handleImportExpenses}
              onOpenExportModal={() => setIsExportModalOpen(true)}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <div>
            <Settings
              expenses={expenses}
              categoryBudgets={categoryBudgets}
              isDarkMode={isDarkMode}
              onToggleDarkMode={() => setIsDarkMode(prev => !prev)}
              onUpdateBudgets={handleUpdateBudgets}
              onResetData={handleResetData}
              onOpenExportModal={() => setIsExportModalOpen(true)}
              onImportExpenses={handleImportExpenses}
              showToast={showToast}
            />
          </div>
        )}

        {activeTab === 'admin' && (
          <div>
            <AdminDashboard
              expenses={expenses}
              categoryBudgets={categoryBudgets}
              recurringBills={recurringBills}
              savingsGoals={savingsGoals}
              onDeleteExpense={handleDeleteExpense}
              onResetData={handleResetData}
              onImportExpenses={handleImportExpenses}
              showToast={showToast}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          </div>
        )}
      </main>

      {/* Global Export Preview Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        expenses={expenses}
      />

      {/* Comprehensive Application Footer with Feedback Box */}
      <Footer 
        onNavigateTab={(tab) => setActiveTab(tab)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        showToast={showToast}
        expensesCount={expenses.length}
      />
    </div>
  );
}
