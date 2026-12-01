import React, { useEffect, useState } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import {
  FLAG_CATEGORIES,
  type FlagCategory,
  type Worksheet,
} from '../types/worksheet';

interface FlagSheetModalProps {
  sheet: Worksheet | null;
  onClose: () => void;
  onSubmit: (sheetId: string, reason: string, category: FlagCategory) => Promise<void>;
}

export const FlagSheetModal: React.FC<FlagSheetModalProps> = ({
  sheet,
  onClose,
  onSubmit,
}) => {
  const [category, setCategory] = useState<FlagCategory>('inaccurate');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sheet) return;
    setCategory('inaccurate');
    setReason('');
    setError(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sheet, onClose]);

  if (!sheet || !sheet.pbId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError('Please provide at least 5 characters explaining why this sheet should be removed.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(sheet.pbId!, trimmed, category);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit flag.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="flag-modal-title"
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl p-6 relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close flag dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-rose-700">
          <Flag className="w-4 h-4" aria-hidden="true" />
          <h2 id="flag-modal-title" className="font-display text-xl font-semibold text-slate-900">
            Flag Story Sheet for Deletion
          </h2>
        </div>

        <p className="mt-1.5 text-xs text-slate-600">
          Reporting: <strong className="text-slate-900">{sheet.title}</strong>
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="flag-category"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Reason Category
            </label>
            <select
              id="flag-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as FlagCategory)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-teal-700 focus:outline-none"
            >
              {FLAG_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <label
                htmlFor="flag-reason"
                className="block text-xs font-semibold text-slate-700"
              >
                Why should an admin remove this sheet?
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {reason.length}/500
              </span>
            </div>
            <textarea
              id="flag-reason"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the issue (e.g., inappropriate wording, broken translation, duplicate)..."
              className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-teal-700 focus:outline-none resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Submit Flag</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
