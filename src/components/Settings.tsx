import React, { useState } from 'react';
import { 
  Globe, 
  Coins, 
  Sun, 
  Moon, 
  Database, 
  RefreshCcw, 
  Download, 
  Upload, 
  Sliders, 
  Sparkles, 
  ShieldCheck, 
  Cpu, 
  AlertTriangle,
  CheckCircle2,
  Lock,
  Layers,
  RotateCcw,
  Languages,
  Server,
  MapPin
} from 'lucide-react';
import { useLanguage, WORLD_MAJOR_LANGUAGES } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { CategoryBudgets, Expense } from '../types';

interface SettingsProps {
  expenses: Expense[];
  categoryBudgets: CategoryBudgets;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onUpdateBudgets: (newBudgets: CategoryBudgets) => void;
  onResetData: () => void;
  onOpenExportModal: () => void;
  onImportExpenses: (newExpenses: any[]) => void;
  showToast: (msg: string) => void;
}

export default function Settings({
  expenses,
  categoryBudgets,
  isDarkMode,
  onToggleDarkMode,
  onUpdateBudgets,
  onResetData,
  onOpenExportModal,
  onImportExpenses,
  showToast
}: SettingsProps) {
  const { selectedLanguage, languages, changeLanguage, t } = useLanguage();
  const { selectedCurrency, currencies, changeCurrency, isFluctuating, toggleFluctuation, refreshRates, isLoadingRates, ratesSource } = useCurrency();

  const [editingBudgets, setEditingBudgets] = useState<CategoryBudgets>({ ...categoryBudgets });
  const [isSavedBudgets, setIsSavedBudgets] = useState(false);
  const [aiAutoTag, setAiAutoTag] = useState(true);
  const [aiVoiceReceipts, setAiVoiceReceipts] = useState(true);
  const [regionalDefault, setRegionalDefault] = useState<string>(() => {
    return localStorage.getItem('trackmyexp_regional_default') || 'europe-west1';
  });

  const handleRegionChange = (newRegion: string) => {
    setRegionalDefault(newRegion);
    localStorage.setItem('trackmyexp_regional_default', newRegion);
    const regionNames: Record<string, string> = {
      'europe-west1': 'europe-west1 (Belgium) [Default]',
      'europe-west3': 'europe-west3 (Frankfurt)',
      'europe-west4': 'europe-west4 (Eemshaven)',
      'us-central1': 'us-central1 (Iowa)',
      'us-east1': 'us-east1 (South Carolina)',
      'asia-east1': 'asia-east1 (Taiwan)'
    };
    showToast(`Regional default updated to ${regionNames[newRegion] || newRegion}`);
  };

  const handleBudgetChange = (category: string, value: string) => {
    const num = parseFloat(value) || 0;
    setEditingBudgets(prev => ({
      ...prev,
      [category]: num
    }));
    setIsSavedBudgets(false);
  };

  const handleSaveBudgets = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateBudgets(editingBudgets);
    setIsSavedBudgets(true);
    showToast('Category monthly budget limits updated successfully.');
    setTimeout(() => setIsSavedBudgets(false), 3000);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto" id="settings-tab-view">
      {/* Settings Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/60 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Sliders className="h-5 w-5" />
              </span>
              <span className="text-xxs px-2.5 py-0.5 rounded-full font-extrabold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 uppercase tracking-widest">
                App Control Panel
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white tracking-tight">
              {t('settings')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Customize language, display currency, theme appearance, category limits, AI preferences, and data backup controls.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              onClick={onOpenExportModal}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>{t('exportData')}</span>
            </button>
            <button
              onClick={onResetData}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all cursor-pointer"
            >
              <RefreshCcw className="h-4 w-4 text-amber-400" />
              <span>{t('resetDemo')}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* 1. WORLD MAJOR LANGUAGES SETTINGS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Globe className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  {t('languagePreference')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select from World Major Languages
                </p>
              </div>
            </div>
            <span className="text-lg">{selectedLanguage.flag}</span>
          </div>

          {/* Select Dropdown Menu */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {t('selectLanguage')} ({languages.length} World Languages):
            </label>
            <div className="relative">
              <select
                value={selectedLanguage.code}
                onChange={(e) => {
                  changeLanguage(e.target.value);
                  showToast(`Language switched to ${WORLD_MAJOR_LANGUAGES.find(l => l.code === e.target.value)?.nativeName}`);
                }}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 py-2.5 pl-3.5 pr-10 rounded-xl font-medium text-xs sm:text-sm focus:ring-2 focus:ring-indigo-500 cursor-pointer appearance-none shadow-xs"
                id="settings-language-select"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 py-1">
                    {lang.flag} {lang.nativeName} — {lang.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <Languages className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Popular Language Quick Chips */}
          <div className="pt-2">
            <span className="text-xxs font-bold text-slate-400 uppercase tracking-wider block mb-2">Quick Select Major Languages:</span>
            <div className="flex flex-wrap gap-1.5">
              {languages.slice(0, 8).map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    changeLanguage(lang.code);
                    showToast(`Language set to ${lang.nativeName}`);
                  }}
                  className={`text-xxs px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition-all cursor-pointer border ${
                    selectedLanguage.code === lang.code
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. CURRENCY & FOREX SETTINGS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                <Coins className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  {t('currencyPreference')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Global currency units & exchange rates
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 rounded-lg">
              1 USD = {selectedCurrency.rate} {selectedCurrency.code}
            </span>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              {t('selectCurrency')}:
            </label>
            <select
              value={selectedCurrency.code}
              onChange={(e) => {
                changeCurrency(e.target.value);
                showToast(`Display currency changed to ${e.target.value}`);
              }}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 py-2.5 px-3.5 rounded-xl font-medium text-xs sm:text-sm focus:ring-2 focus:ring-amber-500 cursor-pointer shadow-xs"
              id="settings-currency-select"
            >
              {currencies.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.flag} {curr.code} ({curr.symbol}) — {curr.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2 space-y-2 text-xs border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Live Forex Auto Fluctuation:</span>
              <button
                onClick={toggleFluctuation}
                className={`px-3 py-1 rounded-lg font-bold text-xxs transition-all cursor-pointer ${
                  isFluctuating 
                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFluctuating ? 'ACTIVE (Realtime)' : 'PAUSED'}
              </button>
            </div>

            <div className="flex items-center justify-between text-xxs text-slate-400">
              <span>Feed Source: {ratesSource}</span>
              <button
                onClick={refreshRates}
                disabled={isLoadingRates}
                className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold cursor-pointer disabled:opacity-50"
              >
                {isLoadingRates ? 'Updating Rates...' : 'Refresh Rates Now'}
              </button>
            </div>
          </div>
        </div>

        {/* 3. APPEARANCE & THEME SETTINGS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
              {isDarkMode ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                {t('themeMode')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch visual dark canvas & eye-comfort mode
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                if (isDarkMode) onToggleDarkMode();
              }}
              className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                !isDarkMode 
                  ? 'bg-sky-50/80 text-sky-900 border-sky-400 ring-2 ring-sky-400/30 font-bold shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              <Sun className="h-6 w-6 text-amber-500" />
              <span className="text-xs">Light Mode</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isDarkMode) onToggleDarkMode();
              }}
              className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                isDarkMode 
                  ? 'bg-slate-800 text-white border-indigo-500 ring-2 ring-indigo-500/30 font-bold shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Moon className="h-6 w-6 text-indigo-400" />
              <span className="text-xs">Dark Mode</span>
            </button>
          </div>
        </div>

        {/* 4. AI & AUTOMATION PREFERENCES */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                {t('aiPreferences')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gemini 3.5 Flash vision OCR & Voice engine
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Auto-Categorize Expense Tags</span>
                <span className="text-xxs text-slate-400">Automatically predict tags and category classifications</span>
              </div>
              <input
                type="checkbox"
                checked={aiAutoTag}
                onChange={(e) => setAiAutoTag(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 dark:text-slate-200 block">Voice Receipt Natural Language Parsing</span>
                <span className="text-xxs text-slate-400">Allow voice recordings to populate amount & line items</span>
              </div>
              <input
                type="checkbox"
                checked={aiVoiceReceipts}
                onChange={(e) => setAiVoiceReceipts(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
              />
            </label>
          </div>
        </div>

        {/* REGIONAL DEFAULT SETTINGS */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                  Regional Default Setting
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Primary data processing & server hosting region
                </p>
              </div>
            </div>
            <span className="text-xxs font-mono font-bold px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 rounded-md border border-blue-200 dark:border-blue-900">
              {regionalDefault}
            </span>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Default Cloud Region & Datacenter Location:
            </label>
            <div className="relative">
              <select
                value={regionalDefault}
                onChange={(e) => handleRegionChange(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 py-2.5 pl-3.5 pr-10 rounded-xl font-semibold text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 cursor-pointer shadow-xs"
                id="settings-regional-default-select"
              >
                <option value="europe-west1">🇧🇪 europe-west1 (Belgium) [Primary Regional Default]</option>
                <option value="europe-west3">🇩🇪 europe-west3 (Frankfurt, Germany)</option>
                <option value="europe-west4">🇳🇱 europe-west4 (Eemshaven, Netherlands)</option>
                <option value="us-central1">🇺🇸 us-central1 (Iowa, United States)</option>
                <option value="us-east1">🇺🇸 us-east1 (South Carolina, United States)</option>
                <option value="asia-east1">🇹🇼 asia-east1 (Taiwan, Asia-Pacific)</option>
              </select>
            </div>
            <div className="p-3 bg-blue-50/50 dark:bg-blue-950/30 rounded-xl border border-blue-200/60 dark:border-blue-900/40 text-xxs text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <Server className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
              <span>
                <strong>Default Regional Active:</strong> Requests, Gemini AI OCR processing, and Cloud Run microservices default to <strong>europe-west1 (Belgium)</strong> for high throughput and European data compliance.
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* 5. CATEGORY BUDGETS CONFIGURATION SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
                {t('budgetCategorySettings')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Set monthly spending threshold limits per category
              </p>
            </div>
          </div>

          {isSavedBudgets && (
            <span className="flex items-center gap-1 text-xs text-emerald-600 font-bold animate-in fade-in">
              <CheckCircle2 className="h-4 w-4" />
              Saved!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveBudgets} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(editingBudgets).map(([cat, val]) => (
              <div key={cat} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  {cat}:
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                    {selectedCurrency.symbol}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={val}
                    onChange={(e) => handleBudgetChange(cat, e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono font-bold text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              Save Budget Limits
            </button>
          </div>
        </form>
      </div>

      {/* 6. DATA BACKUP, EXPORT & RESET SAFEGUARDS */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-slate-900 dark:text-white text-base">
              {t('dataBackupSection')}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              CSV Export, backup restore, demo seed refresh & local cache management
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Download className="h-4 w-4 text-emerald-500" />
              <span>Full Data Export</span>
            </h4>
            <p className="text-xxs text-slate-500 dark:text-slate-400">
              Preview and export all {expenses.length} expenses to CSV, Google Sheets, or PDF report format.
            </p>
            <button
              onClick={onOpenExportModal}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xxs transition-all cursor-pointer shadow-xs"
            >
              Open Export Preview Modal
            </button>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <RefreshCcw className="h-4 w-4 text-amber-500" />
              <span>Restore Demo Seeds</span>
            </h4>
            <p className="text-xxs text-slate-500 dark:text-slate-400">
              Reset application entries back to high-fidelity initial demonstration seed records.
            </p>
            <button
              onClick={onResetData}
              className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xxs transition-all cursor-pointer shadow-xs"
            >
              Reset Demo Seeds
            </button>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700 space-y-2">
            <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-indigo-500" />
              <span>Privacy & Storage</span>
            </h4>
            <p className="text-xxs text-slate-500 dark:text-slate-400">
              All financial entries remain 100% private in browser client cache with offline access.
            </p>
            <div className="p-1.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xxs font-semibold text-center border border-indigo-200/50 dark:border-indigo-900/50">
              Local Storage Active
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
