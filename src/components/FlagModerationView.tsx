import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Flag, Loader2, Trash2 } from 'lucide-react';
import { ILLUSTRATION_ASSETS } from '../data/illustrations';
import {
  deleteStorySheet,
  dismissFlag,
  fetchOpenFlags,
} from '../services/pocketbase';
import {
  FLAG_CATEGORIES,
  getDifficultyConfig,
  getLanguageOption,
  type StorySheetFlag,
  type Worksheet,
} from '../types/worksheet';

interface FlagModerationViewProps {
  onOpenSheet: (sheet: Worksheet) => void;
  onFlagsUpdated: (openCount: number) => void;
  onSheetDeleted: (pbId: string) => void;
}

export const FlagModerationView: React.FC<FlagModerationViewProps> = ({
  onOpenSheet,
  onFlagsUpdated,
  onSheetDeleted,
}) => {
  const [flags, setFlags] = useState<StorySheetFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyFlagId, setBusyFlagId] = useState<string | null>(null);

  const loadFlags = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchOpenFlags();
      setFlags(items);
      onFlagsUpdated(items.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load flagged story sheets.');
    } finally {
      setLoading(false);
    }
  }, [onFlagsUpdated]);

  useEffect(() => {
    void loadFlags();
  }, [loadFlags]);

  const handleDismiss = async (flag: StorySheetFlag) => {
    setBusyFlagId(flag.id);
    setError(null);
    try {
      await dismissFlag(flag.id);
      setFlags((prev) => {
        const next = prev.filter((f) => f.id !== flag.id);
        onFlagsUpdated(next.length);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dismiss flag.');
    } finally {
      setBusyFlagId(null);
    }
  };

  const handleDeleteSheet = async (flag: StorySheetFlag) => {
    const title = flag.storySheet?.title || flag.storySheetId;
    if (!window.confirm(`Permanently delete "${title}"? This will also clear its flags.`)) {
      return;
    }

    setBusyFlagId(flag.id);
    setError(null);
    try {
      await deleteStorySheet(flag.storySheetId);
      setFlags((prev) => {
        const next = prev.filter((f) => f.storySheetId !== flag.storySheetId);
        onFlagsUpdated(next.length);
        return next;
      });
      onSheetDeleted(flag.storySheetId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete story sheet.');
    } finally {
      setBusyFlagId(null);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-6 py-10 flex-1 w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700 mb-1">
            <Flag className="w-3.5 h-3.5" />
            <span>Admin Moderation</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">
            Flagged Story Sheets
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Review user-submitted deletion requests. Deleting a sheet removes it permanently from the public library.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadFlags()}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer self-start sm:self-auto"
        >
          {loading ? 'Refreshing…' : 'Refresh Queue'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading flagged sheets…</span>
        </div>
      ) : flags.length === 0 ? (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center">
          <CheckCircle2 className="w-8 h-8 text-teal-700 mx-auto mb-2" />
          <h2 className="font-semibold text-slate-900">No open flags</h2>
          <p className="mt-1 text-sm text-slate-600">
            All reported story sheets have been reviewed.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {flags.map((flag) => {
            const sheet = flag.storySheet;
            const categoryLabel =
              FLAG_CATEGORIES.find((c) => c.value === flag.category)?.label || flag.category;
            const busy = busyFlagId === flag.id;

            const thumbSrc = sheet
              ? sheet.useCustomIllustration !== false && sheet.illustrationUrl
                ? sheet.illustrationUrl
                : ILLUSTRATION_ASSETS[sheet.illustrationTheme]?.src
              : undefined;

            return (
              <article
                key={flag.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-5 justify-between"
              >
                <div className="flex gap-4 min-w-0">
                  {thumbSrc && (
                    <div className="w-24 h-20 shrink-0 border border-slate-100 rounded-lg p-1.5 bg-white flex items-center justify-center">
                      <img
                        src={thumbSrc}
                        alt={sheet?.title || 'Story sheet illustration'}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 font-medium">
                        {categoryLabel}
                      </span>
                      {sheet && (
                        <span className="text-slate-500">
                          {getLanguageOption(sheet.language).name} · Level{' '}
                          {getDifficultyConfig(sheet.difficulty).level}
                        </span>
                      )}
                      <span className="text-slate-400">
                        {flag.created ? new Date(flag.created).toLocaleDateString() : ''}
                      </span>
                    </div>

                    <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900 truncate">
                      {sheet?.title || `Sheet ${flag.storySheetId}`}
                    </h2>

                    <p className="mt-1.5 text-sm text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
                      “{flag.reason}”
                    </p>

                    <p className="mt-1.5 text-xs text-slate-500">
                      Reported by:{' '}
                      <span className="font-medium text-slate-700">
                        {flag.reporterName || flag.reporterEmail || flag.reportedById}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-stretch sm:items-end justify-end gap-2 shrink-0">
                  {sheet && (
                    <button
                      type="button"
                      onClick={() => onOpenSheet(sheet)}
                      disabled={busy}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Inspect Sheet</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleDismiss(flag)}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-60"
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Dismiss Flag</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDeleteSheet(flag)}
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Sheet</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
};
