import React from 'react';
import { Loader2, Shuffle } from 'lucide-react';
import {
  DIFFICULTY_LEVELS,
  LANGUAGES,
  TOPIC_PRESETS,
  getDifficultyConfig,
  type AuthUser,
  type DifficultyLevel,
  type LanguageCode,
  type QuestionStyle,
  type StorySheetQuota,
} from '../types/worksheet';

interface ControlSidebarProps {
  language: LanguageCode;
  onLanguageChange: (code: LanguageCode) => void;
  difficulty: DifficultyLevel;
  onDifficultyChange: (level: DifficultyLevel) => void;
  topic: string;
  onTopicChange: (value: string) => void;
  questionStyle: QuestionStyle;
  onQuestionStyleChange: (style: QuestionStyle) => void;
  questionsInEnglish: boolean;
  onQuestionsInEnglishChange: (value: boolean) => void;
  includeVocabulary: boolean;
  onIncludeVocabularyChange: (value: boolean) => void;
  includeEnglishHints: boolean;
  onIncludeEnglishHintsChange: (value: boolean) => void;
  primaryLines: boolean;
  onPrimaryLinesChange: (value: boolean) => void;
  extraReadingSpacing: boolean;
  onExtraReadingSpacingChange: (value: boolean) => void;
  isGenerating: boolean;
  errorMessage: string | null;
  onGenerate: () => void;
  onSurpriseGenerate: () => void;
  currentUser: AuthUser | null;
  quota: StorySheetQuota | null;
  onOpenAuth: () => void;
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  language,
  onLanguageChange,
  difficulty,
  onDifficultyChange,
  topic,
  onTopicChange,
  questionStyle,
  onQuestionStyleChange,
  questionsInEnglish,
  onQuestionsInEnglishChange,
  includeVocabulary,
  onIncludeVocabularyChange,
  includeEnglishHints,
  onIncludeEnglishHintsChange,
  primaryLines,
  onPrimaryLinesChange,
  extraReadingSpacing,
  onExtraReadingSpacingChange,
  isGenerating,
  errorMessage,
  onGenerate,
  onSurpriseGenerate,
  currentUser,
  quota,
  onOpenAuth,
}) => {
  const activeDiff = getDifficultyConfig(difficulty);
  const isSecondLanguage = language !== 'en';
  const quickLanguages = LANGUAGES.filter((l) => l.quickPick);
  const quotaExhausted =
    Boolean(currentUser) &&
    quota !== null &&
    !quota.unlimited &&
    quota.remainingToday !== null &&
    quota.remainingToday <= 0;

  return (
    <aside
      aria-label="Worksheet settings"
      className="no-print w-full lg:w-[372px] shrink-0 bg-white border border-slate-200 rounded-xl p-6 self-start"
    >
      <div className="pb-5 border-b border-slate-200">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
          Create a Reading Sheet
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          Choose a language, reading level, and story idea to build a clean one-page printable assignment.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onGenerate();
        }}
        className="mt-5 space-y-6"
      >
        {/* 1. Language */}
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="language-select" className="text-sm font-semibold text-slate-900">
              Reading Language
            </label>
            <span className="text-xs text-slate-500">{LANGUAGES.length} languages</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            {quickLanguages.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onLanguageChange(lang.code)}
                  className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    active
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {lang.code === 'zh' ? 'Chinese' : lang.name}
                </button>
              );
            })}
          </div>

          <select
            id="language-select"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="w-full h-10 px-3 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-teal-700 focus:outline-none transition-colors"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} ({lang.nativeName})
              </option>
            ))}
          </select>

          {isSecondLanguage && (
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">Question Language</span>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onQuestionsInEnglishChange(false)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !questionsInEnglish
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Same as story
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuestionsInEnglishChange(true)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      questionsInEnglish
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    In English
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeEnglishHints}
                  onChange={(e) => onIncludeEnglishHintsChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 accent-teal-700"
                />
                <span>Include English translations in word box</span>
              </label>
            </div>
          )}
        </div>

        {/* 2. Difficulty Level */}
        <div className="pt-5 border-t border-slate-200">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <label htmlFor="difficulty-slider" className="text-sm font-semibold text-slate-900">
              Difficulty Level
            </label>
            <span className="text-xs font-medium text-teal-800 tabular-nums">
              Level {activeDiff.level} · {activeDiff.label}
            </span>
          </div>

          <input
            id="difficulty-slider"
            type="range"
            min={1}
            max={5}
            step={1}
            value={difficulty}
            onChange={(e) => onDifficultyChange(Number(e.target.value) as DifficultyLevel)}
            aria-valuetext={`Level ${activeDiff.level}: ${activeDiff.label}, ${activeDiff.ageRange}`}
            className="level-slider"
          />

          <div className="grid grid-cols-5 gap-1 mt-2">
            {DIFFICULTY_LEVELS.map((item) => {
              const isSelected = item.level === difficulty;
              return (
                <button
                  key={item.level}
                  type="button"
                  onClick={() => onDifficultyChange(item.level)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  L{item.level}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 text-xs text-slate-600 leading-relaxed">
            <div className="flex items-center gap-1.5 font-medium text-slate-800 tabular-nums">
              <span>{activeDiff.ageRange}</span>
              <span aria-hidden="true">·</span>
              <span>{activeDiff.wordCountRange}</span>
              <span aria-hidden="true">·</span>
              <span>{activeDiff.questionCount} questions</span>
            </div>
            <p className="mt-1 text-slate-500">{activeDiff.summary}</p>
          </div>
        </div>

        {/* 3. Story Topic */}
        <div className="pt-5 border-t border-slate-200">
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="topic-input" className="text-sm font-semibold text-slate-900">
              Story Topic
            </label>
            <button
              type="button"
              onClick={onSurpriseGenerate}
              disabled={isGenerating || quotaExhausted}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 disabled:opacity-50 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Surprise topic</span>
            </button>
          </div>

          <input
            id="topic-input"
            type="text"
            value={topic}
            onChange={(e) => onTopicChange(e.target.value)}
            placeholder="e.g., A brave puppy visiting the fire station"
            maxLength={140}
            className="w-full h-10 px-3 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-teal-700 focus:outline-none transition-colors"
          />

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {TOPIC_PRESETS.map((preset) => {
              const selected = topic.trim().toLowerCase() === preset.prompt.toLowerCase();
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onTopicChange(preset.prompt)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-teal-50 text-teal-900 border-teal-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Worksheet Format */}
        <div className="pt-5 border-t border-slate-200 space-y-3.5">
          <div>
            <span className="block text-sm font-semibold text-slate-900 mb-2">Question Style</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'mixed', label: 'Mixed' },
                  { id: 'multiple_choice', label: 'Choices' },
                  { id: 'short_answer', label: 'Written' },
                ] as { id: QuestionStyle; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onQuestionStyleChange(opt.id)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    questionStyle === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={primaryLines}
                onChange={(e) => onPrimaryLinesChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <span>Primary handwriting guidelines (dashed midline)</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeVocabulary}
                onChange={(e) => onIncludeVocabularyChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <span>Include helpful vocabulary box</span>
            </label>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={extraReadingSpacing}
                onChange={(e) => onExtraReadingSpacingChange(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <span>Extra line spacing in reading (for translations)</span>
            </label>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
          >
            <strong className="font-semibold">Unable to generate: </strong>
            {errorMessage}
          </div>
        )}

        {/* Quota / Account Notice */}
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
          {!currentUser ? (
            <div className="flex items-center justify-between gap-2">
              <span>Sign in to generate up to 2 free sheets/day.</span>
              <button
                type="button"
                onClick={onOpenAuth}
                className="font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap cursor-pointer"
              >
                Sign in
              </button>
            </div>
          ) : quota?.unlimited ? (
            <div className="flex items-center justify-between gap-2 text-teal-800 font-medium">
              <span>Admin account</span>
              <span>Unlimited generation</span>
            </div>
          ) : quota ? (
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2 font-medium text-slate-800 tabular-nums">
                <span>Daily free sheets</span>
                <span className={quotaExhausted ? 'text-rose-700' : 'text-teal-700'}>
                  {quota.remainingToday} of {quota.dailyLimit} remaining
                </span>
              </div>
              {quotaExhausted && (
                <p className="text-[11px] text-rose-700">
                  Daily limit reached. Resets at{' '}
                  {new Date(quota.resetAtUtc).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  ({new Date(quota.resetAtUtc).toLocaleDateString()}).
                </p>
              )}
            </div>
          ) : (
            <span>Checking daily quota…</span>
          )}
        </div>

        {/* Primary Action */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={isGenerating || quotaExhausted}
            className="w-full h-11 px-5 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-teal-700/60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Writing Your Worksheet...</span>
              </>
            ) : !currentUser ? (
              <span>Sign In &amp; Generate Worksheet</span>
            ) : quotaExhausted ? (
              <span>Daily Limit Reached (2 / 2)</span>
            ) : (
              <span>Generate New Worksheet</span>
            )}
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Formatted to fit cleanly on one printable page.
          </p>
        </div>
      </form>
    </aside>
  );
};
