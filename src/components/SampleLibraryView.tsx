import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Flag, Loader2, Search, Trash2 } from 'lucide-react';
import { SAMPLE_WORKSHEETS } from '../data/sampleWorksheets';
import { ILLUSTRATION_ASSETS } from '../data/illustrations';
import { fetchPublicStorySheets } from '../services/pocketbase';
import {
  LANGUAGES,
  getDifficultyConfig,
  getLanguageOption,
  type AuthUser,
  type DifficultyLevel,
  type LanguageCode,
  type Worksheet,
} from '../types/worksheet';

interface SampleLibraryViewProps {
  onSelectWorksheet: (worksheet: Worksheet) => void;
  currentUser: AuthUser | null;
  myFlaggedIds: Set<string>;
  onFlagSheet: (sheet: Worksheet) => void;
  onDeleteSheet: (sheet: Worksheet) => void;
  refreshKey: number;
}

export const SampleLibraryView: React.FC<SampleLibraryViewProps> = ({
  onSelectWorksheet,
  currentUser,
  myFlaggedIds,
  onFlagSheet,
  onDeleteSheet,
  refreshKey,
}) => {
  const [tab, setTab] = useState<'community' | 'samples'>('community');

  // Community library state
  const [langFilter, setLangFilter] = useState<'all' | LanguageCode>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | DifficultyLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [onlyMine, setOnlyMine] = useState(false);
  const [page, setPage] = useState(1);
  const [communityItems, setCommunityItems] = useState<Worksheet[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!currentUser && onlyMine) {
      setOnlyMine(false);
    }
  }, [currentUser, onlyMine]);

  const loadCommunitySheets = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetchPublicStorySheets({
        page,
        perPage: 12,
        language: langFilter,
        difficulty: levelFilter,
        search: debouncedSearch,
        ownerId: onlyMine && currentUser ? currentUser.id : undefined,
      });
      setCommunityItems(res.items);
      setTotalPages(Math.max(1, res.totalPages));
      setTotalItems(res.totalItems);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load community story sheets.',
      );
      setCommunityItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, langFilter, levelFilter, debouncedSearch, onlyMine, currentUser, refreshKey]);

  useEffect(() => {
    if (tab === 'community') {
      void loadCommunitySheets();
    }
  }, [tab, loadCommunitySheets]);

  // Built-in sample library filtering
  const sampleLanguages = useMemo(() => {
    const codes = Array.from(new Set(SAMPLE_WORKSHEETS.map((w) => w.language)));
    return codes.map((c) => getLanguageOption(c));
  }, []);

  const filteredSamples = useMemo(() => {
    return SAMPLE_WORKSHEETS.filter((ws) => {
      if (langFilter !== 'all' && ws.language !== langFilter) return false;
      if (levelFilter !== 'all' && ws.difficulty !== levelFilter) return false;
      return true;
    });
  }, [langFilter, levelFilter]);

  const renderCard = (ws: Worksheet, isCommunity: boolean) => {
    const lang = getLanguageOption(ws.language);
    const diff = getDifficultyConfig(ws.difficulty);
    const asset = ILLUSTRATION_ASSETS[ws.illustrationTheme] ?? ILLUSTRATION_ASSETS.woodland;
    const imgSrc =
      ws.useCustomIllustration !== false && ws.illustrationUrl ? ws.illustrationUrl : asset.src;
    const imgAlt =
      ws.useCustomIllustration !== false && ws.illustrationUrl
        ? ws.illustrationAlt || `Illustration for ${ws.title}`
        : asset.alt;
    const isFlagged = Boolean(ws.pbId && myFlaggedIds.has(ws.pbId));

    return (
      <article
        key={ws.id}
        className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
      >
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-slate-800">{lang.name}</span>
              <span aria-hidden="true">·</span>
              <span>Level {diff.level}</span>
              <span aria-hidden="true">·</span>
              <span>{diff.ageRange}</span>
            </div>

            {isCommunity && ws.pbId && (
              <div className="flex items-center gap-1 shrink-0">
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => onFlagSheet(ws)}
                    disabled={isFlagged}
                    title={isFlagged ? 'Already flagged for review' : 'Flag for deletion'}
                    className={`p-1.5 rounded-md border transition-colors ${
                      isFlagged
                        ? 'bg-amber-50 text-amber-700 border-amber-200 cursor-default'
                        : 'bg-white text-slate-400 border-transparent hover:text-rose-600 hover:bg-rose-50 cursor-pointer'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                {currentUser?.isAdmin && (
                  <button
                    type="button"
                    onClick={() => onDeleteSheet(ws)}
                    title="Delete story sheet (Admin)"
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          <h2 className="mt-2 font-display text-xl font-semibold text-slate-900 leading-snug">
            {ws.title}
          </h2>
          {ws.englishTitle && (
            <p className="mt-0.5 text-xs text-slate-500 italic">{ws.englishTitle}</p>
          )}

          <div className="mt-4 mb-4 bg-white border border-slate-100 rounded-lg p-3 flex items-center justify-center">
            <img
              src={imgSrc}
              alt={imgAlt}
              referrerPolicy="no-referrer"
              className="h-28 w-auto object-contain"
            />
          </div>

          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
            {ws.paragraphs[0]}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500 tabular-nums">
            {ws.questions.length} questions · {ws.wordCount}{' '}
            {ws.language === 'zh' || ws.language === 'ja' ? 'chars' : 'words'}
          </span>
          <button
            type="button"
            onClick={() => onSelectWorksheet(ws)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors cursor-pointer"
          >
            <span>Open &amp; Print</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 flex-1 w-full">
      <div className="flex flex-col gap-6 pb-8 border-b border-slate-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
              Story Sheet Library
            </h1>
            <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
              Browse public one-page reading sheets created by the community or open curated
              examples to print immediately.
            </p>
          </div>

          {/* Community vs Curated Samples Tabs */}
          <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg self-start md:self-auto">
            <button
              type="button"
              onClick={() => setTab('community')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'community'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Community Library{totalItems > 0 ? ` (${totalItems})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setTab('samples')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'samples'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Curated Samples ({SAMPLE_WORKSHEETS.length})
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {tab === 'community' && (
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles or topics…"
                className="w-full h-9 pl-8 pr-3 text-xs text-slate-800 bg-white border border-slate-200 rounded-lg focus:border-teal-700 focus:outline-none"
              />
            </div>
          )}

          <select
            aria-label="Filter by language"
            value={langFilter}
            onChange={(e) => {
              setLangFilter(e.target.value as 'all' | LanguageCode);
              setPage(1);
            }}
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:border-teal-700 focus:outline-none"
          >
            <option value="all">All Languages</option>
            {(tab === 'community' ? LANGUAGES : sampleLanguages).map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by reading level"
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(
                e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel),
              );
              setPage(1);
            }}
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:border-teal-700 focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="1">Level 1 · Emergent</option>
            <option value="2">Level 2 · Early Reader</option>
            <option value="3">Level 3 · Developing</option>
            <option value="4">Level 4 · Confident</option>
            {tab === 'community' && <option value="5">Level 5 · Fluent</option>}
          </select>

          {tab === 'community' && currentUser && (
            <label className="inline-flex items-center gap-2 px-3 h-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyMine}
                onChange={(e) => {
                  setOnlyMine(e.target.checked);
                  setPage(1);
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700"
              />
              <span>My Sheets only</span>
            </label>
          )}
        </div>
      </div>

      {tab === 'community' ? (
        loading ? (
          <div className="mt-12 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading community story sheets…</span>
          </div>
        ) : loadError ? (
          <div className="mt-10 bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-rose-700">{loadError}</p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadCommunitySheets()}
                className="px-4 py-2 text-xs font-semibold text-teal-700 hover:text-teal-800 underline cursor-pointer"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => setTab('samples')}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg cursor-pointer"
              >
                Browse Curated Samples
              </button>
            </div>
          </div>
        ) : communityItems.length === 0 ? (
          <div className="mt-12 text-center py-12 bg-white border border-slate-200 rounded-xl">
            <p className="text-sm text-slate-600">
              No community story sheets match those filters yet.
            </p>
            <div className="mt-3 flex items-center justify-center gap-3">
              {(langFilter !== 'all' || levelFilter !== 'all' || searchQuery || onlyMine) && (
                <button
                  type="button"
                  onClick={() => {
                    setLangFilter('all');
                    setLevelFilter('all');
                    setSearchQuery('');
                    setOnlyMine(false);
                    setPage(1);
                  }}
                  className="px-4 py-2 text-xs font-medium text-teal-700 hover:text-teal-800 underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setTab('samples')}
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg cursor-pointer"
              >
                View Curated Samples
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {communityItems.map((ws) => renderCard(ws, true))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-slate-600 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )
      ) : filteredSamples.length === 0 ? (
        <div className="mt-12 text-center py-12 bg-white border border-slate-200 rounded-xl">
          <p className="text-sm text-slate-600">
            No sample worksheets match that combination yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setLangFilter('all');
              setLevelFilter('all');
            }}
            className="mt-3 px-4 py-2 text-xs font-medium text-teal-700 hover:text-teal-800 underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSamples.map((ws) => renderCard(ws, false))}
        </div>
      )}
    </main>
  );
};
