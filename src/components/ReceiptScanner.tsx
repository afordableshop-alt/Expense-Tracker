import React, { useState, useRef } from 'react';
import { Upload, FileText, Camera, Loader2, Sparkles, AlertCircle, Check, X } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface ReceiptScannerProps {
  onExpenseAdded: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

export default function ReceiptScanner({ onExpenseAdded }: ReceiptScannerProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Extracted preview expense state
  const [extractedExpense, setExtractedExpense] = useState<Omit<Expense, 'id' | 'createdAt'> | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Trigger file selection
  const handleZoneClick = () => {
    fileInputRef.current?.click();
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        processFile(file);
      } else {
        setScanError('Please upload an image file (PNG, JPG, or WEBP).');
      }
    }
  };

  // Handle manual file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Setup file and generate preview URL
  const processFile = (file: File) => {
    setSelectedFile(file);
    setScanError(null);
    setExtractedExpense(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Submit to Express OCR Backend
  const triggerScan = async () => {
    if (!selectedFile) return;

    setIsScanning(true);
    setScanError(null);
    setExtractedExpense(null);

    try {
      const formData = new FormData();
      formData.append('receipt', selectedFile);

      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to analyze receipt/bill image.');
      }

      const data = await response.json();
      if (data.success && data.expense) {
        setExtractedExpense({
          ...data.expense,
          receiptImage: data.thumbnail || previewUrl // Save image to display later
        });
      } else {
        throw new Error('Receipt scanning succeeded but returned invalid output.');
      }
    } catch (err: any) {
      console.error(err);
      setScanError(err.message || 'Error occurred while scanning document.');
    } finally {
      setIsScanning(false);
    }
  };

  // Discard everything
  const handleClear = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setExtractedExpense(null);
    setScanError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Confirm extracted details and register expense
  const handleConfirmScan = () => {
    if (extractedExpense) {
      onExpenseAdded(extractedExpense);
      handleClear();
    }
  };

  // Change extracted values inline
  const handleExtractedFieldChange = (field: string, val: any) => {
    if (extractedExpense) {
      setExtractedExpense({
        ...extractedExpense,
        [field]: val
      });
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-xs h-full flex flex-col transition-colors duration-300" id="receipt-scanner-module">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="font-display text-lg font-semibold text-slate-800 dark:text-white">Scan Receipts & Bills</h2>
      </div>

      <p className="text-xs text-slate-400 dark:text-slate-500 mb-6">
        Upload or snap a photo of any receipt or recurring bill. Gemini AI will read it instantly to register the amount, category, date, and line items.
      </p>

      {/* Main Drag-Drop Zone or Camera Preview */}
      {!previewUrl ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={handleZoneClick}
          className={`flex-1 min-h-[220px] border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all ${
            dragActive 
              ? 'border-indigo-500 bg-indigo-50/50 scale-98 dark:bg-indigo-950/20' 
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:bg-slate-50 dark:hover:bg-slate-950 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
          id="dropzone"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            capture="environment" // Triggers native back-facing camera on mobile
            className="hidden"
            id="file-input-receipt"
          />
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
            <Upload className="h-6 w-6" />
          </div>
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 block mb-1">
            Drag & drop receipt/bill image
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500 block mb-4">
            or click to browse your files
          </span>
          <div className="flex gap-2 items-center justify-center bg-white dark:bg-slate-900 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 shadow-xxs">
            <Camera className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            Supports mobile cameras
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-4">
          {/* Active Image Preview with scanning line animation */}
          <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center max-h-[300px]">
            <img 
              src={previewUrl} 
              alt="Receipt Preview" 
              className="object-contain max-h-[300px] w-full"
            />
            
            {/* Green laser scanning bar animation */}
            {isScanning && (
              <div className="absolute left-0 right-0 h-1 bg-emerald-400/80 shadow-[0_0_8px_#34d399] scanning-bar"></div>
            )}

            {isScanning && (
              <div className="absolute inset-0 bg-emerald-950/10 backdrop-blur-[1px] flex items-center justify-center">
                <div className="bg-slate-900/95 border border-emerald-500/20 rounded-full px-4 py-2 flex items-center gap-2 text-emerald-400 font-semibold text-xs shadow-lg">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini scanning document...
                </div>
              </div>
            )}

            {/* Quick discard button */}
            {!isScanning && (
              <button
                onClick={handleClear}
                className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-900 text-white rounded-full p-2 transition-all border border-slate-800 cursor-pointer"
                id="btn-discard-uploaded-image"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!isScanning && !extractedExpense && (
            <button
              onClick={triggerScan}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              id="btn-trigger-scan"
            >
              <Sparkles className="h-4 w-4" />
              Process & Auto-Extract
            </button>
          )}
        </div>
      )}

      {scanError && (
        <div className="mt-4 flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 p-3 rounded-xl">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{scanError}</span>
        </div>
      )}

      {/* Extracted Bill / Receipt Preview Card */}
      {extractedExpense && (
        <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-5 animate-in fade-in duration-200" id="receipt-extraction-preview">
          <div className="bg-emerald-50/50 dark:bg-emerald-950/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/30 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                  Extracted {extractedExpense.type} Data
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleClear}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                  title="Cancel"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  onClick={handleConfirmScan}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 dark:bg-emerald-750 text-white font-medium text-xs hover:bg-emerald-700 dark:hover:bg-emerald-700 transition-all shadow-xs cursor-pointer"
                  id="btn-confirm-scan"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm & Save
                </button>
              </div>
            </div>

            {/* Quick Edit Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Merchant / Vendor</label>
                <input
                  type="text"
                  value={extractedExpense.title}
                  onChange={(e) => handleExtractedFieldChange('title', e.target.value)}
                  className="w-full text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Amount ({selectedCurrency.symbol})</label>
                <input
                  type="number"
                  step="0.01"
                  value={extractedExpense.amount}
                  onChange={(e) => handleExtractedFieldChange('amount', parseFloat(e.target.value) || 0)}
                  className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Date</label>
                <input
                  type="date"
                  value={extractedExpense.date}
                  onChange={(e) => handleExtractedFieldChange('date', e.target.value)}
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Category</label>
                <select
                  value={extractedExpense.category}
                  onChange={(e) => handleExtractedFieldChange('category', e.target.value as ExpenseCategory)}
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:outline-hidden"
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

              <div className="sm:col-span-2">
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Notes / Itemization Summary</label>
                <input
                  type="text"
                  value={extractedExpense.notes || ''}
                  onChange={(e) => handleExtractedFieldChange('notes', e.target.value)}
                  placeholder="Notes about the scanned purchase"
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={extractedExpense.tags ? extractedExpense.tags.join(', ') : ''}
                  onChange={(e) => {
                    const parsed = e.target.value
                      .split(',')
                      .map(t => t.trim())
                      .filter(Boolean)
                      .map(t => t.startsWith('#') ? t : `#${t}`);
                    handleExtractedFieldChange('tags', parsed.length > 0 ? parsed : undefined);
                  }}
                  placeholder="e.g. #business, #personal"
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Extracted Line Items list */}
            {extractedExpense.lineItems && extractedExpense.lineItems.length > 0 && (
              <div className="mt-4 bg-white/60 dark:bg-slate-900/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                <span className="text-xxs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">Line Items Found ({extractedExpense.lineItems.length})</span>
                <div className="space-y-1.5">
                  {extractedExpense.lineItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs border-b border-slate-100/50 dark:border-slate-800/50 pb-1 last:border-b-0 last:pb-0">
                      <span className="text-slate-600 dark:text-slate-400 font-medium">{item.name} {item.quantity ? `x${item.quantity}` : ''}</span>
                      <span className="text-slate-800 dark:text-slate-100 font-semibold">{formatAmount(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
