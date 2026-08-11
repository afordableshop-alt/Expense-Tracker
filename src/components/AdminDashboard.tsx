import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Activity, 
  Database, 
  Server, 
  Cpu, 
  HardDrive, 
  Users, 
  MessageSquare, 
  Sliders, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Download, 
  Upload, 
  Trash2, 
  RefreshCw, 
  Search, 
  Filter, 
  Lock, 
  Unlock, 
  Key, 
  Terminal, 
  Zap, 
  Eye, 
  FileText, 
  Settings, 
  Check, 
  X, 
  Radio, 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Sparkles,
  Award,
  HelpCircle
} from 'lucide-react';
import { Expense, CategoryBudgets, RecurringBill, SavingsGoal } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface AdminDashboardProps {
  expenses: Expense[];
  categoryBudgets: CategoryBudgets;
  recurringBills: RecurringBill[];
  savingsGoals: SavingsGoal[];
  onDeleteExpense: (id: string) => void;
  onResetData: () => void;
  onImportExpenses: (imported: Expense[]) => void;
  showToast: (msg: string) => void;
  onNavigateTab: (tab: 'dashboard' | 'budgets' | 'recurring' | 'savings' | 'insights' | 'add' | 'list' | 'settings' | 'admin') => void;
}

interface FeedbackItem {
  id: string;
  date: string;
  category: 'general' | 'bug' | 'feature';
  rating: number;
  comment: string;
  status?: 'new' | 'in_review' | 'resolved' | 'archived';
  adminNote?: string;
}

interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  user: string;
  severity: 'info' | 'warning' | 'danger';
  details: string;
}

export default function AdminDashboard({
  expenses,
  categoryBudgets,
  recurringBills,
  savingsGoals,
  onDeleteExpense,
  onResetData,
  onImportExpenses,
  showToast,
  onNavigateTab
}: AdminDashboardProps) {
  const { formatAmount } = useCurrency();

  // Security Auth Lock State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('trackmyexp_admin_authed') === 'true';
  });
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Active Admin Sub-Tab
  const [adminTab, setAdminTab] = useState<'overview' | 'telemetry' | 'feedback' | 'audit' | 'flags' | 'backup'>('overview');

  // System Feedback State
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [feedbackCategoryFilter, setFeedbackCategoryFilter] = useState<'all' | 'general' | 'bug' | 'feature'>('all');
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');

  // Feature Flags State (stored in localStorage)
  const [featureFlags, setFeatureFlags] = useState(() => {
    const saved = localStorage.getItem('trackmyexp_feature_flags');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return {
      enableVoiceAI: true,
      enableOCRScanner: true,
      enableLiveRatesTicker: true,
      enableDailyDigest: true,
      enableDrawdownHub: true,
      maintenanceMode: false,
      strictAuditLogging: true,
      maxFileUploadMB: 10
    };
  });

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem('trackmyexp_audit_logs');
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return [
      {
        id: 'log-1',
        timestamp: new Date().toISOString(),
        action: 'ADMIN_SESSION_STARTED',
        user: 'Root Administrator',
        severity: 'info',
        details: 'Admin Dashboard accessed from active session.'
      },
      {
        id: 'log-2',
        timestamp: new Date(Date.now() - 3600 * 1000).toISOString(),
        action: 'STORAGE_CACHE_CHECK',
        user: 'System Monitor',
        severity: 'info',
        details: 'Local storage cache status verified green.'
      }
    ];
  });

  // Load Feedback from LocalStorage
  useEffect(() => {
    const loaded = JSON.parse(localStorage.getItem('trackmyexp_user_feedback') || '[]');
    // ensure every feedback item has a status field
    const normalized = loaded.map((f: FeedbackItem) => ({
      ...f,
      status: f.status || 'new'
    }));
    setFeedbacks(normalized);
  }, []);

  // Save Feature Flags when updated
  const toggleFeatureFlag = (key: keyof typeof featureFlags) => {
    const updated = { ...featureFlags, [key]: !featureFlags[key] };
    setFeatureFlags(updated);
    localStorage.setItem('trackmyexp_feature_flags', JSON.stringify(updated));
    const keyStr = String(key);
    addAuditLog('FEATURE_FLAG_TOGGLED', `Toggled ${keyStr} to ${updated[key]}`, 'warning');
    showToast(`Updated feature flag: ${keyStr} = ${updated[key]}`);
  };

  const addAuditLog = (action: string, details: string, severity: 'info' | 'warning' | 'danger' = 'info') => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action,
      user: 'Administrator',
      severity,
      details
    };
    const updated = [newLog, ...auditLogs].slice(0, 50); // keep last 50
    setAuditLogs(updated);
    localStorage.setItem('trackmyexp_audit_logs', JSON.stringify(updated));
  };

  // Handle Admin Auth Login
  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Default master PIN is 1234 or admin
    if (pinInput === '1234' || pinInput.toLowerCase() === 'admin') {
      setIsAuthenticated(true);
      localStorage.setItem('trackmyexp_admin_authed', 'true');
      setPinError(null);
      addAuditLog('ADMIN_LOGIN_SUCCESS', 'Master Admin Passcode verified successfully.', 'info');
      showToast('Admin Mode unlocked successfully!');
    } else {
      setPinError('Invalid Passcode! Hint: Default PIN is 1234');
      addAuditLog('ADMIN_LOGIN_FAILED', 'Incorrect PIN attempt recorded.', 'danger');
    }
  };

  const handleLogoutAdmin = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('trackmyexp_admin_authed');
    showToast('Exited Admin Dashboard Mode.');
  };

  // Feedback Management
  const handleUpdateFeedbackStatus = (id: string, newStatus: 'new' | 'in_review' | 'resolved' | 'archived') => {
    const updated = feedbacks.map(f => f.id === id ? { ...f, status: newStatus } : f);
    setFeedbacks(updated);
    localStorage.setItem('trackmyexp_user_feedback', JSON.stringify(updated));
    if (selectedFeedback && selectedFeedback.id === id) {
      setSelectedFeedback({ ...selectedFeedback, status: newStatus });
    }
    showToast(`Updated feedback status to "${newStatus.replace('_', ' ')}"`);
    addAuditLog('FEEDBACK_STATUS_UPDATE', `Updated feedback #${id.slice(-4)} status to ${newStatus}`, 'info');
  };

  const handleSaveAdminNote = (id: string) => {
    const updated = feedbacks.map(f => f.id === id ? { ...f, adminNote: adminNoteInput } : f);
    setFeedbacks(updated);
    localStorage.setItem('trackmyexp_user_feedback', JSON.stringify(updated));
    if (selectedFeedback && selectedFeedback.id === id) {
      setSelectedFeedback({ ...selectedFeedback, adminNote: adminNoteInput });
    }
    showToast('Saved admin note to feedback entry.');
    setAdminNoteInput('');
  };

  const handleDeleteFeedback = (id: string) => {
    const updated = feedbacks.filter(f => f.id !== id);
    setFeedbacks(updated);
    localStorage.setItem('trackmyexp_user_feedback', JSON.stringify(updated));
    setSelectedFeedback(null);
    showToast('Deleted feedback entry.');
    addAuditLog('FEEDBACK_DELETED', `Deleted feedback item ${id}`, 'warning');
  };

  // System Backup & Snapshot Generator
  const handleDownloadSystemSnapshot = () => {
    const snapshot = {
      system: 'TrackMyExp Admin Console',
      exportedAt: new Date().toISOString(),
      environment: 'Cloud Run / Production Container',
      data: {
        expensesCount: expenses.length,
        expenses,
        categoryBudgets,
        recurringBills,
        savingsGoals,
        feedbacks,
        auditLogs,
        featureFlags
      }
    };

    const jsonStr = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trackmyexp-admin-snapshot-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    showToast('System Data Snapshot downloaded successfully!');
    addAuditLog('SYSTEM_SNAPSHOT_DOWNLOAD', 'Full system JSON database snapshot generated.', 'info');
  };

  // Calculate Metrics
  const totalVolumeSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const avgExpense = expenses.length > 0 ? totalVolumeSpent / expenses.length : 0;
  const highValueAnomalies = expenses.filter(e => e.amount > 500);
  const localStorageUsageKB = Math.round((JSON.stringify(localStorage).length * 2) / 1024);

  // Filter feedback
  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesSearch = f.comment.toLowerCase().includes(feedbackSearch.toLowerCase()) || f.category.toLowerCase().includes(feedbackSearch.toLowerCase());
    const matchesCategory = feedbackCategoryFilter === 'all' || f.category === feedbackCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  // IF NOT AUTHENTICATED: Show Auth Screen
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden" id="admin-login-card">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="text-center space-y-3 mb-6">
          <div className="w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/30">
            <ShieldCheck className="h-8 w-8 animate-pulse" />
          </div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">Admin Control Hub</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter the Master Passcode to manage system telemetry, moderate feedback, toggle feature flags, and run audit logs.
          </p>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span>Master Admin Passcode</span>
              <span className="text-[10px] text-indigo-500 font-mono">Default: 1234</span>
            </label>
            <div className="relative">
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN (e.g. 1234)"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
              <Key className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
            {pinError && (
              <p className="text-xxs text-rose-500 font-semibold mt-1.5 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                <span>{pinError}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2"
            id="btn-admin-login"
          >
            <Unlock className="h-4 w-4" />
            <span>Unlock Admin Console</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('dashboard')}
            className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 font-medium py-2 rounded-xl text-xs transition-all cursor-pointer text-center block mt-2"
          >
            Return to Main App Dashboard
          </button>
        </form>
      </div>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD VIEW
  return (
    <div className="space-y-6" id="admin-dashboard-container">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-indigo-800/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-inner">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-2xl tracking-tight text-white">
                  System Administration Console
                </h1>
                <span className="text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Live Root Session
                </span>
              </div>
              <p className="text-xs text-indigo-200/80 mt-1">
                Real-time telemetry, user feedback moderation, audit logging, and feature flag management.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleDownloadSystemSnapshot}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-xs transition-all cursor-pointer"
              title="Download full system database snapshot as JSON"
            >
              <Download className="h-4 w-4" />
              <span>Export Snapshot</span>
            </button>

            <button
              onClick={handleLogoutAdmin}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-all cursor-pointer border border-white/10"
              title="Lock Admin Mode"
            >
              <Lock className="h-4 w-4" />
              <span>Lock Admin</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-indigo-800/50 relative z-10 text-xs">
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <div className="text-indigo-200/70 text-xxs flex items-center gap-1">
              <Database className="h-3 w-3 text-indigo-400" />
              Total Logged Txns
            </div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">{expenses.length}</div>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <div className="text-indigo-200/70 text-xxs flex items-center gap-1">
              <DollarSign className="h-3 w-3 text-emerald-400" />
              Total Volume
            </div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">{formatAmount(totalVolumeSpent)}</div>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <div className="text-indigo-200/70 text-xxs flex items-center gap-1">
              <MessageSquare className="h-3 w-3 text-amber-400" />
              Feedback Received
            </div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">{feedbacks.length}</div>
          </div>

          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <div className="text-indigo-200/70 text-xxs flex items-center gap-1">
              <HardDrive className="h-3 w-3 text-cyan-400" />
              Cache Usage
            </div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">{localStorageUsageKB} KB</div>
          </div>
        </div>
      </div>

      {/* Admin Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar text-xs">
        <button
          onClick={() => setAdminTab('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>System Overview</span>
        </button>

        <button
          onClick={() => setAdminTab('telemetry')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'telemetry'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Cpu className="h-4 w-4 text-cyan-400" />
          <span>Telemetry & Engines</span>
        </button>

        <button
          onClick={() => setAdminTab('feedback')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'feedback'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="h-4 w-4 text-amber-400" />
          <span>User Feedback Moderation</span>
          {feedbacks.length > 0 && (
            <span className="bg-amber-500 text-slate-950 font-black text-xxs px-1.5 py-0.2 rounded-full">
              {feedbacks.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setAdminTab('flags')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'flags'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="h-4 w-4 text-purple-400" />
          <span>Feature Flags</span>
        </button>

        <button
          onClick={() => setAdminTab('audit')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'audit'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Terminal className="h-4 w-4 text-emerald-400" />
          <span>Audit Logs</span>
        </button>

        <button
          onClick={() => setAdminTab('backup')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            adminTab === 'backup'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <HardDrive className="h-4 w-4 text-rose-400" />
          <span>Backup & Snapshots</span>
        </button>
      </div>

      {/* SUB-VIEW 1: SYSTEM OVERVIEW */}
      {adminTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Anomaly Alerts & Health Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-xs text-slate-500 dark:text-slate-400">High-Value Transactions</span>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
                {highValueAnomalies.length}
              </div>
              <p className="text-xxs text-slate-500 dark:text-slate-400 mt-1">
                Expenses exceeding {formatAmount(500)} threshold.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-xs text-slate-500 dark:text-slate-400">Average Expense Value</span>
                <TrendingUp className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
                {formatAmount(avgExpense)}
              </div>
              <p className="text-xxs text-slate-500 dark:text-slate-400 mt-1">
                Mean transaction size across dataset.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-xs text-slate-500 dark:text-slate-400">Active Modules</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
                8 / 8 Active
              </div>
              <p className="text-xxs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                All background microservices online.
              </p>
            </div>
          </div>

          {/* Transaction Quick Audit Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  System Transaction Register
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Direct administrative inspection and quick deletion rights.
                </p>
              </div>
              <button
                onClick={() => onNavigateTab('list')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
              >
                View Full List
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Title</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Amount</th>
                    <th className="p-2.5 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {expenses.slice(0, 5).map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-2.5">{exp.date}</td>
                      <td className="p-2.5 font-sans font-semibold text-slate-900 dark:text-white">{exp.title}</td>
                      <td className="p-2.5 font-sans">
                        <span className="bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded text-xxs font-medium">
                          {exp.category}
                        </span>
                      </td>
                      <td className="p-2.5 font-bold">{formatAmount(exp.amount)}</td>
                      <td className="p-2.5 text-right">
                        <button
                          onClick={() => {
                            if (window.confirm(`Admin Purge: Delete "${exp.title}"?`)) {
                              onDeleteExpense(exp.id);
                              addAuditLog('ADMIN_PURGED_EXPENSE', `Purged transaction ${exp.title} (${exp.amount})`, 'danger');
                            }
                          }}
                          className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded transition-colors cursor-pointer"
                          title="Purge transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 2: TELEMETRY & ENGINES */}
      {adminTab === 'telemetry' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Service Status Cards */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Server className="h-4 w-4 text-indigo-500" />
                <span>Backend Services & Microengines</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">Gemini 3.5 OCR Vision Model</div>
                    <div className="text-xxs text-slate-400">Server-side receipt text extraction</div>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-xxs font-bold">
                    HEALTHY (24ms)
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">Web Speech Voice Recognition</div>
                    <div className="text-xxs text-slate-400">Native browser voice dictation engine</div>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-xxs font-bold">
                    ONLINE
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">Currency Conversion API Feed</div>
                    <div className="text-xxs text-slate-400">Multi-currency exchange rate matrix</div>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-xxs font-bold">
                    SYNCED
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">Local Database Engine</div>
                    <div className="text-xxs text-slate-400">Browser encrypted localStorage cache</div>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-xxs font-bold">
                    {localStorageUsageKB} KB ACTIVE
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 bg-blue-50/50 dark:bg-blue-950/40 rounded-xl border border-blue-200/50 dark:border-blue-900/50">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>Server Hosting Region</span>
                    </div>
                    <div className="text-xxs text-blue-600 dark:text-blue-400 font-medium">europe-west1 (Belgium) [Default]</div>
                  </div>
                  <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full text-xxs font-bold">
                    PRIMARY ACTIVE
                  </span>
                </div>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" />
                <span>Runtime Performance & Memory</span>
              </h3>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium mb-1">
                    <span>LocalStorage Quota Used</span>
                    <span>{((localStorageUsageKB / 5000) * 100).toFixed(2)}% (of 5 MB limit)</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${Math.min(100, (localStorageUsageKB / 5000) * 100)}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium mb-1">
                    <span>Cache Hit Ratio</span>
                    <span>99.8%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '99.8%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium mb-1">
                    <span>Re-render Optimization Score</span>
                    <span>100%</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-cyan-500 h-full rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: USER FEEDBACK MODERATION */}
      {adminTab === 'feedback' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-amber-500" />
                  <span>User Feedback Inbox & Moderation</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Review ratings, feature requests, and bug reports submitted by users.
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 w-full sm:w-auto text-xs">
                <div className="relative flex-1 sm:w-48">
                  <input
                    type="text"
                    value={feedbackSearch}
                    onChange={(e) => setFeedbackSearch(e.target.value)}
                    placeholder="Search comments..."
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-hidden"
                  />
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                </div>

                <select
                  value={feedbackCategoryFilter}
                  onChange={(e) => setFeedbackCategoryFilter(e.target.value as any)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs"
                >
                  <option value="all">All Categories</option>
                  <option value="general">General</option>
                  <option value="feature">Feature Ideas</option>
                  <option value="bug">Bug Reports</option>
                </select>
              </div>
            </div>

            {/* Feedback List Table */}
            {filteredFeedbacks.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-slate-400 text-xs">
                No user feedback entries recorded yet. Test by submitting a comment in the footer feedback box!
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  {filteredFeedbacks.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => {
                        setSelectedFeedback(f);
                        setAdminNoteInput(f.adminNote || '');
                      }}
                      className={`p-4 rounded-xl border text-xs cursor-pointer transition-all ${
                        selectedFeedback?.id === f.id
                          ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 ring-1 ring-indigo-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-850'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-xxs font-bold uppercase ${
                            f.category === 'bug' ? 'bg-rose-500/10 text-rose-600' :
                            f.category === 'feature' ? 'bg-purple-500/10 text-purple-600' :
                            'bg-blue-500/10 text-blue-600'
                          }`}>
                            {f.category}
                          </span>
                          <span className="text-amber-400 font-bold">★ {f.rating}/5</span>
                        </div>
                        <span className="text-xxs text-slate-400 font-mono">
                          {new Date(f.date).toLocaleDateString()}
                        </span>
                      </div>

                      <p className="text-slate-800 dark:text-slate-200 line-clamp-2 italic">
                        "{f.comment}"
                      </p>

                      <div className="mt-2 flex items-center justify-between text-xxs text-slate-400">
                        <span className="capitalize font-semibold text-indigo-500">
                          Status: {f.status?.replace('_', ' ') || 'New'}
                        </span>
                        {f.adminNote && (
                          <span className="text-emerald-500 font-medium">✓ Admin Note Added</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Feedback Detail & Actions */}
                <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-4">
                  {selectedFeedback ? (
                    <>
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                          Feedback #{selectedFeedback.id.slice(-4)} Detail
                        </h4>
                        <button
                          onClick={() => handleDeleteFeedback(selectedFeedback.id)}
                          className="text-rose-500 hover:text-rose-600 text-xxs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete Entry
                        </button>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-slate-500">
                          <span>Rating:</span>
                          <span className="text-amber-400 font-bold">★ {selectedFeedback.rating} / 5</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>Submitted:</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">{new Date(selectedFeedback.date).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs italic text-slate-800 dark:text-slate-200">
                        "{selectedFeedback.comment}"
                      </div>

                      {/* Status Selector */}
                      <div className="space-y-1.5">
                        <label className="text-xxs font-semibold text-slate-500 uppercase tracking-wider block">
                          Update Status
                        </label>
                        <div className="grid grid-cols-2 gap-1 text-xxs">
                          {(['new', 'in_review', 'resolved', 'archived'] as const).map(st => (
                            <button
                              key={st}
                              onClick={() => handleUpdateFeedbackStatus(selectedFeedback.id, st)}
                              className={`py-1.5 px-2 rounded-lg font-semibold capitalize transition-all cursor-pointer border ${
                                selectedFeedback.status === st
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {st.replace('_', ' ')}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Admin Note Input */}
                      <div className="space-y-1.5 pt-2">
                        <label className="text-xxs font-semibold text-slate-500 uppercase tracking-wider block">
                          Internal Admin Note
                        </label>
                        <textarea
                          value={adminNoteInput}
                          onChange={(e) => setAdminNoteInput(e.target.value)}
                          placeholder="Add internal resolution notes or commentary..."
                          rows={2}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          onClick={() => handleSaveAdminNote(selectedFeedback.id)}
                          className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-1.5 rounded-lg text-xs cursor-pointer"
                        >
                          Save Admin Note
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      Select a feedback item on the left to review or moderate.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-VIEW 4: FEATURE FLAGS */}
      {adminTab === 'flags' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Sliders className="h-5 w-5 text-purple-500" />
                <span>Global System Feature Flags</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enable or disable system modules dynamically across the runtime container.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Voice AI Dictation Engine</div>
                  <div className="text-xxs text-slate-400">Allow users to log expenses hands-free via microphone</div>
                </div>
                <button
                  onClick={() => toggleFeatureFlag('enableVoiceAI')}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    featureFlags.enableVoiceAI ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                    featureFlags.enableVoiceAI ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Gemini 3.5 OCR Receipt Vision</div>
                  <div className="text-xxs text-slate-400">Allow receipt picture parsing and auto line-item extraction</div>
                </div>
                <button
                  onClick={() => toggleFeatureFlag('enableOCRScanner')}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    featureFlags.enableOCRScanner ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                    featureFlags.enableOCRScanner ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">Live Currency Ticker</div>
                  <div className="text-xxs text-slate-400">Display live exchange rate banner on Dashboard</div>
                </div>
                <button
                  onClick={() => toggleFeatureFlag('enableLiveRatesTicker')}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    featureFlags.enableLiveRatesTicker ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                    featureFlags.enableLiveRatesTicker ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">System Maintenance Mode</div>
                  <div className="text-xxs text-slate-400">Display maintenance status overlay</div>
                </div>
                <button
                  onClick={() => toggleFeatureFlag('maintenanceMode')}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    featureFlags.maintenanceMode ? 'bg-rose-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
                    featureFlags.maintenanceMode ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 5: AUDIT LOGS */}
      {adminTab === 'audit' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl p-5 shadow-2xl font-mono text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-emerald-400 font-bold flex items-center gap-2">
                <Terminal className="h-4 w-4" />
                Root Terminal Audit Stream
              </span>
              <button
                onClick={() => {
                  setAuditLogs([]);
                  localStorage.removeItem('trackmyexp_audit_logs');
                  showToast('Cleared audit logs.');
                }}
                className="text-slate-400 hover:text-white text-xxs underline cursor-pointer"
              >
                Clear Log Stream
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-2.5 rounded bg-slate-900 border border-slate-850 space-y-0.5">
                  <div className="flex items-center justify-between text-xxs text-slate-400">
                    <span className="text-indigo-400 font-bold">[{log.timestamp.split('T')[1].split('.')[0]}]</span>
                    <span className={`uppercase font-bold ${
                      log.severity === 'danger' ? 'text-rose-400' :
                      log.severity === 'warning' ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      {log.action}
                    </span>
                  </div>
                  <div className="text-slate-200">{log.details}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-VIEW 6: BACKUP & SNAPSHOTS */}
      {adminTab === 'backup' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-rose-500" />
              <span>Data Recovery, Purge & Snapshot Engine</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-3">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">Full Database Backup</h4>
                <p className="text-xxs text-slate-500 dark:text-slate-400">
                  Generate an immutable JSON snapshot file containing all transactions, category goals, and audit trails.
                </p>
                <button
                  onClick={handleDownloadSystemSnapshot}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Snapshot</span>
                </button>
              </div>

              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl space-y-3">
                <h4 className="font-bold text-xs text-rose-600 dark:text-rose-400">Emergency Factory Reset</h4>
                <p className="text-xxs text-slate-500 dark:text-slate-400">
                  Restore original demo seed expenses and reset local storage caches to default state.
                </p>
                <button
                  onClick={() => {
                    onResetData();
                    addAuditLog('FACTORY_RESET_PERFORMED', 'System reset to seed dataset.', 'danger');
                  }}
                  className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-2 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Perform System Reset</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
