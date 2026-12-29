import type { SiteContent } from '../types/siteContent';

const LOCAL_CONTENT_KEY = 'marasi_site_content_v1';
const LOCAL_AUTH_KEY = 'marasi_admin_auth_v1';
const LOCAL_SESSION_TOKEN = '__local_admin_session__';

interface LocalAuthRecord {
  salt: string;
  hash: string;
}

export interface AdminStatus {
  mode: 'server' | 'local';
  configured: boolean;
  envOverride: boolean;
}

let detectedMode: 'server' | 'local' | null = null;

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalAuth(): LocalAuthRecord | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAuthRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return { salt: parsed.salt, hash: parsed.hash };
    }
    return null;
  } catch {
    return null;
  }
}

export function isLocalToken(token: string | null): boolean {
  return token === LOCAL_SESSION_TOKEN;
}

async function fetchJsonSafe<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T | null }> {
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false, status: res.status, data: null };
    }
    const data = (await res.json()) as T;
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export async function getAdminStatus(): Promise<AdminStatus> {
  const serverRes = await fetchJsonSafe<{
    configured?: boolean;
    envOverride?: boolean;
  }>('/api/admin/status');

  if (serverRes.ok && serverRes.data) {
    detectedMode = 'server';
    return {
      mode: 'server',
      configured: Boolean(serverRes.data.configured),
      envOverride: Boolean(serverRes.data.envOverride),
    };
  }

  detectedMode = 'local';
  return {
    mode: 'local',
    configured: Boolean(readLocalAuth()),
    envOverride: false,
  };
}

export async function loadSiteContent(): Promise<SiteContent | null> {
  const serverRes = await fetchJsonSafe<{ content?: SiteContent | null }>('/api/content');
  if (serverRes.ok && serverRes.data) {
    detectedMode = 'server';
    return serverRes.data.content ?? null;
  }

  detectedMode = 'local';
  try {
    const raw = localStorage.getItem(LOCAL_CONTENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SiteContent;
  } catch {
    return null;
  }
}

export async function adminAuthenticate(
  isSetup: boolean,
  password: string
): Promise<{ ok: boolean; token?: string; envOverride?: boolean; error?: string }> {
  if (detectedMode === null) {
    await getAdminStatus();
  }

  if (detectedMode === 'server') {
    const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
    const res = await fetchJsonSafe<{
      token?: string;
      envOverride?: boolean;
      error?: string;
    }>(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok && res.data?.token) {
      return { ok: true, token: res.data.token, envOverride: Boolean(res.data.envOverride) };
    }
    return { ok: false, error: res.data?.error ?? 'login_failed' };
  }

  // Standalone APK / static host local mode
  if (password.trim().length < 4) {
    return { ok: false, error: 'invalid_password' };
  }

  if (isSetup) {
    const salt = randomHex(16);
    const hash = await sha256Hex(`${salt}:${password.trim()}`);
    try {
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify({ salt, hash }));
    } catch {
      return { ok: false, error: 'storage_error' };
    }
    return { ok: true, token: LOCAL_SESSION_TOKEN, envOverride: false };
  }

  const stored = readLocalAuth();
  if (!stored) {
    return { ok: false, error: 'not_configured' };
  }
  const candidate = await sha256Hex(`${stored.salt}:${password}`);
  if (candidate !== stored.hash) {
    return { ok: false, error: 'wrong_password' };
  }
  return { ok: true, token: LOCAL_SESSION_TOKEN, envOverride: false };
}

export async function adminLogout(token: string): Promise<void> {
  if (isLocalToken(token)) return;
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

export async function saveSiteContent(
  token: string,
  content: SiteContent
): Promise<{ ok: boolean; status: number; content?: SiteContent; error?: string }> {
  if (isLocalToken(token)) {
    try {
      localStorage.setItem(LOCAL_CONTENT_KEY, JSON.stringify(content));
      return { ok: true, status: 200, content };
    } catch {
      return { ok: false, status: 507, error: 'storage_quota' };
    }
  }

  const res = await fetchJsonSafe<{ content?: SiteContent; error?: string }>(
    '/api/admin/content',
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(content),
    }
  );
  if (res.ok && res.data?.content) {
    return { ok: true, status: res.status, content: res.data.content };
  }
  return { ok: false, status: res.status, error: res.data?.error ?? 'save_failed' };
}

export async function resetSiteContent(
  token: string
): Promise<{ ok: boolean; status: number }> {
  if (isLocalToken(token)) {
    localStorage.removeItem(LOCAL_CONTENT_KEY);
    return { ok: true, status: 200 };
  }
  try {
    const res = await fetch('/api/admin/reset', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  if (isLocalToken(token)) {
    const stored = readLocalAuth();
    if (!stored) return { ok: false, status: 400, error: 'not_configured' };
    const candidate = await sha256Hex(`${stored.salt}:${currentPassword}`);
    if (candidate !== stored.hash) {
      return { ok: false, status: 401, error: 'wrong_current_password' };
    }
    const newSalt = randomHex(16);
    const newHash = await sha256Hex(`${newSalt}:${newPassword.trim()}`);
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify({ salt: newSalt, hash: newHash }));
    return { ok: true, status: 200 };
  }

  const res = await fetchJsonSafe<{ ok?: boolean; error?: string }>(
    '/api/admin/change-password',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    }
  );
  return { ok: res.ok, status: res.status, error: res.data?.error };
}

function compressImageForLocal(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxDim = file.type === 'image/png' ? 512 : 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadAdminImage(
  token: string,
  file: File
): Promise<{ ok: boolean; status: number; url?: string; error?: string }> {
  if (isLocalToken(token)) {
    try {
      const compressed = await compressImageForLocal(file);
      return { ok: true, status: 200, url: compressed };
    } catch {
      return { ok: false, status: 500, error: 'compress_failed' };
    }
  }

  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('read_error'));
      reader.readAsDataURL(file);
    });
    const res = await fetchJsonSafe<{ url?: string; error?: string }>(
      '/api/admin/upload',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      }
    );
    if (res.ok && res.data?.url) {
      return { ok: true, status: res.status, url: res.data.url };
    }
    return { ok: false, status: res.status, error: res.data?.error ?? 'upload_failed' };
  } catch {
    return { ok: false, status: 0, error: 'network_error' };
  }
}
