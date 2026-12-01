import { useEffect, useState } from 'react';
import { FileDown, Printer } from 'lucide-react';
import { ControlSidebar } from './components/ControlSidebar';
import { PrintableWorksheet } from './components/PrintableWorksheet';
import { SampleLibraryView } from './components/SampleLibraryView';
import { ParentGuideView } from './components/ParentGuideView';
import { SAMPLE_WORKSHEETS } from './data/sampleWorksheets';
import {
  TOPIC_PRESETS,
  getDifficultyConfig,
  getLanguageOption,
  type DifficultyLevel,
  type GenerateWorksheetRequest,
  type LanguageCode,
  type PaperSize,
  type PrintFontSize,
  type QuestionStyle,
  type Worksheet,
} from './types/worksheet';

type ActiveView = 'maker' | 'samples' | 'guide';

const SURPRISE_TOPICS = [
  'A little duckling learning to splash in rain puddles with bright yellow boots',
  'Two siblings building a cozy blanket fort during an afternoon thunderstorm',
  'A friendly baker teaching a child how to braid warm pretzel dough',
  'A curious kitten discovering fireflies blinking in the evening backyard',
  'A small paper sailboat floating down a park stream past frogs and lily pads',
  'A young astronomer spotting a shooting star from a hillside picnic blanket',
  'A clever squirrel hiding acorns and forgetting where it buried the biggest one',
  'A cheerful sea otter cracking open a clam shell while floating on its back',
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('maker');

  // Form controls
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(2);
  const [topic, setTopic] = useState<string>(TOPIC_PRESETS[0].prompt);
  const [questionStyle, setQuestionStyle] = useState<QuestionStyle>('mixed');
  const [questionsInEnglish, setQuestionsInEnglish] = useState<boolean>(false);
  const [includeVocabulary, setIncludeVocabulary] = useState<boolean>(true);
  const [includeEnglishHints, setIncludeEnglishHints] = useState<boolean>(true);
  const [primaryLines, setPrimaryLines] = useState<boolean>(true);

  // Sheet presentation controls
  const [paperSize, setPaperSize] = useState<PaperSize>('letter');
  const [fontSize, setFontSize] = useState<PrintFontSize>('standard');
  const [showIllustration, setShowIllustration] = useState<boolean>(true);
  const [showAnswerKey, setShowAnswerKey] = useState<boolean>(false);
  const [printAnswerKey, setPrintAnswerKey] = useState<boolean>(false);

  // Active worksheet & session history
  const [worksheet, setWorksheet] = useState<Worksheet>(SAMPLE_WORKSHEETS[0]);
  const [recentSheets, setRecentSheets] = useState<Worksheet[]>([SAMPLE_WORKSHEETS[0]]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync @page print size dynamically when switching US Letter / A4
  useEffect(() => {
    const styleId = 'storysheet-dynamic-page-size';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@page { size: ${paperSize === 'a4' ? 'A4 portrait' : 'letter portrait'}; margin: 0.4in; }`;
  }, [paperSize]);

  // Keep tab title & Print-to-PDF default filename synced to the active worksheet
  useEffect(() => {
    const languageName = getLanguageOption(worksheet.language).name;
    const baseTitle = `StorySheet - ${languageName} - Level ${worksheet.difficulty} - ${worksheet.title.trim()}`;
    document.title = baseTitle;

    const handleBeforePrint = () => {
      document.title = baseTitle.replace(/[<>:"/\\|?*]+/g, '').replace(/\s+/g, ' ').trim();
    };
    const handleAfterPrint = () => {
      document.title = baseTitle;
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [worksheet.language, worksheet.difficulty, worksheet.title]);

  const handleDifficultyChange = (level: DifficultyLevel) => {
    setDifficulty(level);
    const config = getDifficultyConfig(level);
    setPrimaryLines(config.defaultPrimaryLines);
  };

  const handleLanguageChange = (code: LanguageCode) => {
    setLanguage(code);
    if (code === 'en') {
      setQuestionsInEnglish(false);
    }
  };

  const runGeneration = async (overrideTopic?: string) => {
    setErrorMessage(null);
    setIsGenerating(true);
    setActiveView('maker');

    const payload: GenerateWorksheetRequest = {
      language,
      difficulty,
      topic: (overrideTopic ?? topic).trim() || TOPIC_PRESETS[0].prompt,
      questionStyle,
      questionsInEnglish: language !== 'en' ? questionsInEnglish : false,
      includeVocabulary,
      includeEnglishHints: language !== 'en' ? includeEnglishHints : false,
    };

    try {
      const response = await fetch('/api/generate-worksheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { worksheet?: Worksheet; error?: string };

      if (!response.ok || !data.worksheet) {
        throw new Error(data.error || 'Could not generate worksheet. Please try again.');
      }

      setWorksheet(data.worksheet);
      setRecentSheets((prev) => [data.worksheet!, ...prev.filter((w) => w.id !== data.worksheet!.id)].slice(0, 5));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong while generating the worksheet.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSurpriseGenerate = () => {
    const candidates = SURPRISE_TOPICS.filter((t) => t !== topic);
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? SURPRISE_TOPICS[0];
    setTopic(picked);
    void runGeneration(picked);
  };

  const handleSelectSample = (sample: Worksheet) => {
    setWorksheet(sample);
    setLanguage(sample.language);
    setDifficulty(sample.difficulty);
    setTopic(sample.topic);
    setQuestionsInEnglish(sample.questionsInEnglish);
    setIncludeVocabulary(sample.vocabulary.length > 0);
    setPrimaryLines(getDifficultyConfig(sample.difficulty).defaultPrimaryLines);
    setErrorMessage(null);
    setRecentSheets((prev) => [sample, ...prev.filter((w) => w.id !== sample.id)].slice(0, 5));
    setActiveView('maker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartWithLevel = (level: DifficultyLevel) => {
    handleDifficultyChange(level);
    setActiveView('maker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrint = () => {
    if (activeView !== 'maker') {
      setActiveView('maker');
      setTimeout(() => window.print(), 120);
      return;
    }
    window.print();
  };

  const handleDownloadDocx = async () => {
    if (isExportingDocx) return;
    setIsExportingDocx(true);
    setErrorMessage(null);
    try {
      const { exportWorksheetToDocx } = await import('./utils/exportDocx');
      await exportWorksheetToDocx({
        worksheet,
        paperSize,
        fontSize,
        primaryLines,
        showIllustration,
        includeAnswerKey: printAnswerKey,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not export the worksheet to DOCX.'
      );
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleUpdateWorksheet = (updated: Worksheet) => {
    setWorksheet(updated);
    setRecentSheets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      {/* Strictly 3-zone Top Bar Contract (hidden during printing) */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('maker')}
            className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            StorySheet
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setActiveView('maker')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'maker'
                  ? 'border-teal-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Worksheet Maker
            </button>
            <button
              type="button"
              onClick={() => setActiveView('samples')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'samples'
                  ? 'border-teal-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Sample Library
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'guide'
                  ? 'border-teal-700 text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Parent Guide
            </button>
          </nav>

          {/* Zone 3: Export & Print CTAs */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleDownloadDocx()}
              disabled={isExportingDocx || isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isExportingDocx ? 'Exporting…' : 'Download DOCX'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print Worksheet</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Mobile navigation"
        className="no-print sm:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-around text-xs font-medium text-slate-600"
      >
        <button
          type="button"
          onClick={() => setActiveView('maker')}
          className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'maker' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Worksheet Maker
        </button>
        <button
          type="button"
          onClick={() => setActiveView('samples')}
          className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'samples' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Sample Library
        </button>
        <button
          type="button"
          onClick={() => setActiveView('guide')}
          className={`px-3 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'guide' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Parent Guide
        </button>
      </nav>

      {/* Main Content Area */}
      {activeView === 'maker' && (
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 py-7 print:p-0 print:max-w-none">
          {/* Quick Sample Switcher & Recent Sheets Strip */}
          {recentSheets.length > 1 && (
            <div className="no-print mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-800 mr-1">Recent sheets:</span>
              {recentSheets.map((item) => {
                const active = item.id === worksheet.id;
                const lang = getLanguageOption(item.language);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setWorksheet(item)}
                    className={`px-2.5 py-1 rounded-md border transition-colors max-w-[210px] truncate cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {lang.code.toUpperCase()} L{item.difficulty} · {item.title}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col lg:flex-row items-start gap-8 print:block">
            <ControlSidebar
              language={language}
              onLanguageChange={handleLanguageChange}
              difficulty={difficulty}
              onDifficultyChange={handleDifficultyChange}
              topic={topic}
              onTopicChange={setTopic}
              questionStyle={questionStyle}
              onQuestionStyleChange={setQuestionStyle}
              questionsInEnglish={questionsInEnglish}
              onQuestionsInEnglishChange={setQuestionsInEnglish}
              includeVocabulary={includeVocabulary}
              onIncludeVocabularyChange={setIncludeVocabulary}
              includeEnglishHints={includeEnglishHints}
              onIncludeEnglishHintsChange={setIncludeEnglishHints}
              primaryLines={primaryLines}
              onPrimaryLinesChange={setPrimaryLines}
              isGenerating={isGenerating}
              errorMessage={errorMessage}
              onGenerate={() => void runGeneration()}
              onSurpriseGenerate={handleSurpriseGenerate}
            />

            <PrintableWorksheet
              worksheet={worksheet}
              onUpdateWorksheet={handleUpdateWorksheet}
              paperSize={paperSize}
              onPaperSizeChange={setPaperSize}
              fontSize={fontSize}
              onFontSizeChange={setFontSize}
              primaryLines={primaryLines}
              showIllustration={showIllustration}
              onShowIllustrationChange={setShowIllustration}
              showAnswerKey={showAnswerKey}
              onShowAnswerKeyChange={setShowAnswerKey}
              printAnswerKey={printAnswerKey}
              onPrintAnswerKeyChange={setPrintAnswerKey}
              isGenerating={isGenerating}
              isExportingDocx={isExportingDocx}
              onPrint={handlePrint}
              onDownloadDocx={() => void handleDownloadDocx()}
            />
          </div>
        </main>
      )}

      {activeView === 'samples' && (
        <SampleLibraryView onSelectWorksheet={handleSelectSample} />
      )}

      {activeView === 'guide' && <ParentGuideView onStartWithLevel={handleStartWithLevel} />}

      {/* Quiet Footer (hidden in print) */}
      <footer className="no-print mt-12 border-t border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>StorySheet — One-page printable reading assignments for young readers.</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('samples')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Sample Library
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Reading Level Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
