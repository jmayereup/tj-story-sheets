import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  getDifficultyConfig,
  getLanguageOption,
  type DifficultyLevel,
  type GenerateWorksheetRequest,
  type IllustrationTheme,
  type LanguageCode,
  type QuestionStyle,
  type Worksheet,
} from './src/types/worksheet.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_LANGUAGES = new Set<LanguageCode>([
  'en',
  'es',
  'fr',
  'de',
  'it',
  'pt',
  'zh',
  'ja',
  'ko',
]);
const VALID_THEMES = new Set<IllustrationTheme>(['woodland', 'space', 'garden', 'ocean']);
const VALID_STYLES = new Set<QuestionStyle>(['mixed', 'multiple_choice', 'short_answer']);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function countWords(paragraphs: string[], language: LanguageCode): number {
  const joined = paragraphs.join(' ').trim();
  if (!joined) return 0;
  if (language === 'zh' || language === 'ja') {
    const cleaned = joined.replace(/[\s\p{P}]/gu, '');
    return cleaned.length;
  }
  return joined.split(/\s+/).filter(Boolean).length;
}

function inferFallbackTheme(topic: string): IllustrationTheme {
  const lower = topic.toLowerCase();
  if (/(space|moon|star|planet|rocket|astronaut|galaxy|sky|night)/.test(lower)) {
    return 'space';
  }
  if (/(ocean|sea|turtle|fish|whale|beach|boat|water|island|river|coral)/.test(lower)) {
    return 'ocean';
  }
  if (/(garden|flower|plant|bake|baking|kitchen|fruit|strawberry|picnic|sunflower|cookie|cake|farm)/.test(lower)) {
    return 'garden';
  }
  return 'woodland';
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isRetryable = /429|503|500|UNAVAILABLE|DEADLINE_EXCEEDED|fetch failed/i.test(msg);
      if (!isRetryable || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function buildPrompt(req: GenerateWorksheetRequest): {
  systemInstruction: string;
  userPrompt: string;
} {
  const lang = getLanguageOption(req.language);
  const diff = getDifficultyConfig(req.difficulty);
  const isSecondLanguage = req.language !== 'en';

  const questionLangInstruction =
    isSecondLanguage && req.questionsInEnglish
      ? 'Write ALL comprehension question prompts, multiple-choice options, and answers in clear, child-friendly English so a parent and child can check understanding of the target-language story together.'
      : `Write ALL comprehension question prompts, multiple-choice options, and answers in natural, age-appropriate ${lang.name} (${lang.nativeName}).`;

  const styleInstruction =
    req.questionStyle === 'multiple_choice'
      ? `Generate exactly ${diff.questionCount} multiple_choice questions, each with exactly 3 concise, plausible options.`
      : req.questionStyle === 'short_answer'
        ? `Generate exactly ${diff.questionCount} short_answer questions that can be answered in 1 brief sentence.`
        : `Generate exactly ${diff.questionCount} questions mixing multiple_choice (about half, each with 3 concise options) and short_answer (about half, answerable in 1 short sentence). Put multiple_choice questions first and short_answer questions after.`;

  const vocabInstruction = req.includeVocabulary
    ? isSecondLanguage && req.includeEnglishHints
      ? `Include exactly 4 helpful words taken directly from the ${lang.name} story. For each item, set "word" to the word in ${lang.name}, set "meaning" to a short, clear English translation/gloss (3 to 7 words), and for Chinese or Japanese include pinyin/romaji in "pronunciation".`
      : `Include exactly 4 helpful words taken directly from the story. For each item, set "word" to the word in ${lang.name} and "meaning" to a very short kid-friendly definition in ${lang.name} (3 to 7 words).`
    : 'Return an empty array [] for vocabulary.';

  const drawingInstruction = req.includeDrawingPrompt
    ? `Include a cheerful, 1-line "drawingPrompt" in ${
        isSecondLanguage && req.questionsInEnglish ? 'English' : lang.name
      } (max 12 words) inviting the child to draw a specific moment from the story.`
    : 'Set "drawingPrompt" to an empty string "".';

  const lengthRule =
    req.language === 'zh' || req.language === 'ja'
      ? `For ${lang.name}, adjust length to roughly ${Math.round(diff.minWords * 1.4)}–${Math.round(
          diff.maxWords * 1.5
        )} characters so it matches ${diff.ageRange} reading time and fits comfortably on one printed page. For Japanese at Levels 1–3, use mostly hiragana with very simple kanji.`
      : `Target word count strictly between ${diff.minWords} and ${diff.maxWords} words so the entire worksheet fits cleanly on ONE single US Letter / A4 printed page.`;

  const systemInstruction = [
    'You are an experienced elementary reading specialist and children’s book author creating clean, joyful, one-page printable reading comprehension worksheets for parents to print at home.',
    'Every story must be warm, wholesome, concrete, imaginative, and strictly appropriate for young children.',
    'CRITICAL ONE-PAGE CONSTRAINT: Keep paragraphs crisp, questions concise, and multiple-choice options short (3–9 words each) so the entire assignment fits neatly on one single printed page with generous writing space.',
    'Choose illustrationTheme as the single closest match from: "woodland", "space", "garden", or "ocean".',
  ].join('\n');

  const userPrompt = [
    `Create a one-page printable reading comprehension worksheet.`,
    `Story Language: ${lang.name} (${lang.nativeName})`,
    `Difficulty: ${diff.guidanceForModel}`,
    lengthRule,
    `Topic / Story Seed: ${req.topic.trim() || 'A gentle everyday adventure for young children'}`,
    questionLangInstruction,
    styleInstruction,
    vocabInstruction,
    drawingInstruction,
    isSecondLanguage
      ? `Also provide "englishTitle" (English translation of the story title) and a brief 1–2 sentence "parentNote" in English explaining how a parent can read this aloud or discuss it with their child.`
      : `Set "englishTitle" to "" and provide a brief 1–2 sentence "parentNote" with one warm reading-together tip for parents.`,
  ].join('\n\n');

  return { systemInstruction, userPrompt };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/generate-worksheet', async (req, res) => {
    try {
      const body = req.body as Partial<GenerateWorksheetRequest>;
      const language: LanguageCode = VALID_LANGUAGES.has(body.language as LanguageCode)
        ? (body.language as LanguageCode)
        : 'en';
      const rawDiff = Number(body.difficulty);
      const difficulty: DifficultyLevel = (
        rawDiff >= 1 && rawDiff <= 5 ? Math.round(rawDiff) : 2
      ) as DifficultyLevel;
      const topic = typeof body.topic === 'string' ? body.topic.slice(0, 180).trim() : '';
      const questionStyle: QuestionStyle = VALID_STYLES.has(body.questionStyle as QuestionStyle)
        ? (body.questionStyle as QuestionStyle)
        : 'mixed';
      const questionsInEnglish = Boolean(body.questionsInEnglish) && language !== 'en';
      const includeVocabulary = body.includeVocabulary !== false;
      const includeEnglishHints = body.includeEnglishHints !== false;
      const includeDrawingPrompt = body.includeDrawingPrompt !== false;

      const normalizedReq: GenerateWorksheetRequest = {
        language,
        difficulty,
        topic: topic || 'A curious little animal discovering something wonderful outdoors',
        questionStyle,
        questionsInEnglish,
        includeVocabulary,
        includeEnglishHints,
        includeDrawingPrompt,
      };

      const ai = getGeminiClient();
      const { systemInstruction, userPrompt } = buildPrompt(normalizedReq);

      const requestConfig = {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Warm, engaging storybook title in the story language.',
            },
            englishTitle: {
              type: Type.STRING,
              description: 'English translation of the title if non-English, otherwise empty string.',
            },
            illustrationTheme: {
              type: Type.STRING,
              description: 'One of: woodland, space, garden, ocean.',
            },
            paragraphs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 crisp story paragraphs tailored to the target reading level.',
            },
            vocabulary: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  pronunciation: { type: Type.STRING },
                },
                required: ['word', 'meaning'],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: {
                    type: Type.STRING,
                    description: 'Either multiple_choice or short_answer.',
                  },
                  prompt: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Exactly 3 short answer choices for multiple_choice, or empty array for short_answer.',
                  },
                  answer: {
                    type: Type.STRING,
                    description: 'The exact correct option text or a brief model answer for parents.',
                  },
                },
                required: ['type', 'prompt', 'answer'],
              },
            },
            drawingPrompt: {
              type: Type.STRING,
              description: 'Short drawing prompt or empty string if omitted.',
            },
            parentNote: {
              type: Type.STRING,
              description: 'Helpful 1-2 sentence tip for parents reviewing the worksheet.',
            },
          },
          required: [
            'title',
            'illustrationTheme',
            'paragraphs',
            'vocabulary',
            'questions',
            'parentNote',
          ],
        },
      };

      const response = await (async () => {
        try {
          return await generateWithRetry(() =>
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: userPrompt,
              config: requestConfig,
            })
          );
        } catch (primaryErr) {
          const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
          if (/503|UNAVAILABLE|overloaded|high demand/i.test(msg)) {
            return await generateWithRetry(() =>
              ai.models.generateContent({
                model: 'gemini-3.1-flash-lite',
                contents: userPrompt,
                config: requestConfig,
              })
            );
          }
          throw primaryErr;
        }
      })();

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The worksheet generator returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        title: string;
        englishTitle?: string;
        illustrationTheme?: string;
        paragraphs: string[];
        vocabulary?: { word: string; meaning: string; pronunciation?: string }[];
        questions: {
          type: string;
          prompt: string;
          options?: string[];
          answer: string;
        }[];
        drawingPrompt?: string;
        parentNote?: string;
      };

      const langOption = getLanguageOption(language);
      const safeParagraphs = Array.isArray(parsed.paragraphs)
        ? parsed.paragraphs.map((p) => String(p).trim()).filter(Boolean).slice(0, 4)
        : [];

      if (safeParagraphs.length === 0) {
        res.status(502).json({
          error: 'Could not assemble a story passage. Please try generating again.',
        });
        return;
      }

      const rawTheme = String(parsed.illustrationTheme ?? '').toLowerCase() as IllustrationTheme;
      const illustrationTheme: IllustrationTheme = VALID_THEMES.has(rawTheme)
        ? rawTheme
        : inferFallbackTheme(normalizedReq.topic);

      const safeQuestions = (Array.isArray(parsed.questions) ? parsed.questions : [])
        .slice(0, 5)
        .map((q, idx) => {
          const isMc =
            q.type === 'multiple_choice' && Array.isArray(q.options) && q.options.length >= 2;
          return {
            id: `q-${idx + 1}`,
            type: (isMc ? 'multiple_choice' : 'short_answer') as 'multiple_choice' | 'short_answer',
            prompt: String(q.prompt ?? '').trim(),
            options: isMc ? q.options!.slice(0, 3).map((opt) => String(opt).trim()) : undefined,
            answer: String(q.answer ?? '').trim(),
            writingLines: difficulty <= 2 ? 2 : 2,
          };
        })
        .filter((q) => q.prompt.length > 0);

      const safeVocab = includeVocabulary && Array.isArray(parsed.vocabulary)
        ? parsed.vocabulary
            .slice(0, 4)
            .map((v) => ({
              word: String(v.word ?? '').trim(),
              meaning: String(v.meaning ?? '').trim(),
              pronunciation: v.pronunciation ? String(v.pronunciation).trim() : undefined,
            }))
            .filter((v) => v.word && v.meaning)
        : [];

      const labels = questionsInEnglish
        ? {
            name: `${langOption.defaultLabels.name} / Name`,
            date: `${langOption.defaultLabels.date} / Date`,
            vocabulary: `${langOption.defaultLabels.vocabulary} · Vocabulary`,
            questions: 'Reading Questions',
            checkRead: langOption.defaultLabels.checkRead,
            checkAnswers: 'I checked my answers',
          }
        : {
            name: langOption.defaultLabels.name,
            date: langOption.defaultLabels.date,
            vocabulary: langOption.defaultLabels.vocabulary,
            questions: langOption.defaultLabels.questions,
            checkRead: langOption.defaultLabels.checkRead,
            checkAnswers: langOption.defaultLabels.checkAnswers,
          };

      const worksheet: Worksheet = {
        id: `ws-${Date.now()}`,
        title: String(parsed.title || 'Reading Story').trim(),
        englishTitle:
          language !== 'en' && parsed.englishTitle
            ? String(parsed.englishTitle).trim()
            : undefined,
        language,
        difficulty,
        topic: normalizedReq.topic,
        illustrationTheme,
        paragraphs: safeParagraphs,
        vocabulary: safeVocab,
        questions: safeQuestions,
        drawingPrompt:
          includeDrawingPrompt && parsed.drawingPrompt
            ? String(parsed.drawingPrompt).trim()
            : undefined,
        parentNote:
          String(parsed.parentNote ?? '').trim() ||
          'Read the story aloud once together, then invite your child to answer the questions at their own pace.',
        labels,
        questionsInEnglish,
        wordCount: countWords(safeParagraphs, language),
      };

      res.json({ worksheet });
    } catch (error) {
      console.error('Worksheet generation failed:', error);
      const rawMessage = error instanceof Error ? error.message : 'Unexpected server error';
      let status = 500;
      let userMessage = 'Unable to generate a new worksheet right now. Please try again.';

      if (/API_KEY_INVALID|PERMISSION_DENIED|not configured/i.test(rawMessage)) {
        status = 503;
        userMessage =
          'The worksheet service is missing a valid API key. Check your GEMINI_API_KEY in Settings > Secrets.';
      } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
        status = 429;
        userMessage =
          'The generation service is temporarily busy. Please wait a moment and try again.';
      } else if (/503|UNAVAILABLE|high demand|overloaded/i.test(rawMessage)) {
        status = 503;
        userMessage =
          'The story generator is experiencing high demand right now. Please try again in a few seconds.';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StorySheet server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
