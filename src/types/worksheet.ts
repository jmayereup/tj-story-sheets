export type LanguageCode =
  | 'en'
  | 'es'
  | 'fr'
  | 'de'
  | 'it'
  | 'pt'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'th';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type QuestionStyle = 'mixed' | 'multiple_choice' | 'short_answer';

export type IllustrationTheme = 'woodland' | 'space' | 'garden' | 'ocean';

export type PaperSize = 'letter' | 'a4';

export type PrintFontSize = 'standard' | 'large';

export interface LanguageOption {
  code: LanguageCode;
  name: string;
  nativeName: string;
  quickPick?: boolean;
  defaultLabels: {
    name: string;
    date: string;
    vocabulary: string;
    questions: string;
    drawPromptPrefix: string;
    checkRead: string;
    checkAnswers: string;
  };
}

export interface DifficultyConfig {
  level: DifficultyLevel;
  label: string;
  ageRange: string;
  gradeBand: string;
  wordCountRange: string;
  minWords: number;
  maxWords: number;
  questionCount: number;
  summary: string;
  guidanceForModel: string;
  defaultPrimaryLines: boolean;
}

export interface VocabularyItem {
  word: string;
  meaning: string;
  pronunciation?: string;
}

export interface WorksheetQuestion {
  id: string;
  type: 'multiple_choice' | 'short_answer';
  prompt: string;
  options?: string[];
  answer: string;
  writingLines?: number;
}

export interface WorksheetLabels {
  name: string;
  date: string;
  vocabulary: string;
  questions: string;
  checkRead: string;
  checkAnswers: string;
}

export interface Worksheet {
  id: string;
  pbId?: string;
  ownerId?: string;
  created?: string;
  updated?: string;
  isSample?: boolean;
  title: string;
  englishTitle?: string;
  language: LanguageCode;
  difficulty: DifficultyLevel;
  topic: string;
  illustrationTheme: IllustrationTheme;
  illustrationUrl?: string;
  illustrationAlt?: string;
  useCustomIllustration?: boolean;
  paragraphs: string[];
  vocabulary: VocabularyItem[];
  questions: WorksheetQuestion[];
  parentNote: string;
  labels: WorksheetLabels;
  questionsInEnglish: boolean;
  wordCount: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  isAdmin: boolean;
}

export interface StorySheetQuota {
  isAdmin: boolean;
  unlimited: boolean;
  dailyLimit: number | null;
  usedToday: number;
  remainingToday: number | null;
  resetAtUtc: string;
}

export type FlagCategory =
  | 'inappropriate'
  | 'inaccurate'
  | 'formatting'
  | 'duplicate'
  | 'other';

export const FLAG_CATEGORIES: { value: FlagCategory; label: string }[] = [
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'inaccurate', label: 'Language / factual error' },
  { value: 'formatting', label: 'Broken layout or formatting' },
  { value: 'duplicate', label: 'Duplicate story sheet' },
  { value: 'other', label: 'Other issue' },
];

export interface StorySheetFlag {
  id: string;
  storySheetId: string;
  reportedById: string;
  reporterEmail?: string;
  reporterName?: string;
  category: FlagCategory;
  reason: string;
  status: 'open' | 'dismissed' | 'resolved';
  adminNote?: string;
  created: string;
  storySheet?: Worksheet;
}

export interface GenerateWorksheetRequest {
  language: LanguageCode;
  difficulty: DifficultyLevel;
  topic: string;
  questionStyle: QuestionStyle;
  questionsInEnglish: boolean;
  includeVocabulary: boolean;
  includeEnglishHints: boolean;
}

export const LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    quickPick: true,
    defaultLabels: {
      name: 'Name',
      date: 'Date',
      vocabulary: 'Helpful Words',
      questions: 'Reading Questions',
      drawPromptPrefix: 'Draw a picture',
      checkRead: 'I read the story',
      checkAnswers: 'I checked my answers',
    },
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    quickPick: true,
    defaultLabels: {
      name: 'Nombre',
      date: 'Fecha',
      vocabulary: 'Palabras útiles',
      questions: 'Preguntas de lectura',
      drawPromptPrefix: 'Dibuja',
      checkRead: 'Leí el cuento',
      checkAnswers: 'Revisé mis respuestas',
    },
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    quickPick: true,
    defaultLabels: {
      name: 'Prénom',
      date: 'Date',
      vocabulary: 'Mots utiles',
      questions: 'Questions de lecture',
      drawPromptPrefix: 'Dessine',
      checkRead: "J'ai lu l'histoire",
      checkAnswers: "J'ai vérifié mes réponses",
    },
  },
  {
    code: 'zh',
    name: 'Mandarin Chinese',
    nativeName: '中文',
    quickPick: true,
    defaultLabels: {
      name: '姓名',
      date: '日期',
      vocabulary: '生词小帮手',
      questions: '阅读问题',
      drawPromptPrefix: '画一画',
      checkRead: '我读完了故事',
      checkAnswers: '我检查了答案',
    },
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    defaultLabels: {
      name: 'Name',
      date: 'Datum',
      vocabulary: 'Wichtige Wörter',
      questions: 'Lesefragen',
      drawPromptPrefix: 'Male ein Bild',
      checkRead: 'Ich habe gelesen',
      checkAnswers: 'Ich habe geprüft',
    },
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    defaultLabels: {
      name: 'Nome',
      date: 'Data',
      vocabulary: 'Parole utili',
      questions: 'Domande di lettura',
      drawPromptPrefix: 'Disegna',
      checkRead: 'Ho letto la storia',
      checkAnswers: 'Ho controllato',
    },
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    defaultLabels: {
      name: 'Nome',
      date: 'Data',
      vocabulary: 'Palavras úteis',
      questions: 'Perguntas de leitura',
      drawPromptPrefix: 'Desenhe',
      checkRead: 'Li a história',
      checkAnswers: 'Revisei minhas respostas',
    },
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    defaultLabels: {
      name: 'なまえ',
      date: 'ひづけ',
      vocabulary: 'ことばのヒント',
      questions: 'しつもん',
      drawPromptPrefix: 'えをかこう',
      checkRead: 'おはなしをよんだ',
      checkAnswers: 'こたえをたしかめた',
    },
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    defaultLabels: {
      name: '이름',
      date: '날짜',
      vocabulary: '도움 단어',
      questions: '읽기 질문',
      drawPromptPrefix: '그림 그리기',
      checkRead: '이야기를 읽었어요',
      checkAnswers: '답을 확인했어요',
    },
  },
  {
    code: 'th',
    name: 'Thai',
    nativeName: 'ภาษาไทย',
    defaultLabels: {
      name: 'ชื่อ',
      date: 'วันที่',
      vocabulary: 'คำศัพท์น่ารู้',
      questions: 'คำถามจากการอ่าน',
      drawPromptPrefix: 'วาดภาพ',
      checkRead: 'ฉันอ่านเรื่องจบแล้ว',
      checkAnswers: 'ฉันตรวจคำตอบแล้ว',
    },
  },
];

export const DIFFICULTY_LEVELS: DifficultyConfig[] = [
  {
    level: 1,
    label: 'Emergent',
    ageRange: 'Ages 4–5',
    gradeBand: 'Pre-K / Kindergarten',
    wordCountRange: '45–60 words',
    minWords: 45,
    maxWords: 60,
    questionCount: 3,
    summary: 'Very short sentences, familiar everyday words, direct literal recall.',
    guidanceForModel:
      'Level 1 (Emergent, ages 4-5): Write 45 to 60 words total across 2 short paragraphs. Use very short, clear sentences (4 to 7 words each) with high-frequency concrete words and gentle repetition. Comprehension questions should test simple literal facts directly stated in the text.',
    defaultPrimaryLines: true,
  },
  {
    level: 2,
    label: 'Early Reader',
    ageRange: 'Ages 5–6',
    gradeBand: 'Kindergarten – Grade 1',
    wordCountRange: '70–95 words',
    minWords: 70,
    maxWords: 95,
    questionCount: 3,
    summary: 'Simple story arc, clear dialogue, who/what/where questions.',
    guidanceForModel:
      'Level 2 (Early Reader, ages 5-6): Write 70 to 95 words total across 2 paragraphs. Use simple sentences (6 to 10 words), clear beginning-middle-end structure, and accessible everyday vocabulary. Questions should check who, what, where, and simple sequence.',
    defaultPrimaryLines: true,
  },
  {
    level: 3,
    label: 'Developing',
    ageRange: 'Ages 6–7',
    gradeBand: 'Grade 1 – Grade 2',
    wordCountRange: '105–130 words',
    minWords: 105,
    maxWords: 130,
    questionCount: 4,
    summary: 'Descriptive details, compound sentences, why & how questions.',
    guidanceForModel:
      'Level 3 (Developing, ages 6-7): Write 105 to 130 words total across 2 or 3 paragraphs. Include vivid sensory details, natural dialogue, and simple compound sentences. Questions should include both direct recall and one "why" or "how" cause-and-effect question.',
    defaultPrimaryLines: false,
  },
  {
    level: 4,
    label: 'Confident',
    ageRange: 'Ages 7–9',
    gradeBand: 'Grade 2 – Grade 3',
    wordCountRange: '135–165 words',
    minWords: 135,
    maxWords: 165,
    questionCount: 4,
    summary: 'Richer vocabulary, character feelings, inference and main idea.',
    guidanceForModel:
      'Level 4 (Confident, ages 7-9): Write 135 to 165 words total across 3 crisp paragraphs. Use varied sentence structures, expressive verbs, and clear character motivation. Include inference, vocabulary-in-context, and main-idea questions.',
    defaultPrimaryLines: false,
  },
  {
    level: 5,
    label: 'Fluent',
    ageRange: 'Ages 9–10',
    gradeBand: 'Grade 4',
    wordCountRange: '170–200 words',
    minWords: 170,
    maxWords: 200,
    questionCount: 4,
    summary: 'Nuanced narrative, deeper inference, theme and evidence.',
    guidanceForModel:
      'Level 5 (Fluent, ages 9-10): Write 170 to 200 words total across 3 tight paragraphs so everything still fits comfortably on one printed page. Use rich, nuanced language and subtle character growth. Questions should explore theme, inference, and text evidence.',
    defaultPrimaryLines: false,
  },
];

export const TOPIC_PRESETS: { label: string; prompt: string; theme: IllustrationTheme }[] = [
  {
    label: 'Woodland Animals',
    prompt: 'A curious little fox and a shy hedgehog sharing berries under an oak tree',
    theme: 'woodland',
  },
  {
    label: 'Outer Space',
    prompt: 'A young astronaut launching a cardboard rocket to visit a friendly ringed planet',
    theme: 'space',
  },
  {
    label: 'Sunny Garden',
    prompt: 'Growing giant sunflowers and picking ripe strawberries for a backyard picnic',
    theme: 'garden',
  },
  {
    label: 'Ocean Adventure',
    prompt: 'A gentle sea turtle helping a lost little striped fish find its coral reef home',
    theme: 'ocean',
  },
  {
    label: 'Baking Together',
    prompt: 'A child baking warm cinnamon muffins with a grandparent on a rainy morning',
    theme: 'garden',
  },
  {
    label: 'Stargazing Night',
    prompt: 'Spotting constellations and listening to crickets from a backyard blanket',
    theme: 'space',
  },
];

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((lang) => lang.code === code) ?? LANGUAGES[0];
}

export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTY_LEVELS.find((cfg) => cfg.level === level) ?? DIFFICULTY_LEVELS[1];
}
