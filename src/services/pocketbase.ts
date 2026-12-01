import PocketBase from 'pocketbase';
import { config } from '../config';
import {
  getLanguageOption,
  type AuthUser,
  type DifficultyLevel,
  type FlagCategory,
  type IllustrationTheme,
  type LanguageCode,
  type StorySheetFlag,
  type VocabularyItem,
  type Worksheet,
  type WorksheetLabels,
  type WorksheetQuestion,
} from '../types/worksheet';

export const pb = new PocketBase(config.pbUrl);
pb.autoCancellation(false);

interface StoredSheetContent {
  paragraphs?: string[];
  vocabulary?: VocabularyItem[];
  questions?: WorksheetQuestion[];
  parentNote?: string;
  labels?: WorksheetLabels;
}

function toAuthUser(record: any): AuthUser {
  return {
    id: String(record.id),
    email: String(record.email || ''),
    name: record.name ? String(record.name) : undefined,
    isAdmin: record.isAdmin === true || record.role === 'admin',
  };
}

export function getCurrentUser(): AuthUser | null {
  if (!pb.authStore.isValid || !pb.authStore.record) {
    return null;
  }
  return toAuthUser(pb.authStore.record);
}

export function getAuthToken(): string {
  return pb.authStore.token || '';
}

export function isAuthenticated(): boolean {
  return pb.authStore.isValid && Boolean(pb.authStore.record);
}

export function isAdmin(): boolean {
  const user = getCurrentUser();
  return Boolean(user?.isAdmin);
}

export function initAuth(onAuthChange: (user: AuthUser | null) => void): () => void {
  let unsubscribed = false;

  if (pb.authStore.isValid && pb.authStore.record) {
    onAuthChange(toAuthUser(pb.authStore.record));
    pb.collection('users')
      .authRefresh()
      .then((authData) => {
        if (unsubscribed) return;
        if (authData.record) {
          onAuthChange(toAuthUser(authData.record));
        }
      })
      .catch((err: any) => {
        if (unsubscribed) return;
        if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
          pb.authStore.clear();
          onAuthChange(null);
        }
      });
  } else {
    pb.authStore.clear();
    onAuthChange(null);
  }

  const unsubscribe = pb.authStore.onChange((_token, record) => {
    if (unsubscribed) return;
    if (record && pb.authStore.isValid) {
      onAuthChange(toAuthUser(record));
    } else {
      onAuthChange(null);
    }
  });

  return () => {
    unsubscribed = true;
    unsubscribe();
  };
}

export async function loginWithEmail(email: string, password: string): Promise<AuthUser> {
  try {
    const auth = await pb.collection('users').authWithPassword(email.trim(), password);
    return toAuthUser(auth.record);
  } catch (err: any) {
    if (err?.status === 400 || err?.status === 401) {
      throw new Error('Invalid email or password.');
    }
    throw new Error(err?.message || 'Unable to sign in right now.');
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  name?: string,
): Promise<AuthUser> {
  try {
    const trimmedEmail = email.trim();
    await pb.collection('users').create({
      email: trimmedEmail,
      password,
      passwordConfirm: password,
      name: name?.trim() || undefined,
    });
    const auth = await pb.collection('users').authWithPassword(trimmedEmail, password);
    return toAuthUser(auth.record);
  } catch (err: any) {
    const detail = err?.response?.data || err?.data;
    const fieldErrors = detail?.data;
    if (fieldErrors && typeof fieldErrors === 'object') {
      const first = Object.entries(fieldErrors)
        .map(([k, v]: [string, any]) => `${k}: ${v?.message || 'invalid'}`)
        .join(', ');
      if (first) throw new Error(first);
    }
    throw new Error(detail?.message || err?.message || 'Unable to create account.');
  }
}

export async function loginWithGoogle(): Promise<AuthUser> {
  const auth = await pb.collection('users').authWithOAuth2({ provider: 'google' });
  return toAuthUser(auth.record);
}

export function logout(): void {
  pb.authStore.clear();
}

export function getIllustrationUrl(
  record: { collectionId?: string; collectionName?: string; id?: string; illustration?: string },
): string | undefined {
  const filename = record?.illustration;
  if (!filename) return undefined;
  const collection = record.collectionId || record.collectionName;
  const id = record.id;
  if (collection && id) {
    return `${config.filesBaseUrl}/${collection}/${id}/${filename}`;
  }
  return pb.files.getURL(record as any, filename);
}

function parseContent(raw: unknown): StoredSheetContent {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as StoredSheetContent;
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === 'object') {
    return raw as StoredSheetContent;
  }
  return {};
}

export function recordToWorksheet(record: any): Worksheet {
  const content = parseContent(record.content);
  const language = (record.language || 'en') as LanguageCode;
  const langOption = getLanguageOption(language);
  const questionsInEnglish = Boolean(record.questionsInEnglish) && language !== 'en';
  const illustrationUrl = getIllustrationUrl(record);

  const fallbackLabels: WorksheetLabels = questionsInEnglish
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

  return {
    id: String(record.id),
    pbId: String(record.id),
    ownerId: record.user ? String(record.user) : undefined,
    created: record.created ? String(record.created) : undefined,
    updated: record.updated ? String(record.updated) : undefined,
    title: String(record.title || 'Reading Story'),
    englishTitle: record.englishTitle ? String(record.englishTitle) : undefined,
    language,
    difficulty: (Number(record.difficulty) || 2) as DifficultyLevel,
    topic: String(record.topic || ''),
    illustrationTheme: (record.illustrationTheme || 'woodland') as IllustrationTheme,
    illustrationUrl,
    illustrationAlt: record.illustrationAlt ? String(record.illustrationAlt) : undefined,
    useCustomIllustration:
      illustrationUrl ? record.useCustomIllustration !== false : undefined,
    paragraphs: Array.isArray(content.paragraphs) ? content.paragraphs : [],
    vocabulary: Array.isArray(content.vocabulary) ? content.vocabulary : [],
    questions: Array.isArray(content.questions) ? content.questions : [],
    parentNote: String(
      content.parentNote ||
        'Read the story aloud once together, then invite your child to answer the questions at their own pace.',
    ),
    labels: content.labels || fallbackLabels,
    questionsInEnglish,
    wordCount: Number(record.wordCount) || 0,
  };
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  if (!dataUrl.startsWith('data:')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const header = dataUrl.slice(5, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mime = header.split(';')[0] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  return { blob: new Blob([bytes], { type: mime }), ext };
}

export interface PaginatedStorySheets {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: Worksheet[];
}

export async function fetchPublicStorySheets(options: {
  page?: number;
  perPage?: number;
  language?: LanguageCode | 'all';
  difficulty?: DifficultyLevel | 'all';
  search?: string;
  ownerId?: string;
} = {}): Promise<PaginatedStorySheets> {
  const page = options.page ?? 1;
  const perPage = options.perPage ?? 18;
  const filters: string[] = [];

  if (options.language && options.language !== 'all') {
    filters.push(pb.filter('language = {:language}', { language: options.language }));
  }
  if (options.difficulty && options.difficulty !== 'all') {
    filters.push(pb.filter('difficulty = {:difficulty}', { difficulty: options.difficulty }));
  }
  if (options.ownerId) {
    filters.push(pb.filter('user = {:ownerId}', { ownerId: options.ownerId }));
  }
  if (options.search && options.search.trim()) {
    const q = options.search.trim();
    filters.push(
      pb.filter('title ~ {:q} || englishTitle ~ {:q} || topic ~ {:q}', { q }),
    );
  }

  const res = await pb.collection('story_sheets').getList(page, perPage, {
    sort: '-created',
    ...(filters.length > 0 ? { filter: filters.join(' && ') } : {}),
  });

  return {
    page: res.page,
    perPage: res.perPage,
    totalItems: res.totalItems,
    totalPages: res.totalPages,
    items: res.items.map(recordToWorksheet),
  };
}

export async function fetchStorySheetById(pbId: string): Promise<Worksheet> {
  const record = await pb.collection('story_sheets').getOne(pbId);
  return recordToWorksheet(record);
}

export async function createStorySheet(worksheet: Worksheet): Promise<Worksheet> {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('You must be signed in to save a story sheet.');
  }

  const contentPayload: StoredSheetContent = {
    paragraphs: worksheet.paragraphs,
    vocabulary: worksheet.vocabulary,
    questions: worksheet.questions,
    parentNote: worksheet.parentNote,
    labels: worksheet.labels,
  };

  const formData = new FormData();
  formData.append('user', user.id);
  formData.append('title', worksheet.title);
  formData.append('englishTitle', worksheet.englishTitle || '');
  formData.append('language', worksheet.language);
  formData.append('difficulty', String(worksheet.difficulty));
  formData.append('topic', worksheet.topic || '');
  formData.append('illustrationTheme', worksheet.illustrationTheme);
  formData.append('illustrationAlt', worksheet.illustrationAlt || '');
  formData.append(
    'useCustomIllustration',
    worksheet.useCustomIllustration === true ? 'true' : 'false',
  );
  formData.append('content', JSON.stringify(contentPayload));
  formData.append('questionsInEnglish', worksheet.questionsInEnglish ? 'true' : 'false');
  formData.append('wordCount', String(worksheet.wordCount || 0));

  if (worksheet.illustrationUrl) {
    const parsedImg = dataUrlToBlob(worksheet.illustrationUrl);
    if (parsedImg) {
      formData.append(
        'illustration',
        parsedImg.blob,
        `illustration-${Date.now()}.${parsedImg.ext}`,
      );
    }
  }

  const created = await pb.collection('story_sheets').create(formData);
  return recordToWorksheet(created);
}

export async function updateStorySheet(pbId: string, worksheet: Worksheet): Promise<Worksheet> {
  const contentPayload: StoredSheetContent = {
    paragraphs: worksheet.paragraphs,
    vocabulary: worksheet.vocabulary,
    questions: worksheet.questions,
    parentNote: worksheet.parentNote,
    labels: worksheet.labels,
  };

  const updated = await pb.collection('story_sheets').update(pbId, {
    title: worksheet.title,
    englishTitle: worksheet.englishTitle || '',
    illustrationTheme: worksheet.illustrationTheme,
    useCustomIllustration: worksheet.useCustomIllustration === true,
    content: contentPayload,
    wordCount: worksheet.wordCount || 0,
  });

  return recordToWorksheet(updated);
}

export async function deleteStorySheet(pbId: string): Promise<void> {
  await pb.collection('story_sheets').delete(pbId);
}

export async function flagStorySheet(
  storySheetId: string,
  reason: string,
  category: FlagCategory,
): Promise<StorySheetFlag> {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('Please sign in to flag a story sheet.');
  }

  try {
    const created = await pb.collection('story_sheet_flags').create({
      storySheet: storySheetId,
      reportedBy: user.id,
      category,
      reason: reason.trim(),
      status: 'open',
    });

    return {
      id: String(created.id),
      storySheetId,
      reportedById: user.id,
      reporterEmail: user.email,
      reporterName: user.name,
      category,
      reason: reason.trim(),
      status: 'open',
      created: String(created.created || new Date().toISOString()),
    };
  } catch (err: any) {
    const detail = err?.response?.data || err?.data;
    const msg = String(detail?.message || err?.message || '');
    if (err?.status === 400 && /unique|already/i.test(JSON.stringify(detail || msg))) {
      throw new Error('You have already flagged this story sheet.');
    }
    throw new Error(detail?.message || err?.message || 'Could not submit flag.');
  }
}

export async function fetchMyFlaggedSheetIds(): Promise<Set<string>> {
  const user = getCurrentUser();
  if (!user) return new Set();

  try {
    const records = await pb.collection('story_sheet_flags').getFullList({
      filter: pb.filter('reportedBy = {:userId}', { userId: user.id }),
      fields: 'storySheet',
    });
    return new Set(records.map((r: any) => String(r.storySheet)).filter(Boolean));
  } catch {
    return new Set();
  }
}

export async function fetchOpenFlags(): Promise<StorySheetFlag[]> {
  if (!isAdmin()) return [];

  const records = await pb.collection('story_sheet_flags').getFullList({
    filter: 'status = "open"',
    expand: 'storySheet,reportedBy',
    sort: '-created',
  });

  return records.map((r: any) => {
    const expandedSheet = r.expand?.storySheet;
    const expandedUser = r.expand?.reportedBy;
    return {
      id: String(r.id),
      storySheetId: String(r.storySheet),
      reportedById: String(r.reportedBy),
      reporterEmail: expandedUser?.email ? String(expandedUser.email) : undefined,
      reporterName: expandedUser?.name ? String(expandedUser.name) : undefined,
      category: (r.category || 'other') as FlagCategory,
      reason: String(r.reason || ''),
      status: (r.status || 'open') as 'open' | 'dismissed' | 'resolved',
      adminNote: r.adminNote ? String(r.adminNote) : undefined,
      created: String(r.created || ''),
      storySheet: expandedSheet ? recordToWorksheet(expandedSheet) : undefined,
    };
  });
}

export async function dismissFlag(flagId: string, adminNote?: string): Promise<void> {
  await pb.collection('story_sheet_flags').update(flagId, {
    status: 'dismissed',
    adminNote: adminNote?.trim() || '',
  });
}
