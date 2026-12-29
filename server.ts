import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const CONTENT_FILE = path.resolve(DATA_DIR, 'site-content.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_FAILURES = 8;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

interface StoredAuth {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface SessionEntry {
  expiresAt: number;
}

interface FailureEntry {
  count: number;
  resetAt: number;
}

const sessions = new Map<string, SessionEntry>();
const loginFailures = new Map<string, FailureEntry>();

function atomicWriteJson(filePath: string, data: unknown): void {
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function verifyPasswordHash(password: string, stored: StoredAuth): boolean {
  try {
    const candidate = crypto.scryptSync(password, stored.salt, 64);
    const expected = Buffer.from(stored.hash, 'hex');
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

function verifyEnvPasscode(password: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function isAuthConfigured(): boolean {
  if (getEnvPasscode().length > 0) return true;
  const stored = readJsonFile<StoredAuth>(AUTH_FILE);
  return Boolean(stored && stored.salt && stored.hash);
}

function isEnvOverrideActive(): boolean {
  return getEnvPasscode().length > 0;
}

function createSession(): string {
  const now = Date.now();
  for (const [token, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(token);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, { expiresAt: now + SESSION_TTL_MS });
  return token;
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }
  const entry = sessions.get(token);
  if (!entry || entry.expiresAt <= Date.now()) {
    if (token) sessions.delete(token);
    res.status(401).json({ error: 'session_expired' });
    return;
  }
  next();
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const entry = loginFailures.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    loginFailures.delete(ip);
    return false;
  }
  return entry.count >= RATE_MAX_FAILURES;
}

function recordFailure(ip: string): void {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || now > entry.resetAt) {
    loginFailures.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function clearFailures(ip: string): void {
  loginFailures.delete(ip);
}

function isSafeMediaUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isLocalizedText(value: unknown): value is { ar: string; en: string } {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.ar === 'string' && typeof obj.en === 'string';
}

function isValidEmailOrEmpty(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

function isValidPhoneOrEmpty(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return /^[+]?[\d\s()-]{6,24}$/.test(trimmed);
}

function validateSiteContent(body: unknown): { ok: boolean; error?: string; data?: Record<string, unknown> } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'invalid_payload' };
  }
  const obj = body as Record<string, unknown>;
  const company = obj.company as Record<string, unknown> | undefined;
  const images = obj.images as Record<string, unknown> | undefined;
  const services = obj.services;
  const supplyCategories = obj.supplyCategories;

  if (!company || typeof company !== 'object') {
    return { ok: false, error: 'invalid_company' };
  }
  if (
    !isLocalizedText(company.name) ||
    !isLocalizedText(company.shortName) ||
    !isLocalizedText(company.address) ||
    !isLocalizedText(company.district) ||
    !isLocalizedText(company.activityTitle) ||
    !isLocalizedText(company.activityBody1) ||
    !isLocalizedText(company.activityBody2) ||
    typeof company.taxRegistrationNumber !== 'string' ||
    !isValidPhoneOrEmpty(company.phone ?? '') ||
    !isValidEmailOrEmpty(company.email ?? '')
  ) {
    return { ok: false, error: 'invalid_company_fields' };
  }

  if (!images || typeof images !== 'object') {
    return { ok: false, error: 'invalid_images' };
  }
  for (const key of ['logo', 'hero', 'valvesPumps', 'exchangerBearing', 'supplies']) {
    if (!isSafeMediaUrl(images[key])) {
      return { ok: false, error: `invalid_image_${key}` };
    }
  }

  const allowedServiceCats = new Set(['valves', 'pumps', 'thermal', 'bearings']);
  if (!Array.isArray(services) || services.length > 60) {
    return { ok: false, error: 'invalid_services' };
  }
  for (const s of services) {
    if (!s || typeof s !== 'object') return { ok: false, error: 'invalid_service_item' };
    const item = s as Record<string, unknown>;
    if (
      typeof item.id !== 'string' ||
      typeof item.index !== 'string' ||
      typeof item.category !== 'string' ||
      !allowedServiceCats.has(item.category) ||
      typeof item.technicalLabel !== 'string' ||
      !isLocalizedText(item.title) ||
      !isLocalizedText(item.description) ||
      !item.highlights ||
      typeof item.highlights !== 'object'
    ) {
      return { ok: false, error: 'invalid_service_fields' };
    }
    const hl = item.highlights as Record<string, unknown>;
    if (
      !Array.isArray(hl.ar) ||
      !Array.isArray(hl.en) ||
      !hl.ar.every((x) => typeof x === 'string') ||
      !hl.en.every((x) => typeof x === 'string')
    ) {
      return { ok: false, error: 'invalid_service_highlights' };
    }
  }

  if (!Array.isArray(supplyCategories) || supplyCategories.length > 30) {
    return { ok: false, error: 'invalid_supplies' };
  }
  for (const cat of supplyCategories) {
    if (!cat || typeof cat !== 'object') return { ok: false, error: 'invalid_supply_category' };
    const c = cat as Record<string, unknown>;
    if (
      typeof c.id !== 'string' ||
      typeof c.index !== 'string' ||
      !isLocalizedText(c.title) ||
      !isLocalizedText(c.subtitle) ||
      !Array.isArray(c.items) ||
      c.items.length > 60
    ) {
      return { ok: false, error: 'invalid_supply_category_fields' };
    }
    for (const it of c.items) {
      if (!it || typeof it !== 'object') return { ok: false, error: 'invalid_supply_item' };
      const si = it as Record<string, unknown>;
      if (!isLocalizedText(si.name) || !isLocalizedText(si.detail)) {
        return { ok: false, error: 'invalid_supply_item_fields' };
      }
    }
  }

  return {
    ok: true,
    data: {
      company: {
        name: company.name,
        shortName: company.shortName,
        address: company.address,
        district: company.district,
        taxRegistrationNumber: (company.taxRegistrationNumber as string).trim().slice(0, 60),
        phone: typeof company.phone === 'string' ? company.phone.trim().slice(0, 40) : '',
        email: typeof company.email === 'string' ? company.email.trim().slice(0, 120) : '',
        activityTitle: company.activityTitle,
        activityBody1: company.activityBody1,
        activityBody2: company.activityBody2,
      },
      images: {
        logo: (images.logo as string).trim(),
        hero: (images.hero as string).trim(),
        valvesPumps: (images.valvesPumps as string).trim(),
        exchangerBearing: (images.exchangerBearing as string).trim(),
        supplies: (images.supplies as string).trim(),
      },
      services,
      supplyCategories,
    },
  };
}

function detectImageExtension(buffer: Buffer, claimedMime: string): string | null {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a &&
    claimedMime === 'image/png'
  ) {
    return '.png';
  }
  // JPEG signature: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    (claimedMime === 'image/jpeg' || claimedMime === 'image/jpg')
  ) {
    return '.jpg';
  }
  // WEBP signature: "RIFF"...."WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP' &&
    claimedMime === 'image/webp'
  ) {
    return '.webp';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', index: false }));

  // Public site content read
  app.get('/api/content', (_req, res) => {
    const content = readJsonFile<Record<string, unknown>>(CONTENT_FILE);
    res.json({ content });
  });

  // Admin auth status (does not reveal secrets)
  app.get('/api/admin/status', (req, res) => {
    const token = extractBearer(req);
    const entry = token ? sessions.get(token) : undefined;
    const authenticated = Boolean(entry && entry.expiresAt > Date.now());
    res.json({
      configured: isAuthConfigured(),
      envOverride: isEnvOverrideActive(),
      authenticated,
    });
  });

  // Small JSON parser for auth and content routes
  const jsonSmall = express.json({ limit: '1mb' });

  // One-time first-run password setup (only active when no env passcode and no saved hash exist)
  app.post('/api/admin/setup', jsonSmall, (req, res) => {
    if (isAuthConfigured()) {
      res.status(409).json({ error: 'already_configured' });
      return;
    }
    const { password } = (req.body ?? {}) as { password?: unknown };
    if (typeof password !== 'string' || password.trim().length < 4 || password.length > 128) {
      res.status(400).json({ error: 'invalid_password' });
      return;
    }
    const { salt, hash } = hashPassword(password.trim());
    const authData: StoredAuth = {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    atomicWriteJson(AUTH_FILE, authData);
    const token = createSession();
    res.status(201).json({ token, envOverride: false });
  });

  // Admin sign-in
  app.post('/api/admin/login', jsonSmall, (req, res) => {
    const ip = getClientKey(req);
    if (isRateLimited(ip)) {
      res.status(429).json({ error: 'too_many_attempts' });
      return;
    }
    const { password } = (req.body ?? {}) as { password?: unknown };
    if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
      res.status(400).json({ error: 'invalid_password' });
      return;
    }

    const envPasscode = getEnvPasscode();
    let valid = false;
    if (envPasscode.length > 0) {
      valid = verifyEnvPasscode(password, envPasscode);
    } else {
      const stored = readJsonFile<StoredAuth>(AUTH_FILE);
      if (!stored) {
        res.status(409).json({ error: 'not_configured' });
        return;
      }
      valid = verifyPasswordHash(password, stored);
    }

    if (!valid) {
      recordFailure(ip);
      res.status(401).json({ error: 'wrong_password' });
      return;
    }

    clearFailures(ip);
    const token = createSession();
    res.json({ token, envOverride: isEnvOverrideActive() });
  });

  // Admin logout
  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearer(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Change admin password while signed in
  app.post('/api/admin/change-password', requireAdmin, jsonSmall, (req, res) => {
    if (isEnvOverrideActive()) {
      res.status(403).json({ error: 'env_override_active' });
      return;
    }
    const { currentPassword, newPassword } = (req.body ?? {}) as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.trim().length < 4 ||
      newPassword.length > 128
    ) {
      res.status(400).json({ error: 'invalid_password' });
      return;
    }
    const stored = readJsonFile<StoredAuth>(AUTH_FILE);
    if (!stored || !verifyPasswordHash(currentPassword, stored)) {
      res.status(401).json({ error: 'wrong_current_password' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword.trim());
    atomicWriteJson(AUTH_FILE, {
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true });
  });

  // Save site content
  app.put('/api/admin/content', requireAdmin, jsonSmall, (req, res) => {
    const result = validateSiteContent(req.body);
    if (!result.ok || !result.data) {
      res.status(400).json({ error: result.error ?? 'invalid_payload' });
      return;
    }
    atomicWriteJson(CONTENT_FILE, result.data);
    res.json({ ok: true, content: result.data });
  });

  // Reset site content to bundled defaults
  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    if (fs.existsSync(CONTENT_FILE)) {
      fs.unlinkSync(CONTENT_FILE);
    }
    res.json({ ok: true });
  });

  // Protected image upload endpoint (validates MIME + magic bytes + safe path)
  app.post(
    '/api/admin/upload',
    requireAdmin,
    express.json({ limit: '8mb' }),
    (req, res) => {
      const { dataUrl } = (req.body ?? {}) as { dataUrl?: unknown };
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'invalid_image' });
        return;
      }
      const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        dataUrl.trim()
      );
      if (!match) {
        res.status(400).json({ error: 'unsupported_image_format' });
        return;
      }
      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'image_too_large' });
        return;
      }
      const ext = detectImageExtension(buffer, mime);
      if (!ext) {
        res.status(400).json({ error: 'invalid_image_signature' });
        return;
      }

      const fileName = `marasi-${crypto.randomBytes(10).toString('hex')}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, fileName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'invalid_path' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${fileName}` });
    }
  );

  // Unknown API route handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not_found' });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Marasi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
