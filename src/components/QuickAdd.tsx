import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Sparkles, Send, Loader2, AlertCircle, Check, X, RefreshCw } from 'lucide-react';
import { Expense, ExpenseCategory } from '../types';
import { useCurrency } from '../context/CurrencyContext';

interface QuickAddProps {
  onExpenseAdded: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

export default function QuickAdd({ onExpenseAdded }: QuickAddProps) {
  const { selectedCurrency, formatAmount } = useCurrency();
  // Text input state
  const [command, setCommand] = useState('');
  const [isParsingText, setIsParsingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Extracted expense preview (for user confirmation before saving)
  const [previewExpense, setPreviewExpense] = useState<Omit<Expense, 'id' | 'createdAt'> | null>(null);
  const [previewType, setPreviewType] = useState<'text' | 'voice' | null>(null);

  // Refs for recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Timer for voice recording
  useEffect(() => {
    if (isRecording) {
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Clean up recording stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Format recording duration
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Start browser voice recording
  const startRecording = async () => {
    setAudioError(null);
    setPreviewExpense(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      // Determine best supported mime type for audio
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm')) {
        mimeType = 'audio/webm';
      } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
        mimeType = 'audio/ogg';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setIsProcessingAudio(true);
        try {
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
          
          if (audioBlob.size < 500) {
            throw new Error("Recording was too short or silent. Please try again.");
          }

          const formData = new FormData();
          // We pass an extension corresponding to the mime type
          const extension = mimeType.split('/')[1] || 'webm';
          formData.append('audio', audioBlob, `voice_note.${extension}`);

          const response = await fetch('/api/voice-expense', {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Server error while transcribing your voice.');
          }

          const data = await response.json();
          if (data.success && data.expense) {
            setPreviewExpense({
              ...data.expense,
              type: 'voice',
            });
            setPreviewType('voice');
          } else {
            throw new Error('Could not identify expense details from the voice clip.');
          }
        } catch (err: any) {
          setAudioError(err.message || 'Failed to process voice expense.');
        } finally {
          setIsProcessingAudio(false);
          // Stop stream tracks
          if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
          }
        }
      };

      recorder.start();
      setIsRecording(true);
    } catch (err: any) {
      console.error('Audio recording access error:', err);
      setAudioError(
        err.name === 'NotAllowedError' 
          ? 'Microphone permission denied. Please allow access in browser.' 
          : 'Could not access microphone.'
      );
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Parse natural language command
  const parseTextCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;

    setIsParsingText(true);
    setTextError(null);
    setPreviewExpense(null);

    try {
      const response = await fetch('/api/parse-text-command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ command }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to parse expense command.');
      }

      const data = await response.json();
      if (data.success && data.expense) {
        setPreviewExpense({
          ...data.expense,
          type: 'text-command',
        });
        setPreviewType('text');
      } else {
        throw new Error('Could not extract any expense data from the sentence.');
      }
    } catch (err: any) {
      setTextError(err.message || 'Error processing natural language input.');
    } finally {
      setIsParsingText(false);
    }
  };

  // Confirm and save expense
  const handleConfirmPreview = () => {
    if (previewExpense) {
      onExpenseAdded(previewExpense);
      setPreviewExpense(null);
      setPreviewType(null);
      setCommand('');
    }
  };

  // Reject and clear preview
  const handleCancelPreview = () => {
    setPreviewExpense(null);
    setPreviewType(null);
  };

  // Manual input field adjustment in preview
  const handlePreviewFieldChange = (field: string, val: any) => {
    if (previewExpense) {
      setPreviewExpense({
        ...previewExpense,
        [field]: val
      });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-xs" id="quick-add-module">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-5 w-5 text-indigo-600" />
        <h2 className="font-display text-lg font-semibold text-slate-800">Smart AI Multi-Register</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Voice Register */}
        <div className="flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-100 pb-6 md:pb-0 md:pr-8">
          <div className="text-center mb-4">
            <h3 className="font-medium text-slate-700 text-sm mb-1">Hands-Free Voice Register</h3>
            <p className="text-xs text-slate-400 max-w-xs">
              Click & say details, e.g., <span className="italic">"Bought lunch for $15 at Chipotle today"</span>
            </p>
          </div>

          <div className="relative flex flex-col items-center">
            {isRecording && (
              <div className="flex items-center gap-1.5 absolute -top-8 bg-rose-50 text-rose-600 text-xs px-2.5 py-1 rounded-full font-medium animate-pulse border border-rose-100">
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
                Recording {formatTime(recordingTime)}
              </div>
            )}

            {isRecording ? (
              <button
                type="button"
                id="btn-stop-recording"
                onClick={stopRecording}
                className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg hover:shadow-rose-100 transition-all focus:outline-hidden"
              >
                <Square className="h-6 w-6 fill-white" />
              </button>
            ) : (
              <button
                type="button"
                id="btn-start-recording"
                disabled={isProcessingAudio}
                onClick={startRecording}
                className="w-16 h-16 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white flex items-center justify-center shadow-lg hover:shadow-indigo-100 transition-all focus:outline-hidden"
              >
                {isProcessingAudio ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <Mic className="h-6 w-6" />
                )}
              </button>
            )}

            {/* Simulated audio waveform visualizer when recording */}
            {isRecording && (
              <div className="flex items-end justify-center gap-1 h-6 mt-4 w-32">
                {[...Array(8)].map((_, i) => (
                  <span
                    key={i}
                    className="w-1 bg-indigo-500 rounded-full voice-wave"
                    style={{
                      height: '100%',
                      animationDelay: `${i * 0.15}s`,
                    }}
                  ></span>
                ))}
              </div>
            )}

            {isProcessingAudio && (
              <div className="text-xs text-indigo-600 font-medium mt-4 flex items-center gap-2 animate-pulse">
                <Sparkles className="h-3 w-3" />
                Gemini parsing voice memo...
              </div>
            )}

            {audioError && (
              <div className="mt-4 flex items-center gap-1.5 text-xs text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2 rounded-lg max-w-xs text-center">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{audioError}</span>
              </div>
            )}
          </div>
        </div>

        {/* Text Command Input */}
        <div className="flex flex-col justify-center">
          <div className="mb-4">
            <h3 className="font-medium text-slate-800 dark:text-slate-100 text-sm mb-1 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Natural Language Command Parser
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Enter any natural sentence with amounts, merchant names, relative dates, categories, or hashtags.
            </p>
          </div>

          <form onSubmit={parseTextCommand} className="space-y-3" id="form-natural-language">
            <div className="relative">
              <textarea
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder='e.g., Add a $50 coffee expense for yesterday under Food category'
                className="w-full h-24 p-3 pr-10 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-none text-slate-800 dark:text-slate-100"
                id="input-text-command"
              />
              <button
                type="submit"
                id="btn-submit-command"
                disabled={isParsingText || !command.trim()}
                className="absolute right-3 bottom-3 p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white transition-all shadow-xs cursor-pointer"
                title="Parse with Gemini AI"
              >
                {isParsingText ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            {isParsingText && (
              <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium flex items-center gap-2 animate-pulse bg-indigo-50 dark:bg-indigo-950/40 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-900/50">
                <Sparkles className="h-3.5 w-3.5" />
                Gemini AI processing natural language command...
              </div>
            )}

            {textError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 px-3 py-2 rounded-lg">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{textError}</span>
              </div>
            )}

            <div>
              <span className="text-xxs font-semibold text-slate-400 dark:text-slate-500 block mb-1.5 uppercase tracking-wider">Try quick command presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Add a $50 coffee expense for yesterday under Food category',
                  'Paid $120 electric bill on Monday #home',
                  'Spent $35 on gas yesterday #business',
                  'Uber ride to office $24.50 today under Transportation'
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCommand(preset);
                    }}
                    className="text-xxs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200/60 dark:border-slate-700/60 transition-all cursor-pointer text-left"
                  >
                    "{preset}"
                  </button>
                ))}
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Extracted Expense Preview / Confirmation Panel */}
      {previewExpense && (
        <div className="mt-8 border-t border-slate-100 dark:border-slate-800 pt-6 animate-in fade-in zoom-in-95 duration-200" id="preview-confirmation-panel">
          <div className="bg-indigo-50/50 dark:bg-slate-900/50 rounded-2xl border border-indigo-100 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">
                  Extracted from {previewType === 'voice' ? 'Voice Memo' : 'Sentence'}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  id="btn-cancel-preview"
                  onClick={handleCancelPreview}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer"
                  title="Discard"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  id="btn-confirm-preview"
                  onClick={handleConfirmPreview}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition-all shadow-xs cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm & Register
                </button>
              </div>
            </div>

            {/* Quick Edit Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Merchant / Vendor</label>
                <input
                  type="text"
                  value={previewExpense.title}
                  onChange={(e) => handlePreviewFieldChange('title', e.target.value)}
                  className="w-full text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Amount ({selectedCurrency.symbol})</label>
                <input
                  type="number"
                  step="0.01"
                  value={previewExpense.amount}
                  onChange={(e) => handlePreviewFieldChange('amount', parseFloat(e.target.value) || 0)}
                  className="w-full text-sm font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Date</label>
                <input
                  type="date"
                  value={previewExpense.date}
                  onChange={(e) => handlePreviewFieldChange('date', e.target.value)}
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Category</label>
                <select
                  value={previewExpense.category}
                  onChange={(e) => handlePreviewFieldChange('category', e.target.value as ExpenseCategory)}
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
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
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Type</label>
                <select
                  value={previewExpense.type}
                  onChange={(e) => handlePreviewFieldChange('type', e.target.value)}
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                >
                  <option value="receipt">Receipt</option>
                  <option value="bill">Bill</option>
                </select>
              </div>

              <div>
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Notes</label>
                <input
                  type="text"
                  value={previewExpense.notes || ''}
                  onChange={(e) => handlePreviewFieldChange('notes', e.target.value)}
                  placeholder="e.g. business lunch"
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xxs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={(previewExpense.tags || []).join(', ')}
                  onChange={(e) => {
                    const val = e.target.value;
                    const parsed = val.split(',').map(t => t.trim()).filter(Boolean).map(t => t.startsWith('#') ? t : `#${t}`);
                    handlePreviewFieldChange('tags', parsed.length > 0 ? parsed : undefined);
                  }}
                  placeholder="e.g., #business, #personal"
                  className="w-full text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Line Items Extracted Preview */}
            {previewExpense.lineItems && previewExpense.lineItems.length > 0 && (
              <div className="mt-4 bg-white/60 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
                <span className="text-xxs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">Itemized List</span>
                <div className="space-y-1.5">
                  {previewExpense.lineItems.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs border-b border-slate-100/50 dark:border-slate-700/50 pb-1 last:border-b-0 last:pb-0">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">{item.name} {item.quantity ? `x${item.quantity}` : ''}</span>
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
