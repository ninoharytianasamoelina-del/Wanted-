import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD =
  process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start';

function resolveWritableDataDir(): string {
  const preferred = path.resolve(__dirname, '.data');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    fs.accessSync(preferred, fs.constants.W_OK);
    return preferred;
  } catch {
    const fallback = path.resolve(os.tmpdir(), 'wanted-data');
    if (!fs.existsSync(fallback)) {
      fs.mkdirSync(fallback, { recursive: true });
    }
    return fallback;
  }
}

const DATA_DIR = resolveWritableDataDir();
const STORE_PATH = path.resolve(DATA_DIR, 'security-store.json');
const PACKAGE_JSON_PATH = path.resolve(__dirname, 'package.json');

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SERVER_BOOT_TIMESTAMP = new Date().toISOString();

type RequestStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

interface ScryptHash {
  salt: string;
  hash: string;
}

interface ServerAccessRequest {
  id: string;
  fullName: string;
  contact: string;
  note: string;
  passcodeSalt: string;
  passcodeHash: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
}

interface SecurityStore {
  adminSecretHash: ScryptHash | null;
  requests: ServerAccessRequest[];
}

interface ActiveSession {
  sid: string;
  role: 'admin' | 'user';
  userId: string;
  fullName: string;
  expiresAt: number;
}

interface AuthenticatedRequest extends Request {
  session?: ActiveSession;
}

const activeSessions = new Map<string, ActiveSession>();
const loginFailures = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadStore(): SecurityStore {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initial: SecurityStore = { adminSecretHash: null, requests: [] };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SecurityStore>;
    return {
      adminSecretHash: parsed.adminSecretHash ?? null,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
    };
  } catch {
    return { adminSecretHash: null, requests: [] };
  }
}

function saveStore(store: SecurityStore): void {
  ensureDataDir();
  const tmpPath = path.resolve(DATA_DIR, `security-store.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashSecret(secret: string): ScryptHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

function verifySecretHash(secret: string, stored: ScryptHash): boolean {
  const candidate = crypto.scryptSync(secret, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function verifyEnvAdminSecret(secret: string, expectedSecret: string): boolean {
  const a = crypto.createHash('sha256').update(secret).digest();
  const b = crypto.createHash('sha256').update(expectedSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvAdminSecret(): string {
  return (process.env.ADMIN_SECRET_CODE || '').trim();
}

function signSessionToken(session: ActiveSession): string {
  const payload = Buffer.from(
    JSON.stringify({
      sid: session.sid,
      role: session.role,
      uid: session.userId,
      exp: session.expiresAt,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): ActiveSession | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sid?: string;
      exp?: number;
    };
    if (!decoded.sid || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    const session = activeSessions.get(decoded.sid);
    if (!session || session.expiresAt < Date.now()) {
      activeSessions.delete(decoded.sid);
      return null;
    }
    if (session.role === 'user') {
      const store = loadStore();
      const reqRecord = store.requests.find((r) => r.id === session.userId);
      if (!reqRecord || reqRecord.status !== 'approved') {
        activeSessions.delete(decoded.sid);
        return null;
      }
    }
    return session;
  } catch {
    return null;
  }
}

function createSession(role: 'admin' | 'user', userId: string, fullName: string): {
  token: string;
  session: ActiveSession;
} {
  const sid = crypto.randomBytes(24).toString('hex');
  const ttlMs = role === 'admin' ? 12 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const session: ActiveSession = {
    sid,
    role,
    userId,
    fullName,
    expiresAt: Date.now() + ttlMs,
  };
  activeSessions.set(sid, session);
  return { token: signSessionToken(session), session };
}

function revokeUserSessions(userId: string): void {
  for (const [sid, session] of activeSessions.entries()) {
    if (session.userId === userId) {
      activeSessions.delete(sid);
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt < now) {
    return true;
  }
  return entry.count < 8;
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = loginFailures.get(ip);
  if (!entry || entry.resetAt < now) {
    loginFailures.set(ip, { count: 1, resetAt: now + 60_000 });
  } else {
    entry.count += 1;
  }
}

function clearLoginFailures(ip: string): void {
  loginFailures.delete(ip);
}

function sanitizeRequestForAdmin(r: ServerAccessRequest) {
  return {
    id: r.id,
    fullName: r.fullName,
    contact: r.contact,
    note: r.note,
    status: r.status,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    reviewedAt: r.reviewedAt,
  };
}

function readPackageVersion(): string {
  try {
    const raw = fs.readFileSync(PACKAGE_JSON_PATH, 'utf8');
    const pkg = JSON.parse(raw) as { version?: string };
    return pkg.version || '1.3.0';
  } catch {
    return '1.3.0';
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentification requise côté serveur.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expirée ou accès révoqué par le propriétaire.' });
    return;
  }
  req.session = session;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.session?.role !== 'admin') {
      res.status(403).json({ error: 'Accès réservé au propriétaire administrateur.' });
      return;
    }
    next();
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Version & Deployment Manifest Endpoint
  app.get('/api/version', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const version = readPackageVersion();
    res.json({
      name: 'Wanted',
      version,
      buildId: `${version}-${SERVER_BOOT_TIMESTAMP.slice(0, 10)}`,
      publishedAt: SERVER_BOOT_TIMESTAMP,
      modules: ['calculator', 'vert-dead', 'x3-minimum', 'analyse-rose'],
      releaseNotes:
        'Interface blanche moderne, authentification privée côté serveur, mise à jour générale et intégration bulle flottante.',
    });
  });

  // Public auth status & session verification
  app.get('/api/auth/status', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const store = loadStore();
    const envSecret = getEnvAdminSecret();
    const adminConfigured = envSecret.length > 0 || store.adminSecretHash !== null;

    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    if (session) {
      res.json({
        authenticated: true,
        role: session.role,
        userId: session.userId,
        fullName: session.fullName,
        adminConfigured,
        requiresClaim: !adminConfigured,
      });
      return;
    }

    res.json({
      authenticated: false,
      role: null,
      adminConfigured,
      requiresClaim: !adminConfigured,
    });
  });

  // One-time Owner secret code claim (only when ADMIN_SECRET_CODE env var is unset and no hash exists yet)
  app.post('/api/auth/admin/claim', (req: Request, res: Response) => {
    const envSecret = getEnvAdminSecret();
    const store = loadStore();

    if (envSecret.length > 0 || store.adminSecretHash !== null) {
      res.status(409).json({
        error: 'Le code secret propriétaire est déjà configuré sur le serveur.',
      });
      return;
    }

    const secretCode = typeof req.body?.secretCode === 'string' ? req.body.secretCode.trim() : '';
    if (secretCode.length < 6 || secretCode.length > 128) {
      res.status(400).json({
        error: 'Le code secret propriétaire doit contenir entre 6 et 128 caractères.',
      });
      return;
    }

    store.adminSecretHash = hashSecret(secretCode);
    saveStore(store);

    const { token, session } = createSession('admin', 'owner', 'Propriétaire Wanted');
    res.status(201).json({
      authenticated: true,
      role: session.role,
      fullName: session.fullName,
      token,
    });
  });

  // Owner / Admin login
  app.post('/api/auth/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({
        error: 'Trop de tentatives. Veuillez patienter 1 minute.',
      });
      return;
    }

    const secretCode = typeof req.body?.secretCode === 'string' ? req.body.secretCode.trim() : '';
    if (!secretCode) {
      res.status(400).json({ error: 'Veuillez saisir votre code secret propriétaire.' });
      return;
    }

    const envSecret = getEnvAdminSecret();
    const store = loadStore();

    let isValid = false;
    if (envSecret.length > 0) {
      isValid = verifyEnvAdminSecret(secretCode, envSecret);
    } else if (store.adminSecretHash) {
      isValid = verifySecretHash(secretCode, store.adminSecretHash);
    } else {
      res.status(400).json({
        error: 'Aucun code secret propriétaire configuré. Effectuez la configuration initiale.',
      });
      return;
    }

    if (!isValid) {
      recordLoginFailure(ip);
      res.status(401).json({ error: 'Code secret propriétaire incorrect.' });
      return;
    }

    clearLoginFailures(ip);
    const { token, session } = createSession('admin', 'owner', 'Propriétaire Wanted');
    res.json({
      authenticated: true,
      role: session.role,
      fullName: session.fullName,
      token,
    });
  });

  // User submits access request
  app.post('/api/auth/request-access', (req: Request, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const contact = typeof req.body?.contact === 'string' ? req.body.contact.trim() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : '';

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Veuillez saisir votre nom complet (2 à 80 caractères).' });
      return;
    }
    if (contact.length < 3 || contact.length > 120) {
      res.status(400).json({ error: 'Veuillez saisir un identifiant (téléphone ou email).' });
      return;
    }
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Votre code personnel doit contenir au moins 4 caractères.' });
      return;
    }

    const normalizedContact = contact.toLowerCase();
    const store = loadStore();

    const existing = store.requests.find(
      (r) => r.contact.toLowerCase() === normalizedContact && (r.status === 'pending' || r.status === 'approved')
    );

    if (existing) {
      res.status(409).json({
        error:
          existing.status === 'approved'
            ? 'Cet identifiant est déjà autorisé. Utilisez la connexion directe.'
            : 'Une demande est déjà en attente de validation pour cet identifiant.',
        requestId: existing.id,
        status: existing.status,
      });
      return;
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashSecret(passcode);
    const newRequest: ServerAccessRequest = {
      id: `REQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      fullName,
      contact,
      note,
      passcodeSalt: salt,
      passcodeHash: hash,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
      reviewedAt: null,
    };

    store.requests.unshift(newRequest);
    saveStore(store);

    res.status(201).json({
      requestId: newRequest.id,
      fullName: newRequest.fullName,
      contact: newRequest.contact,
      status: newRequest.status,
      createdAt: newRequest.createdAt,
    });
  });

  // Check status of a submitted request (and issue Bearer token if approved)
  app.post('/api/auth/request-status', (req: Request, res: Response) => {
    const contact = typeof req.body?.contact === 'string' ? req.body.contact.trim().toLowerCase() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!contact || !passcode) {
      res.status(400).json({ error: 'Identifiant et code personnel requis.' });
      return;
    }

    const store = loadStore();
    const record = store.requests.find((r) => r.contact.toLowerCase() === contact);
    if (!record || !verifySecretHash(passcode, { salt: record.passcodeSalt, hash: record.passcodeHash })) {
      res.status(401).json({ error: 'Demande introuvable ou code personnel invalide.' });
      return;
    }

    if (record.status === 'approved') {
      const { token, session } = createSession('user', record.id, record.fullName);
      res.json({
        authenticated: true,
        role: session.role,
        fullName: session.fullName,
        status: record.status,
        token,
      });
      return;
    }

    res.json({
      authenticated: false,
      status: record.status,
      fullName: record.fullName,
    });
  });

  // User login for already-approved accounts
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Trop de tentatives. Veuillez patienter 1 minute.' });
      return;
    }

    const contact = typeof req.body?.contact === 'string' ? req.body.contact.trim().toLowerCase() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

    if (!contact || !passcode) {
      res.status(400).json({ error: 'Identifiant et code personnel requis.' });
      return;
    }

    const store = loadStore();
    const record = store.requests.find((r) => r.contact.toLowerCase() === contact);
    if (!record || !verifySecretHash(passcode, { salt: record.passcodeSalt, hash: record.passcodeHash })) {
      recordLoginFailure(ip);
      res.status(401).json({ error: 'Identifiant ou code personnel invalide.' });
      return;
    }

    clearLoginFailures(ip);

    if (record.status === 'pending') {
      res.status(403).json({
        status: 'pending',
        error: 'Votre demande est en attente d’approbation par le propriétaire.',
      });
      return;
    }

    if (record.status === 'rejected') {
      res.status(403).json({
        status: 'rejected',
        error: 'Votre demande d’accès a été refusée par le propriétaire.',
      });
      return;
    }

    if (record.status === 'revoked') {
      res.status(403).json({
        status: 'revoked',
        error: 'Votre accès a été révoqué par le propriétaire.',
      });
      return;
    }

    const { token, session } = createSession('user', record.id, record.fullName);
    res.json({
      authenticated: true,
      role: session.role,
      fullName: session.fullName,
      status: record.status,
      token,
    });
  });

  // Logout (revokes current token on server)
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const session = verifySessionToken(token);
      if (session) {
        activeSessions.delete(session.sid);
      }
    }
    res.json({ loggedOut: true });
  });

  // Protected server-side authorization check for modules workspace
  app.get('/api/modules/access', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      authorized: true,
      role: req.session?.role,
      fullName: req.session?.fullName,
      modules: ['calculator', 'vert-dead', 'x3-minimum', 'analyse-rose'],
    });
  });

  // Protected Admin Routes
  app.get('/api/admin/requests', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const store = loadStore();
    res.json({
      requests: store.requests.map(sanitizeRequestForAdmin),
    });
  });

  app.post('/api/admin/requests/:id/approve', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const record = store.requests.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Demande introuvable.' });
      return;
    }
    const now = new Date().toISOString();
    record.status = 'approved';
    record.updatedAt = now;
    record.reviewedAt = now;
    saveStore(store);
    res.json({ request: sanitizeRequestForAdmin(record) });
  });

  app.post('/api/admin/requests/:id/reject', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const record = store.requests.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Demande introuvable.' });
      return;
    }
    const now = new Date().toISOString();
    record.status = 'rejected';
    record.updatedAt = now;
    record.reviewedAt = now;
    saveStore(store);
    revokeUserSessions(record.id);
    res.json({ request: sanitizeRequestForAdmin(record) });
  });

  app.post('/api/admin/requests/:id/revoke', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const record = store.requests.find((r) => r.id === req.params.id);
    if (!record) {
      res.status(404).json({ error: 'Demande introuvable.' });
      return;
    }
    const now = new Date().toISOString();
    record.status = 'revoked';
    record.updatedAt = now;
    record.reviewedAt = now;
    saveStore(store);
    revokeUserSessions(record.id);
    res.json({ request: sanitizeRequestForAdmin(record) });
  });

  app.delete('/api/admin/requests/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const store = loadStore();
    const index = store.requests.findIndex((r) => r.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Demande introuvable.' });
      return;
    }
    const [removed] = store.requests.splice(index, 1);
    saveStore(store);
    revokeUserSessions(removed.id);
    res.json({ deleted: true, id: removed.id });
  });

  // Mount Vite middleware in development or serve static dist in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wanted server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
