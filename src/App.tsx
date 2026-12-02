import { useCallback, useEffect, useState } from 'react';
import { FileDown, Flag, LogIn, LogOut, Printer, Shield } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { ControlSidebar } from './components/ControlSidebar';
import { FlagModerationView } from './components/FlagModerationView';
import { FlagSheetModal } from './components/FlagSheetModal';
import { ParentGuideView } from './components/ParentGuideView';
import { PrintableWorksheet } from './components/PrintableWorksheet';
import { SampleLibraryView } from './components/SampleLibraryView';
import { SAMPLE_WORKSHEETS } from './data/sampleWorksheets';
import {
  createStorySheet,
  deleteStorySheet,
  fetchMyFlaggedSheetIds,
  fetchOpenFlags,
  fetchPublicStorySheets,
  flagStorySheet,
  initAuth,
  logout,
  updateStorySheet,
} from './services/pocketbase';
import {
  StorySheetApiError,
  fetchQuota,
  generateStorySheet,
} from './services/storySheetApi';
import {
  TOPIC_PRESETS,
  getDifficultyConfig,
  getLanguageOption,
  type AuthUser,
  type DifficultyLevel,
  type FlagCategory,
  type GenerateWorksheetRequest,
  type LanguageCode,
  type PaperSize,
  type PrintFontSize,
  type QuestionStyle,
  type StorySheetQuota,
  type Worksheet,
} from './types/worksheet';

type ActiveView = 'maker' | 'samples' | 'guide' | 'moderation';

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

  // Auth & Quota state
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [quota, setQuota] = useState<StorySheetQuota | null>(null);

  // Moderation & Flagging state
  const [myFlaggedIds, setMyFlaggedIds] = useState<Set<string>>(new Set());
  const [openFlagsCount, setOpenFlagsCount] = useState<number>(0);
  const [flagTargetSheet, setFlagTargetSheet] = useState<Worksheet | null>(null);
  const [libraryRefreshKey, setLibraryRefreshKey] = useState<number>(0);

  // Form controls
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(2);
  const [topic, setTopic] = useState<string>(TOPIC_PRESETS[0].prompt);
  const [questionStyle, setQuestionStyle] = useState<QuestionStyle>('mixed');
  const [questionsInEnglish, setQuestionsInEnglish] = useState<boolean>(false);
  const [includeVocabulary, setIncludeVocabulary] = useState<boolean>(true);
  const [includeEnglishHints, setIncludeEnglishHints] = useState<boolean>(true);
  const [primaryLines, setPrimaryLines] = useState<boolean>(true);
  const [extraReadingSpacing, setExtraReadingSpacing] = useState<boolean>(false);

  // Sheet presentation controls
  const [paperSize, setPaperSize] = useState<PaperSize>('letter');
  const [fontSize, setFontSize] = useState<PrintFontSize>('standard');
  const [showIllustration, setShowIllustration] = useState<boolean>(true);
  const [showAnswerKey, setShowAnswerKey] = useState<boolean>(false);
  const [printAnswerKey, setPrintAnswerKey] = useState<boolean>(false);

  // Active worksheet & recent sheets
  const [worksheet, setWorksheet] = useState<Worksheet>({
    ...SAMPLE_WORKSHEETS[0],
    isSample: true,
  });
  const [recentSheets, setRecentSheets] = useState<Worksheet[]>([
    { ...SAMPLE_WORKSHEETS[0], isSample: true },
  ]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isSavingChanges, setIsSavingChanges] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize PocketBase auth subscription
  useEffect(() => {
    return initAuth((user) => {
      setCurrentUser(user);
    });
  }, []);

  // Load recent public sheets from PocketBase on startup
  useEffect(() => {
    let active = true;
    fetchPublicStorySheets({ page: 1, perPage: 5 })
      .then((res) => {
        if (!active || res.items.length === 0) return;
        setRecentSheets(res.items);
        setWorksheet((prev) => (prev.isSample ? res.items[0] : prev));
        setHasUnsavedChanges(false);
      })
      .catch(() => {
        // Fallback silently to curated sample if PocketBase collection isn't populated yet
      });
    return () => {
      active = false;
    };
  }, []);

  // Refresh quota, user's flagged IDs, and admin open flag count when user changes
  useEffect(() => {
    if (!currentUser) {
      setQuota(null);
      setMyFlaggedIds(new Set());
      setOpenFlagsCount(0);
      if (activeView === 'moderation') {
        setActiveView('maker');
      }
      return;
    }

    let active = true;
    fetchQuota()
      .then((q) => {
        if (active) setQuota(q);
      })
      .catch((err) => {
        if (err instanceof StorySheetApiError && err.status === 401) {
          logout();
        }
      });

    fetchMyFlaggedSheetIds().then((ids) => {
      if (active) setMyFlaggedIds(ids);
    });

    if (currentUser.isAdmin) {
      fetchOpenFlags()
        .then((flags) => {
          if (active) setOpenFlagsCount(flags.length);
        })
        .catch(() => {});
    } else {
      setOpenFlagsCount(0);
      if (activeView === 'moderation') {
        setActiveView('maker');
      }
    }

    return () => {
      active = false;
    };
  }, [currentUser, activeView]);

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

  const openAuthPrompt = (notice?: string) => {
    setAuthNotice(notice ?? null);
    setAuthModalOpen(true);
  };

  const runGeneration = async (overrideTopic?: string) => {
    if (!currentUser) {
      openAuthPrompt('Sign in to generate up to 2 free story sheets per day.');
      return;
    }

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
      const result = await generateStorySheet(payload);
      setQuota(result.quota);

      let activeSheet: Worksheet = result.worksheet;
      try {
        activeSheet = await createStorySheet(result.worksheet);
        setLibraryRefreshKey((k) => k + 1);
      } catch (saveErr) {
        console.warn('Could not save generated sheet to PocketBase:', saveErr);
        setErrorMessage(
          'Story sheet generated, but could not save to the community library (check PocketBase setup). You can still print or export it now.',
        );
      }

      setWorksheet(activeSheet);
      setHasUnsavedChanges(false);
      setRecentSheets((prev) =>
        [activeSheet, ...prev.filter((w) => w.id !== activeSheet.id)].slice(0, 5),
      );
    } catch (err) {
      if (err instanceof StorySheetApiError) {
        if (err.quota) {
          setQuota(err.quota);
        }
        if (err.status === 401) {
          logout();
          openAuthPrompt('Your session expired. Please sign in again.');
          return;
        }
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong while generating the worksheet.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSurpriseGenerate = () => {
    if (!currentUser) {
      openAuthPrompt('Sign in to generate a surprise story sheet.');
      return;
    }
    const candidates = SURPRISE_TOPICS.filter((t) => t !== topic);
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? SURPRISE_TOPICS[0];
    setTopic(picked);
    void runGeneration(picked);
  };

  const handleSelectWorksheet = (selected: Worksheet) => {
    setWorksheet(selected);
    setHasUnsavedChanges(false);
    setLanguage(selected.language);
    setDifficulty(selected.difficulty);
    setTopic(selected.topic);
    setQuestionsInEnglish(selected.questionsInEnglish);
    setIncludeVocabulary(selected.vocabulary.length > 0);
    setPrimaryLines(getDifficultyConfig(selected.difficulty).defaultPrimaryLines);
    setErrorMessage(null);
    setRecentSheets((prev) =>
      [selected, ...prev.filter((w) => w.id !== selected.id)].slice(0, 5),
    );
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
        extraReadingSpacing,
        includeVocabulary,
        showIllustration,
        includeAnswerKey: printAnswerKey,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not export the worksheet to DOCX.',
      );
    } finally {
      setIsExportingDocx(false);
    }
  };

  const canEditSavedSheet = Boolean(
    currentUser &&
      worksheet.pbId &&
      (currentUser.isAdmin || worksheet.ownerId === currentUser.id),
  );

  const handleUpdateWorksheet = (updated: Worksheet) => {
    setWorksheet(updated);
    setRecentSheets((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    if (updated.pbId && canEditSavedSheet) {
      setHasUnsavedChanges(true);
    }
  };

  const handleSaveChanges = async () => {
    if (!worksheet.pbId || !canEditSavedSheet || isSavingChanges) return;
    setIsSavingChanges(true);
    setErrorMessage(null);
    try {
      const saved = await updateStorySheet(worksheet.pbId, worksheet);
      setWorksheet(saved);
      setRecentSheets((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      setHasUnsavedChanges(false);
      setLibraryRefreshKey((k) => k + 1);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not save changes to PocketBase.',
      );
    } finally {
      setIsSavingChanges(false);
    }
  };

  const removeDeletedSheetFromState = useCallback((pbId: string) => {
    setRecentSheets((prev) => {
      const filtered = prev.filter((item) => item.pbId !== pbId && item.id !== pbId);
      return filtered.length > 0 ? filtered : [{ ...SAMPLE_WORKSHEETS[0], isSample: true }];
    });
    setWorksheet((prev) =>
      prev.pbId === pbId || prev.id === pbId
        ? { ...SAMPLE_WORKSHEETS[0], isSample: true }
        : prev,
    );
    setLibraryRefreshKey((k) => k + 1);
  }, []);

  const handleDeleteSheet = async (target: Worksheet) => {
    if (!currentUser?.isAdmin || !target.pbId) return;
    if (!window.confirm(`Permanently delete "${target.title}"?`)) {
      return;
    }
    try {
      await deleteStorySheet(target.pbId);
      removeDeletedSheetFromState(target.pbId);
      if (currentUser.isAdmin) {
        fetchOpenFlags()
          .then((flags) => setOpenFlagsCount(flags.length))
          .catch(() => {});
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to delete story sheet.',
      );
    }
  };

  const handleSubmitFlag = async (
    storySheetId: string,
    reason: string,
    category: FlagCategory,
  ) => {
    await flagStorySheet(storySheetId, reason, category);
    setMyFlaggedIds((prev) => new Set(prev).add(storySheetId));
    if (currentUser?.isAdmin) {
      fetchOpenFlags()
        .then((flags) => setOpenFlagsCount(flags.length))
        .catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-900">
      {/* Strictly 3-zone Top Bar Contract (hidden during printing) */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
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
              Library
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
            {currentUser?.isAdmin && (
              <button
                type="button"
                onClick={() => setActiveView('moderation')}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  activeView === 'moderation'
                    ? 'border-rose-600 text-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                <Flag className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                <span>Flags</span>
                {openFlagsCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-600 text-white tabular-nums">
                    {openFlagsCount}
                  </span>
                )}
              </button>
            )}
          </nav>

          {/* Zone 3: Account + Export & Print CTAs */}
          <div className="flex items-center gap-2 shrink-0">
            {currentUser ? (
              <div className="hidden md:flex items-center gap-2 mr-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs text-slate-700">
                {currentUser.isAdmin && (
                  <Shield className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                )}
                <span className="max-w-[140px] truncate font-medium">
                  {currentUser.name || currentUser.email}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out"
                  className="text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthPrompt()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadDocx()}
              disabled={isExportingDocx || isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isExportingDocx ? 'Exporting…' : 'Download DOCX'}
              </span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Mobile navigation"
        className="no-print sm:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center justify-around text-xs font-medium text-slate-600"
      >
        <button
          type="button"
          onClick={() => setActiveView('maker')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'maker' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Maker
        </button>
        <button
          type="button"
          onClick={() => setActiveView('samples')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'samples' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Library
        </button>
        <button
          type="button"
          onClick={() => setActiveView('guide')}
          className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
            activeView === 'guide' ? 'bg-slate-900 text-white' : 'text-slate-600'
          }`}
        >
          Guide
        </button>
        {currentUser?.isAdmin && (
          <button
            type="button"
            onClick={() => setActiveView('moderation')}
            className={`px-2.5 py-1.5 rounded-md whitespace-nowrap ${
              activeView === 'moderation' ? 'bg-rose-600 text-white' : 'text-rose-700'
            }`}
          >
            Flags ({openFlagsCount})
          </button>
        )}
      </nav>

      {/* Main Content Area */}
      {activeView === 'maker' && (
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 py-7 print:p-0 print:max-w-none">
          {/* Recent Sheets Strip */}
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
                    onClick={() => {
                      setWorksheet(item);
                      setHasUnsavedChanges(false);
                    }}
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
              extraReadingSpacing={extraReadingSpacing}
              onExtraReadingSpacingChange={setExtraReadingSpacing}
              isGenerating={isGenerating}
              errorMessage={errorMessage}
              onGenerate={() => void runGeneration()}
              onSurpriseGenerate={handleSurpriseGenerate}
              currentUser={currentUser}
              quota={quota}
              onOpenAuth={() => openAuthPrompt()}
            />

            <PrintableWorksheet
              worksheet={worksheet}
              onUpdateWorksheet={handleUpdateWorksheet}
              paperSize={paperSize}
              onPaperSizeChange={setPaperSize}
              fontSize={fontSize}
              onFontSizeChange={setFontSize}
              primaryLines={primaryLines}
              extraReadingSpacing={extraReadingSpacing}
              includeVocabulary={includeVocabulary}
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
              canEditSaved={canEditSavedSheet}
              hasUnsavedChanges={hasUnsavedChanges}
              isSavingChanges={isSavingChanges}
              onSaveChanges={() => void handleSaveChanges()}
              canFlag={Boolean(currentUser && worksheet.pbId)}
              isFlaggedByMe={Boolean(worksheet.pbId && myFlaggedIds.has(worksheet.pbId))}
              onFlagSheet={() => setFlagTargetSheet(worksheet)}
              canDelete={Boolean(currentUser?.isAdmin && worksheet.pbId)}
              onDeleteSheet={() => void handleDeleteSheet(worksheet)}
            />
          </div>
        </main>
      )}

      {activeView === 'samples' && (
        <SampleLibraryView
          onSelectWorksheet={handleSelectWorksheet}
          currentUser={currentUser}
          myFlaggedIds={myFlaggedIds}
          onFlagSheet={(sheet) => setFlagTargetSheet(sheet)}
          onDeleteSheet={(sheet) => void handleDeleteSheet(sheet)}
          refreshKey={libraryRefreshKey}
        />
      )}

      {activeView === 'guide' && <ParentGuideView onStartWithLevel={handleStartWithLevel} />}

      {activeView === 'moderation' && currentUser?.isAdmin && (
        <FlagModerationView
          onOpenSheet={handleSelectWorksheet}
          onFlagsUpdated={setOpenFlagsCount}
          onSheetDeleted={removeDeletedSheetFromState}
        />
      )}

      {/* Quiet Footer (hidden in print) */}
      <footer className="no-print mt-12 border-t border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>StorySheet — One-page printable reading assignments for young readers.</span>
          <div className="flex items-center gap-5">
            {currentUser && (
              <button
                type="button"
                onClick={logout}
                className="hover:text-slate-900 transition-colors cursor-pointer sm:hidden"
              >
                Sign Out ({currentUser.email})
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('samples')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Library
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

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthNotice(null);
        }}
        onSuccess={(user) => {
          setCurrentUser(user);
          setAuthNotice(null);
        }}
        initialNotice={authNotice}
      />

      <FlagSheetModal
        sheet={flagTargetSheet}
        onClose={() => setFlagTargetSheet(null)}
        onSubmit={handleSubmitFlag}
      />
    </div>
  );
}
