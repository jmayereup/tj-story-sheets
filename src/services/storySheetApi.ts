import { config } from '../config';
import type {
  GenerateWorksheetRequest,
  StorySheetQuota,
  Worksheet,
} from '../types/worksheet';
import { getAuthToken } from './pocketbase';

export class StorySheetApiError extends Error {
  status: number;
  quota?: StorySheetQuota;

  constructor(message: string, status: number, quota?: StorySheetQuota) {
    super(message);
    this.name = 'StorySheetApiError';
    this.status = status;
    this.quota = quota;
  }
}

export async function fetchQuota(): Promise<StorySheetQuota> {
  const token = getAuthToken();
  if (!token) {
    throw new StorySheetApiError('Authentication required.', 401);
  }

  const response = await fetch(`${config.tjGenUrl}/api/story-sheets/quota`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await response.json().catch(() => ({}))) as {
    quota?: StorySheetQuota;
    error?: string;
  };

  if (!response.ok || !data.quota) {
    throw new StorySheetApiError(
      data.error || 'Unable to check daily generation quota.',
      response.status,
    );
  }

  return data.quota;
}

export async function generateStorySheet(
  payload: GenerateWorksheetRequest,
): Promise<{ worksheet: Worksheet; quota: StorySheetQuota }> {
  const token = getAuthToken();
  if (!token) {
    throw new StorySheetApiError('Please sign in to generate a story sheet.', 401);
  }

  const response = await fetch(`${config.tjGenUrl}/api/story-sheets/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    worksheet?: Worksheet;
    quota?: StorySheetQuota;
    error?: string;
  };

  if (!response.ok || !data.worksheet) {
    throw new StorySheetApiError(
      data.error || 'Could not generate worksheet. Please try again.',
      response.status,
      data.quota,
    );
  }

  return {
    worksheet: data.worksheet,
    quota: data.quota!,
  };
}
