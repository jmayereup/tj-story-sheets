import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SAMPLE_WORKSHEETS } from '../data/sampleWorksheets';
import { ILLUSTRATION_ASSETS } from '../data/illustrations';
import {
  getDifficultyConfig,
  getLanguageOption,
  type DifficultyLevel,
  type LanguageCode,
  type Worksheet,
} from '../types/worksheet';

interface SampleLibraryViewProps {
  onSelectWorksheet: (worksheet: Worksheet) => void;
}

export const SampleLibraryView: React.FC<SampleLibraryViewProps> = ({ onSelectWorksheet }) => {
  const [langFilter, setLangFilter] = useState<'all' | LanguageCode>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | DifficultyLevel>('all');

  const availableLanguages = useMemo(() => {
    const codes = Array.from(new Set(SAMPLE_WORKSHEETS.map((w) => w.language)));
    return codes.map((c) => getLanguageOption(c));
  }, []);

  const filtered = useMemo(() => {
    return SAMPLE_WORKSHEETS.filter((ws) => {
      if (langFilter !== 'all' && ws.language !== langFilter) return false;
      if (levelFilter !== 'all' && ws.difficulty !== levelFilter) return false;
      return true;
    });
  }, [langFilter, levelFilter]);

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
            Ready-to-Print Sample Worksheets
          </h1>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Browse curated one-page reading sheets across languages and reading levels. Open any
            sample to print immediately or customize its text.
          </p>
        </div>

        {/* Interactive Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setLangFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                langFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Languages
            </button>
            {availableLanguages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLangFilter(lang.code)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  langFilter === lang.code
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang.code === 'zh' ? 'Chinese' : lang.name}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by reading level"
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(
                e.target.value === 'all' ? 'all' : (Number(e.target.value) as DifficultyLevel)
              )
            }
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:border-teal-700 focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="1">Level 1 · Emergent</option>
            <option value="2">Level 2 · Early Reader</option>
            <option value="3">Level 3 · Developing</option>
            <option value="4">Level 4 · Confident</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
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
            className="mt-3 px-4 py-2 text-xs font-medium text-teal-700 hover:text-teal-800 underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ws) => {
            const lang = getLanguageOption(ws.language);
            const diff = getDifficultyConfig(ws.difficulty);
            const asset = ILLUSTRATION_ASSETS[ws.illustrationTheme];

            return (
              <article
                key={ws.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="font-medium text-slate-800">{lang.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>Level {diff.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{diff.ageRange}</span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-semibold text-slate-900 leading-snug">
                    {ws.title}
                  </h2>
                  {ws.englishTitle && (
                    <p className="mt-0.5 text-xs text-slate-500 italic">{ws.englishTitle}</p>
                  )}

                  <div className="mt-4 mb-4 bg-white border border-slate-100 rounded-lg p-3 flex items-center justify-center">
                    <img
                      src={asset.src}
                      alt={asset.alt}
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
                    {ws.language === 'zh' ? 'chars' : 'words'}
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
          })}
        </div>
      )}
    </main>
  );
};
