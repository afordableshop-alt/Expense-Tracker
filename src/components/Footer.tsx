import React, { useState } from 'react';
import { 
  MessageSquare, 
  Send, 
  Star, 
  ShieldCheck, 
  Database, 
  Lock, 
  Sparkles, 
  ExternalLink, 
  HelpCircle, 
  CheckCircle2, 
  Heart, 
  RefreshCw,
  Globe,
  Coins,
  Download,
  Check
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';

interface FooterProps {
  onNavigateTab: (tab: 'dashboard' | 'budgets' | 'recurring' | 'savings' | 'insights' | 'add' | 'list' | 'settings' | 'admin') => void;
  onOpenExportModal: () => void;
  showToast: (msg: string) => void;
  expensesCount: number;
}

export default function Footer({ onNavigateTab, onOpenExportModal, showToast, expensesCount }: FooterProps) {
  const { selectedCurrency } = useCurrency();
  const { selectedLanguage } = useLanguage();
  const [feedbackCategory, setFeedbackCategory] = useState<'general' | 'bug' | 'feature'>('general');
  const [rating, setRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;

    // Save to localStorage for persistence
    const existingFeedback = JSON.parse(localStorage.getItem('trackmyexp_user_feedback') || '[]');
    const newEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      category: feedbackCategory,
      rating,
      comment: feedbackText.trim()
    };
    localStorage.setItem('trackmyexp_user_feedback', JSON.stringify([newEntry, ...existingFeedback]));

    setSubmitted(true);
    showToast('Thank you! Your feedback has been recorded.');

    // Reset after 4 seconds
    setTimeout(() => {
      setFeedbackText('');
      setSubmitted(false);
    }, 4000);
  };

  return (
    <footer className="mt-16 bg-slate-900 border-t border-slate-800 text-slate-300 rounded-t-3xl overflow-hidden shadow-2xl relative" id="app-footer">
      {/* Decorative gradient line at top */}
      <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          
          {/* Column 1: Brand & Operational Status (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div>
              <h2 className="font-display font-bold text-2xl tracking-tight flex items-center">
                <span className="text-blue-500">Track</span>
                <span className="text-purple-400">MyExp</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Smart financial tracking platform with receipt OCR scanning, voice expense entry, multi-currency conversion, and automated liquidity insights.
              </p>
            </div>

            {/* Live Operational Status */}
            <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  System Status
                </span>
                <span className="text-emerald-400 font-semibold text-xxs bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  All Systems Operational
                </span>
              </div>

              <div className="flex items-center justify-between text-xxs text-slate-400 pt-1 border-t border-slate-700/50">
                <span className="flex items-center gap-1">
                  <Database className="h-3 w-3 text-indigo-400" />
                  Local Cache: <strong className="text-slate-200">{expensesCount} txns</strong>
                </span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  256-Bit Encrypted
                </span>
              </div>
            </div>

            {/* Currency & Language info */}
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <div className="flex items-center gap-1 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                <Globe className="h-3.5 w-3.5 text-indigo-400" />
                <span className="text-slate-200 font-medium">{selectedLanguage?.flag || '🌐'} {selectedLanguage?.name || 'English'}</span>
              </div>
              <div className="flex items-center gap-1 bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                <Coins className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-slate-200 font-medium">{selectedCurrency?.code || 'USD'} ({selectedCurrency?.symbol || '$'})</span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links & Feature Navigation (4 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-semibold text-white text-xs uppercase tracking-wider text-slate-300">
              Navigation & Features
            </h3>
            <ul className="grid grid-cols-2 gap-2 text-xs">
              <li>
                <button 
                  onClick={() => onNavigateTab('dashboard')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  Dashboard
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('add')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                  Quick Entry
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('list')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  All Expenses
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('budgets')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Budgets
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('recurring')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500" />
                  Recurring Bills
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('savings')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  Savings Goals
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('insights')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                  AI Insights
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('settings')} 
                  className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                  Settings
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigateTab('admin')} 
                  className="text-amber-400 hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer py-1 font-semibold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Admin Hub
                </button>
              </li>
            </ul>

            <div className="pt-2">
              <button
                onClick={onOpenExportModal}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer w-full justify-center"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                <span>Export & Preview Data</span>
              </button>
            </div>
          </div>

          {/* Column 3: Interactive Feedback Box (5 cols) */}
          <div className="lg:col-span-5 bg-slate-850 border border-slate-800 rounded-2xl p-4 shadow-inner space-y-3 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-semibold text-xs">
                <MessageSquare className="h-4 w-4 text-blue-400" />
                <span>User Feedback & Ideas</span>
              </div>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                Help Us Improve
              </span>
            </div>

            {submitted ? (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 text-center space-y-2 animate-fade-in">
                <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
                <h4 className="text-white font-bold text-xs">Feedback Received!</h4>
                <p className="text-xxs text-slate-300">
                  Thank you for helping make TrackMyExp better. Your comments are stored securely.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                {/* Rating & Category Selection */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Category Pills */}
                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xxs">
                    <button
                      type="button"
                      onClick={() => setFeedbackCategory('general')}
                      className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                        feedbackCategory === 'general' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      General
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedbackCategory('feature')}
                      className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                        feedbackCategory === 'feature' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Feature Idea
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeedbackCategory('bug')}
                      className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
                        feedbackCategory === 'bug' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Bug Report
                    </button>
                  </div>

                  {/* Star Rating */}
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-0.5 cursor-pointer text-amber-400 hover:scale-110 transition-transform"
                      >
                        <Star 
                          className={`h-3.5 w-3.5 ${
                            star <= (hoverRating ?? rating) 
                              ? 'fill-amber-400 text-amber-400' 
                              : 'text-slate-600'
                          }`} 
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Area */}
                <div className="relative">
                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Tell us what you love or how we can improve TrackMyExp..."
                    rows={2}
                    className="w-full bg-slate-900 border border-slate-750 text-slate-100 placeholder-slate-500 rounded-xl p-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-blue-500 resize-none"
                    required
                  />
                </div>

                {/* Submit button */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">
                    Your feedback is anonymous & stored locally.
                  </span>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl font-semibold text-xs transition-all cursor-pointer shadow-xs"
                  >
                    <Send className="h-3 w-3" />
                    <span>Submit</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Bottom copyright & disclosures bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xxs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-slate-400">TrackMyExp</span>
            <span>&copy; {new Date().getFullYear()} All rights reserved.</span>
            <span className="hidden sm:inline">&bull;</span>
            <span className="hidden sm:inline">Privacy First Local Storage</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <button 
              onClick={() => onNavigateTab('settings')} 
              className="hover:underline cursor-pointer"
            >
              Data Protection & Privacy
            </button>
            <span>&bull;</span>
            <button 
              onClick={onOpenExportModal} 
              className="hover:underline cursor-pointer"
            >
              Backup & Export
            </button>
            <span>&bull;</span>
            <span className="flex items-center gap-1 text-slate-500">
              Made with <Heart className="h-3 w-3 text-rose-500 fill-rose-500" /> for Smart Finance
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
