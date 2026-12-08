import { db } from '../db/database';
import { AppLanguage } from '../types';
import {
  buildBackupPayload,
  GymBookBackupPayload,
  importBackupPayload,
  validateBackupPayload,
} from './backup';

const GIST_FILENAME = 'gymbook-data.json';

function stripSecretsFromPayload(payload: GymBookBackupPayload): GymBookBackupPayload {
  return {
    ...payload,
    profile: {
      ...payload.profile,
      // Never upload local API keys or PAT into the gist payload
      githubToken: undefined,
      geminiApiKey: undefined,
    },
  };
}

export async function pushToPrivateGist(
  token: string,
  existingGistId?: string,
  lang: AppLanguage = 'zh-TW'
): Promise<string> {
  const isEn = lang === 'en';
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error(
      isEn
        ? 'Please enter a GitHub Personal Access Token with gist scope first'
        : '請先填寫具備 gist 權限的 GitHub Personal Access Token'
    );
  }

  const payload = stripSecretsFromPayload(await buildBackupPayload());
  const content = JSON.stringify(payload, null, 2);

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${cleanToken}`,
    'Content-Type': 'application/json',
  };

  if (existingGistId?.trim()) {
    const res = await fetch(`https://api.github.com/gists/${existingGistId.trim()}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        description: 'GymBook Private Cross-Device Backup',
        files: {
          [GIST_FILENAME]: { content },
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(
        isEn
          ? `Failed updating Gist (${res.status}): ${errText}`
          : `同步更新 Gist 失敗 (${res.status})：${errText}`
      );
    }
    await db.profile.update('default', {
      gistId: existingGistId.trim(),
      lastSyncAt: Date.now(),
    });
    return existingGistId.trim();
  }

  const listRes = await fetch('https://api.github.com/gists?per_page=30', { headers });
  if (listRes.ok) {
    const gists = (await listRes.json()) as Array<{
      id: string;
      files: Record<string, unknown>;
    }>;
    const found = gists.find((g) => Boolean(g.files?.[GIST_FILENAME]));
    if (found) {
      return pushToPrivateGist(cleanToken, found.id, lang);
    }
  }

  const createRes = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      description: 'GymBook Private Cross-Device Backup',
      public: false,
      files: {
        [GIST_FILENAME]: { content },
      },
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(
      isEn
        ? `Failed creating private Gist (${createRes.status}): ensure token has gist scope. ${errText}`
        : `建立私有 Gist 失敗 (${createRes.status})：請確認 Token 勾選了 gist 權限。${errText}`
    );
  }

  const created = (await createRes.json()) as { id: string };
  await db.profile.update('default', {
    gistId: created.id,
    lastSyncAt: Date.now(),
  });
  return created.id;
}

export async function pullFromPrivateGist(
  token: string,
  gistId?: string,
  mode: 'merge' | 'replace' = 'merge',
  lang: AppLanguage = 'zh-TW'
): Promise<{ gistId: string; exportedAt: number; logsCount: number }> {
  const isEn = lang === 'en';
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new Error(
      isEn
        ? 'Please enter your GitHub Personal Access Token first'
        : '請先填寫 GitHub Personal Access Token'
    );
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${cleanToken}`,
  };

  let targetId = gistId?.trim();
  if (!targetId) {
    const listRes = await fetch('https://api.github.com/gists?per_page=30', { headers });
    if (!listRes.ok) {
      throw new Error(
        isEn
          ? `Failed listing Gists (${listRes.status}): check token validity`
          : `讀取 Gist 清單失敗 (${listRes.status})：請檢查 Token 是否有效`
      );
    }
    const gists = (await listRes.json()) as Array<{
      id: string;
      files: Record<string, unknown>;
    }>;
    const found = gists.find((g) => Boolean(g.files?.[GIST_FILENAME]));
    if (!found) {
      throw new Error(
        isEn
          ? `No private Gist with ${GIST_FILENAME} found. Push from another device first.`
          : `找不到包含 ${GIST_FILENAME} 的私有 Gist，請先在另一台裝置按「上傳同步」。`
      );
    }
    targetId = found.id;
  }

  const res = await fetch(`https://api.github.com/gists/${targetId}`, { headers });
  if (!res.ok) {
    throw new Error(isEn ? `Failed reading Gist (${res.status})` : `讀取 Gist 失敗 (${res.status})`);
  }

  const gist = (await res.json()) as {
    id: string;
    files: Record<string, { content?: string; raw_url?: string }>;
  };

  const file = gist.files?.[GIST_FILENAME];
  if (!file) {
    throw new Error(
      isEn
        ? `File ${GIST_FILENAME} is missing inside this Gist`
        : `此 Gist 中沒有 ${GIST_FILENAME} 檔案`
    );
  }

  const rawText = file.content
    ? file.content
    : await fetch(file.raw_url!).then((r) => r.text());

  const parsed: unknown = JSON.parse(rawText);
  if (!validateBackupPayload(parsed)) {
    throw new Error(
      isEn
        ? 'Invalid or incompatible Gist backup schema'
        : 'Gist 中的資料格式不正確或版本不相容'
    );
  }

  await importBackupPayload(parsed, mode);
  await db.profile.update('default', {
    gistId: gist.id,
    lastSyncAt: Date.now(),
  });

  return {
    gistId: gist.id,
    exportedAt: parsed.exportedAt,
    logsCount: parsed.workoutLogs.length,
  };
}
