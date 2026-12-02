import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  FileDown,
  Flag,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import {
  getDifficultyConfig,
  getLanguageOption,
  type IllustrationTheme,
  type PaperSize,
  type PrintFontSize,
  type Worksheet,
} from '../types/worksheet';
import { ILLUSTRATION_ASSETS, ILLUSTRATION_LIST } from '../data/illustrations';

interface PrintableWorksheetProps {
  worksheet: Worksheet;
  onUpdateWorksheet: (next: Worksheet) => void;
  paperSize: PaperSize;
  onPaperSizeChange: (size: PaperSize) => void;
  fontSize: PrintFontSize;
  onFontSizeChange: (size: PrintFontSize) => void;
  primaryLines: boolean;
  extraReadingSpacing: boolean;
  includeVocabulary: boolean;
  showIllustration: boolean;
  onShowIllustrationChange: (show: boolean) => void;
  showAnswerKey: boolean;
  onShowAnswerKeyChange: (show: boolean) => void;
  printAnswerKey: boolean;
  onPrintAnswerKeyChange: (value: boolean) => void;
  isGenerating: boolean;
  isExportingDocx: boolean;
  onPrint: () => void;
  onDownloadDocx: () => void;
  canEditSaved?: boolean;
  hasUnsavedChanges?: boolean;
  isSavingChanges?: boolean;
  onSaveChanges?: () => void;
  canFlag?: boolean;
  isFlaggedByMe?: boolean;
  onFlagSheet?: () => void;
  canDelete?: boolean;
  onDeleteSheet?: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const PrintableWorksheet: React.FC<PrintableWorksheetProps> = ({
  worksheet,
  onUpdateWorksheet,
  paperSize,
  onPaperSizeChange,
  fontSize,
  onFontSizeChange,
  primaryLines,
  extraReadingSpacing,
  includeVocabulary,
  showIllustration,
  onShowIllustrationChange,
  showAnswerKey,
  onShowAnswerKeyChange,
  printAnswerKey,
  onPrintAnswerKeyChange,
  isGenerating,
  isExportingDocx,
  onPrint,
  onDownloadDocx,
  canEditSaved = false,
  hasUnsavedChanges = false,
  isSavingChanges = false,
  onSaveChanges,
  canFlag = false,
  isFlaggedByMe = false,
  onFlagSheet,
  canDelete = false,
  onDeleteSheet,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const lang = getLanguageOption(worksheet.language);
  const diff = getDifficultyConfig(worksheet.difficulty);
  const illustration = ILLUSTRATION_ASSETS[worksheet.illustrationTheme] ?? ILLUSTRATION_ASSETS.woodland;
  const hasCustomIllustration = Boolean(worksheet.illustrationUrl);
  const isUsingCustomIllustration =
    hasCustomIllustration && worksheet.useCustomIllustration !== false;
  const activeIllustrationSrc = isUsingCustomIllustration
    ? worksheet.illustrationUrl!
    : illustration.src;
  const activeIllustrationAlt = isUsingCustomIllustration
    ? worksheet.illustrationAlt || `Black ink line illustration for ${worksheet.title}`
    : illustration.alt;
  const imageFailed = failedImages[activeIllustrationSrc];

  const passageSizeClass =
    fontSize === 'large'
      ? 'text-[16px]'
      : worksheet.difficulty <= 2
        ? 'text-[15px]'
        : 'text-[13.5px]';

  const passageLeadingClass = extraReadingSpacing
    ? 'leading-[2.75]'
    : fontSize === 'large'
      ? 'leading-[1.72]'
      : worksheet.difficulty <= 2
        ? 'leading-[1.68]'
        : 'leading-[1.62]';

  const handleParagraphChange = (index: number, value: string) => {
    const nextParagraphs = [...worksheet.paragraphs];
    nextParagraphs[index] = value;
    onUpdateWorksheet({ ...worksheet, paragraphs: nextParagraphs });
  };

  const handleQuestionPromptChange = (index: number, value: string) => {
    const nextQuestions = worksheet.questions.map((q, i) =>
      i === index ? { ...q, prompt: value } : q
    );
    onUpdateWorksheet({ ...worksheet, questions: nextQuestions });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, value: string) => {
    const nextQuestions = worksheet.questions.map((q, i) => {
      if (i !== qIndex || !q.options) return q;
      const nextOpts = [...q.options];
      nextOpts[optIndex] = value;
      return { ...q, options: nextOpts };
    });
    onUpdateWorksheet({ ...worksheet, questions: nextQuestions });
  };

  const handleIllustrationChange = (theme: IllustrationTheme) => {
    onUpdateWorksheet({
      ...worksheet,
      illustrationTheme: theme,
      useCustomIllustration: false,
    });
    if (!showIllustration) {
      onShowIllustrationChange(true);
    }
  };

  const handleSelectCustomIllustration = () => {
    if (!worksheet.illustrationUrl) return;
    onUpdateWorksheet({
      ...worksheet,
      useCustomIllustration: true,
    });
    if (!showIllustration) {
      onShowIllustrationChange(true);
    }
  };

  const renderIllustrationCard = (className: string) => (
    <div className={`${className} border border-slate-200 rounded-md p-2 bg-white`}>
      {!imageFailed ? (
        <img
          src={activeIllustrationSrc}
          alt={activeIllustrationAlt}
          referrerPolicy="no-referrer"
          onError={() =>
            setFailedImages((prev) => ({ ...prev, [activeIllustrationSrc]: true }))
          }
          className="w-full aspect-[4/3] object-contain"
        />
      ) : (
        <div className="w-full aspect-[4/3] bg-slate-50 flex flex-col items-center justify-center text-slate-400">
          <BookOpen className="w-6 h-6 mb-1" aria-hidden="true" />
          <span className="text-[11px]">{illustration.label}</span>
        </div>
      )}
    </div>
  );

  return (
    <section aria-label="Printable worksheet preview" className="flex-1 min-w-0">
      {/* Studio Toolbar (hidden in print) */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-900">
            {lang.name}
            {lang.code !== 'en' ? ` (${lang.nativeName})` : ''}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Level {diff.level} ({diff.ageRange})
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {worksheet.wordCount} {worksheet.language === 'zh' || worksheet.language === 'ja' ? 'chars' : 'words'}
          </span>
          <span aria-hidden="true">·</span>
          <span>1 Page</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Paper size segmented control */}
          <div className="inline-flex p-0.5 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => onPaperSizeChange('letter')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                paperSize === 'letter'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              US Letter
            </button>
            <button
              type="button"
              onClick={() => onPaperSizeChange('a4')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                paperSize === 'a4'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              A4
            </button>
          </div>

          {/* Font size segmented control */}
          <div className="inline-flex p-0.5 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => onFontSizeChange('standard')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                fontSize === 'standard'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard Type
            </button>
            <button
              type="button"
              onClick={() => onFontSizeChange('large')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                fontSize === 'large'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Large Print
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsEditing((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              isEditing
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {isEditing ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Done Editing</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit Text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onShowAnswerKeyChange(!showAnswerKey)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              showAnswerKey
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            {showAnswerKey ? (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Answer Key</span>
          </button>

          {worksheet.pbId && canEditSaved && hasUnsavedChanges && onSaveChanges && (
            <button
              type="button"
              onClick={onSaveChanges}
              disabled={isSavingChanges}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 hover:bg-teal-800 text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isSavingChanges ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isSavingChanges ? 'Saving…' : 'Save Changes'}</span>
            </button>
          )}

          {worksheet.pbId && canFlag && onFlagSheet && (
            <button
              type="button"
              onClick={onFlagSheet}
              disabled={isFlaggedByMe}
              title={isFlaggedByMe ? 'You already flagged this sheet' : 'Flag for admin review'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                isFlaggedByMe
                  ? 'bg-amber-50 text-amber-800 border-amber-200 cursor-default'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:text-rose-700 cursor-pointer'
              }`}
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isFlaggedByMe ? 'Flagged' : 'Flag'}</span>
            </button>
          )}

          {worksheet.pbId && canDelete && onDeleteSheet && (
            <button
              type="button"
              onClick={onDeleteSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Illustration picker bar (hidden in print) */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <ImageIcon className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span className="font-medium text-slate-800">Coloring Header:</span>
          <div className="flex flex-wrap items-center gap-1">
            {hasCustomIllustration && (
              <button
                type="button"
                onClick={handleSelectCustomIllustration}
                className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                  showIllustration && isUsingCustomIllustration
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Story Art
              </button>
            )}
            {ILLUSTRATION_LIST.map((item) => {
              const active =
                showIllustration &&
                !isUsingCustomIllustration &&
                worksheet.illustrationTheme === item.theme;
              return (
                <button
                  key={item.theme}
                  type="button"
                  onClick={() => handleIllustrationChange(item.theme)}
                  className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white font-medium'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onShowIllustrationChange(!showIllustration)}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap ${
                !showIllustration
                  ? 'bg-slate-900 text-white font-medium'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              None
            </button>
          </div>
        </div>

        {isEditing && (
          <span className="text-teal-800 font-medium">
            Click any title, paragraph, or question below to edit before printing.
          </span>
        )}
      </div>

      {/* Printable One-Page Worksheet Sheet */}
      <div className="print-only-container relative">
        {isGenerating && (
          <div
            aria-live="polite"
            className="no-print absolute inset-0 z-10 bg-white/80 backdrop-blur-[2px] rounded-xl flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-10 h-10 rounded-full border-2 border-slate-200 border-t-teal-700 animate-spin mb-3" />
            <p className="font-display text-lg font-semibold text-slate-900">
              Crafting your one-page reading sheet &amp; illustration
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Writing the story, comprehension questions, and matching coloring illustration for {diff.ageRange}.
            </p>
          </div>
        )}

        <article
          className={`worksheet-sheet mx-auto bg-white text-slate-950 border border-slate-200 shadow-sm rounded-sm ${
            paperSize === 'a4'
              ? 'max-w-[794px] min-h-[1100px]'
              : 'max-w-[816px] min-h-[1056px]'
          } px-9 py-8 print:px-0 print:py-0 flex flex-col justify-between`}
        >
          <div>
            {/* Top Student Header Line */}
            <header className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b-2 border-slate-900">
              <div className="flex flex-wrap items-end gap-6 text-[13px] font-medium text-slate-800">
                <div className="flex items-end gap-2">
                  <span>{worksheet.labels.name}:</span>
                  <span className="inline-block w-44 border-b border-slate-500" />
                </div>
                <div className="flex items-end gap-2">
                  <span>{worksheet.labels.date}:</span>
                  <span className="inline-block w-28 border-b border-slate-500" />
                </div>
              </div>
              <div className="text-[11px] font-medium text-slate-500 tabular-nums">
                {lang.nativeName} · Level {worksheet.difficulty}
              </div>
            </header>

            {/* Title & Optional Coloring Illustration Row */}
            <div
              className={
                isEditing
                  ? `mt-5 flex ${
                      showIllustration
                        ? 'flex-col sm:flex-row items-start justify-between gap-5'
                        : 'flex-col'
                    }`
                  : 'mt-5 flow-root'
              }
            >
              {!isEditing &&
                showIllustration &&
                renderIllustrationCard(
                  'w-44 sm:w-48 mx-auto mb-4 sm:float-right sm:ml-5 sm:mb-3 sm:mt-0.5 print:float-right print:ml-5 print:mb-3 print:mt-0.5'
                )}

              <div className={isEditing ? 'flex-1 min-w-0' : undefined}>
                {isEditing ? (
                  <input
                    type="text"
                    value={worksheet.title}
                    onChange={(e) => onUpdateWorksheet({ ...worksheet, title: e.target.value })}
                    aria-label="Story title"
                    className="w-full font-display text-[26px] leading-tight font-semibold text-slate-950 bg-teal-50/60 border border-teal-300 rounded px-2 py-1 focus:outline-none"
                  />
                ) : (
                  <h2 className="font-display text-[26px] leading-[1.2] font-semibold tracking-tight text-slate-950 [text-wrap:balance]">
                    {worksheet.title}
                  </h2>
                )}
                {worksheet.englishTitle && worksheet.language !== 'en' && (
                  <p className="mt-1 text-xs text-slate-500 italic">{worksheet.englishTitle}</p>
                )}

                {/* Story Passage */}
                <div
                  className={`mt-3.5 ${
                    extraReadingSpacing ? 'space-y-4' : 'space-y-3'
                  } text-slate-900 ${passageSizeClass} ${passageLeadingClass}`}
                >
                  {worksheet.paragraphs.map((paragraph, index) =>
                    isEditing ? (
                      <textarea
                        key={index}
                        value={paragraph}
                        rows={3}
                        onChange={(e) => handleParagraphChange(index, e.target.value)}
                        aria-label={`Story paragraph ${index + 1}`}
                        className="w-full p-2 text-sm leading-relaxed bg-teal-50/50 border border-teal-300 rounded focus:outline-none resize-y"
                      />
                    ) : (
                      <p key={index}>{paragraph}</p>
                    )
                  )}
                </div>
              </div>

              {isEditing &&
                showIllustration &&
                renderIllustrationCard('w-44 sm:w-48 shrink-0 self-center sm:self-start')}
            </div>

            {/* Vocabulary Helper Strip */}
            {includeVocabulary && worksheet.vocabulary.length > 0 && (
              <div className="mt-4 pt-3 pb-3 px-4 border border-slate-300 rounded-md bg-slate-50/60 print:bg-white">
                <div className="text-[11px] font-semibold tracking-wide text-slate-700 mb-1.5">
                  {worksheet.labels.vocabulary}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-[12.5px] leading-snug text-slate-800">
                  {worksheet.vocabulary.map((item, idx) => (
                    <div key={idx} className="flex items-baseline gap-1.5">
                      <span className="font-semibold text-slate-950 shrink-0">
                        {item.word}
                        {item.pronunciation ? ` (${item.pronunciation})` : ''}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        —
                      </span>
                      <span className="text-slate-700">{item.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comprehension Questions */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-950 pb-1.5 border-b border-slate-300">
                {worksheet.labels.questions}
              </h3>

              <ol className="mt-3.5 space-y-4">
                {worksheet.questions.map((question, qIndex) => (
                  <li key={question.id} className="text-[13.5px] text-slate-900">
                    <div className="flex items-start gap-2 font-medium text-slate-950">
                      <span className="tabular-nums font-bold shrink-0">{qIndex + 1}.</span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={question.prompt}
                          onChange={(e) => handleQuestionPromptChange(qIndex, e.target.value)}
                          aria-label={`Question ${qIndex + 1}`}
                          className="flex-1 text-[13.5px] bg-teal-50/50 border border-teal-300 rounded px-1.5 py-0.5 focus:outline-none"
                        />
                      ) : (
                        <span>{question.prompt}</span>
                      )}
                    </div>

                    {question.type === 'multiple_choice' && question.options ? (
                      <div className="mt-1.5 ml-5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1.5">
                        {question.options.map((option, optIdx) => (
                          <div
                            key={optIdx}
                            className="flex items-start gap-2 text-[13px] text-slate-800"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full border border-slate-700 text-[9px] font-semibold text-slate-700 shrink-0"
                            >
                              {OPTION_LETTERS[optIdx]}
                            </span>
                            {isEditing ? (
                              <input
                                type="text"
                                value={option}
                                onChange={(e) =>
                                  handleOptionChange(qIndex, optIdx, e.target.value)
                                }
                                aria-label={`Question ${qIndex + 1} option ${OPTION_LETTERS[optIdx]}`}
                                className="flex-1 text-[12.5px] bg-teal-50/50 border border-teal-300 rounded px-1 py-0.5 focus:outline-none"
                              />
                            ) : (
                              <span>{option}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-1.5 ml-5">
                        {Array.from({
                          length: question.writingLines ?? 2,
                        }).map((_, lineIdx) => (
                          <div
                            key={lineIdx}
                            className={
                              primaryLines ? 'primary-writing-line' : 'standard-writing-line'
                            }
                          />
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ol>

              <p className="mt-4 text-[11.5px] italic text-slate-600">
                Tip: Finished early? Try drawing a picture of the story or writing your own translation!
              </p>
            </div>
          </div>

          {/* Quiet Completion Footer */}
          <footer className="mt-5 pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3.5 h-3.5 border border-slate-500 rounded-[2px]"
                />
                <span>{worksheet.labels.checkRead}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-3.5 h-3.5 border border-slate-500 rounded-[2px]"
                />
                <span>{worksheet.labels.checkAnswers}</span>
              </span>
            </div>
            <span>
              More worksheets at{' '}
              <a
                href="https://read.teacherjake.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-slate-300 hover:text-slate-800 print:no-underline"
              >
                read.teacherjake.com
              </a>{' '}
              · {diff.label}
            </span>
          </footer>
        </article>

        {/* Parent Answer Key Panel (On screen when toggled; printed as Page 2 only if opted in) */}
        {(showAnswerKey || printAnswerKey) && (
          <section
            aria-label="Parent answer key"
            className={`${
              printAnswerKey ? 'answer-key-print-page' : 'no-print'
            } ${
              !showAnswerKey ? 'hidden print:block' : ''
            } mx-auto mt-6 bg-white border border-slate-200 rounded-xl p-6 ${
              paperSize === 'a4' ? 'max-w-[794px]' : 'max-w-[816px]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  Parent Answer Key &amp; Reading Tip
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {worksheet.title}
                  {worksheet.englishTitle ? ` (${worksheet.englishTitle})` : ''}
                </p>
              </div>

              <label className="no-print flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={printAnswerKey}
                  onChange={(e) => onPrintAnswerKeyChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-teal-700"
                />
                <span>Include answer key as Page 2 (Print &amp; DOCX)</span>
              </label>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-slate-800">
              {worksheet.questions.map((q, idx) => (
                <li key={q.id} className="flex items-start gap-2">
                  <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <div>
                    <span className="text-slate-500">{q.prompt} — </span>
                    <span className="font-medium text-slate-950">{q.answer}</span>
                  </div>
                </li>
              ))}
            </ol>

            {worksheet.parentNote && (
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-800">Reading together tip: </span>
                {worksheet.parentNote}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Bottom Quick Print & Export Bar for Mobile / Convenience */}
      <div className="no-print mt-5 flex justify-end gap-2 lg:hidden">
        <button
          type="button"
          onClick={onDownloadDocx}
          disabled={isExportingDocx || isGenerating}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold transition-colors disabled:opacity-60"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          <span>{isExportingDocx ? 'Exporting…' : 'Download DOCX'}</span>
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Print Worksheet</span>
        </button>
      </div>
    </section>
  );
};
