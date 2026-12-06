import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface UserRecord {
  id: string;
  name: string;
  email: string;
  salt: string;
  hash: string;
  role: 'user' | 'admin';
  createdAt: string;
}

interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

interface AuthenticatedRequest extends Request {
  user?: SessionUser;
}

interface PromoCoupon {
  code: string;
  discountPercent: number;
  description: string;
  appliesToDedicatedIp?: boolean;
  isActive: boolean;
  redemptions: number;
}

interface BareMetalNode {
  id: string;
  hostname: string;
  regionId: string;
  cpuTier: 'ryzen-7950x' | 'ryzen-9950x3d';
  totalRamGb: number;
  totalNvmeGb: number;
  status: 'online' | 'maintenance';
  ipSubnet: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
}

// In-memory server state (users, claimed admin hash, coupons, nodes, audit log)
const usersByEmail = new Map<string, UserRecord>();
let claimedAdminCredential: { salt: string; hash: string } | null = null;

const couponsStore: Record<string, PromoCoupon> = {
  RYZEN25: {
    code: 'RYZEN25',
    discountPercent: 25,
    description: '25% off compute allocation',
    isActive: true,
    redemptions: 42,
  },
  BASALT50: {
    code: 'BASALT50',
    discountPercent: 50,
    description: '50% off compute allocation',
    isActive: true,
    redemptions: 19,
  },
  FREE100: {
    code: 'FREE100',
    discountPercent: 100,
    description: '100% off community sandbox pass ($0.00)',
    appliesToDedicatedIp: true,
    isActive: true,
    redemptions: 8,
  },
};

const nodesStore: BareMetalNode[] = [
  {
    id: 'node-iad-01',
    hostname: 'iad-ryzen-01.basalthost.net',
    regionId: 'us-east',
    cpuTier: 'ryzen-9950x3d',
    totalRamGb: 192,
    totalNvmeGb: 4000,
    status: 'online',
    ipSubnet: '198.51.100.0/24',
  },
  {
    id: 'node-dfw-02',
    hostname: 'dfw-ryzen-02.basalthost.net',
    regionId: 'us-central',
    cpuTier: 'ryzen-7950x',
    totalRamGb: 128,
    totalNvmeGb: 3840,
    status: 'online',
    ipSubnet: '203.0.113.0/24',
  },
  {
    id: 'node-fra-01',
    hostname: 'fra-ryzen-01.basalthost.net',
    regionId: 'eu-central',
    cpuTier: 'ryzen-9950x3d',
    totalRamGb: 192,
    totalNvmeGb: 4000,
    status: 'online',
    ipSubnet: '192.0.2.0/24',
  },
  {
    id: 'node-sin-01',
    hostname: 'sin-ryzen-01.basalthost.net',
    regionId: 'ap-southeast',
    cpuTier: 'ryzen-7950x',
    totalRamGb: 128,
    totalNvmeGb: 3840,
    status: 'online',
    ipSubnet: '198.18.0.0/24',
  },
];

const auditStore: AuditEntry[] = [
  {
    id: 'aud-seed-1',
    timestamp: '09:00:00',
    actor: 'system@basalthost.net',
    action: 'Cluster initialized',
    target: '4 bare-metal Ryzen 9 nodes online',
  },
  {
    id: 'aud-seed-2',
    timestamp: '09:04:12',
    actor: 'admin@basalthost.net',
    action: 'Seeded promo codes',
    target: 'RYZEN25, BASALT50, FREE100',
  },
];

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

function recordAudit(actor: string, action: string, target: string): void {
  auditStore.unshift({
    id: `aud-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    timestamp: nowTime(),
    actor,
    action,
    target,
  });
  if (auditStore.length > 100) {
    auditStore.length = 100;
  }
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): {
  salt: string;
  hash: string;
} {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(user: SessionUser): string {
  const payload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyToken(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'user' && parsed.role !== 'admin') return null;
    return {
      id: String(parsed.id),
      name: String(parsed.name),
      email: String(parsed.email),
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const user = verifyToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    next();
  });
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Auth status (indicates whether ADMIN_PASSWORD env var or first-run claim is active)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const adminClaimed = Boolean(claimedAdminCredential);
    res.json({
      adminConfigured: envConfigured || adminClaimed,
      requiresAdminClaim: !envConfigured && !adminClaimed,
    });
  });

  // Register standard customer account
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 48) {
      res.status(400).json({ error: 'Name must be between 2 and 48 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (usersByEmail.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const userRecord: UserRecord = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      name,
      email,
      salt,
      hash,
      role: 'user',
      createdAt: new Date().toISOString(),
    };
    usersByEmail.set(email, userRecord);

    const sessionUser: SessionUser = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      role: 'user',
    };
    const token = signToken(sessionUser);
    recordAudit(email, 'Registered account', name);
    res.status(201).json({ token, user: sessionUser });
  });

  // Login standard customer account
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const existing = usersByEmail.get(email);
    if (!existing || !verifyPassword(password, existing.salt, existing.hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const sessionUser: SessionUser = {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
    };
    const token = signToken(sessionUser);
    res.json({ token, user: sessionUser });
  });

  // One-time bootstrap claim when ADMIN_PASSWORD env var is not configured
  app.post('/api/auth/admin-claim', (req: Request, res: Response) => {
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envPassword || claimedAdminCredential) {
      res.status(409).json({
        error: 'Admin password has already been configured. Use Admin Sign In.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
      return;
    }

    claimedAdminCredential = hashPassword(password);
    const adminUser: SessionUser = {
      id: 'admin-root',
      name: 'Host Administrator',
      email: 'admin@basalthost.net',
      role: 'admin',
    };
    const token = signToken(adminUser);
    recordAudit('admin@basalthost.net', 'Claimed admin password', 'One-time server setup');
    res.status(201).json({ token, user: adminUser });
  });

  // Admin password verification (env var overrides any claimed fallback hash)
  app.post('/api/auth/admin-login', (req: Request, res: Response) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Admin password is required.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    let authorized = false;

    if (envPassword) {
      authorized = constantTimeStringEqual(password, envPassword);
    } else if (claimedAdminCredential) {
      authorized = verifyPassword(
        password,
        claimedAdminCredential.salt,
        claimedAdminCredential.hash
      );
    } else {
      res.status(409).json({
        error: 'Admin password has not been claimed yet. Complete first-run setup.',
      });
      return;
    }

    if (!authorized) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    const adminUser: SessionUser = {
      id: 'admin-root',
      name: 'Host Administrator',
      email: 'admin@basalthost.net',
      role: 'admin',
    };
    const token = signToken(adminUser);
    recordAudit('admin@basalthost.net', 'Admin signed in', 'Protected console unlocked');
    res.json({ token, user: adminUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // Public coupon catalog (returns active coupons for configurator display)
  app.get('/api/coupons', (_req: Request, res: Response) => {
    res.json({ coupons: couponsStore });
  });

  // Protected Admin Endpoints
  app.get('/api/admin/state', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      coupons: couponsStore,
      nodes: nodesStore,
      auditLog: auditStore,
    });
  });

  app.post('/api/admin/coupons', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const pct = Math.round(Number(req.body?.discountPercent));
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!/^[A-Z0-9]{3,16}$/.test(rawCode)) {
      res.status(400).json({ error: 'Coupon code must be 3–16 alphanumeric characters.' });
      return;
    }
    if (couponsStore[rawCode]) {
      res.status(409).json({ error: `Coupon code "${rawCode}" already exists.` });
      return;
    }
    if (Number.isNaN(pct) || pct < 5 || pct > 100) {
      res.status(400).json({ error: 'Discount percentage must be between 5% and 100%.' });
      return;
    }

    const created: PromoCoupon = {
      code: rawCode,
      discountPercent: pct,
      description: description || `${pct}% off compute allocation`,
      appliesToDedicatedIp: pct === 100,
      isActive: true,
      redemptions: 0,
    };
    couponsStore[rawCode] = created;
    recordAudit(
      req.user?.email ?? 'admin@basalthost.net',
      'Created promo coupon',
      `${created.code} (${created.discountPercent}% off)`
    );
    res.status(201).json({ created, coupons: couponsStore, auditLog: auditStore });
  });

  app.patch(
    '/api/admin/coupons/:code/toggle',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const code = String(req.params.code || '').trim().toUpperCase();
      const existing = couponsStore[code];
      if (!existing) {
        res.status(404).json({ error: 'Coupon not found.' });
        return;
      }
      existing.isActive = !existing.isActive;
      recordAudit(
        req.user?.email ?? 'admin@basalthost.net',
        existing.isActive ? 'Activated promo coupon' : 'Paused promo coupon',
        existing.code
      );
      res.json({ coupons: couponsStore, auditLog: auditStore });
    }
  );

  app.patch(
    '/api/admin/nodes/:id/maintenance',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const nodeId = String(req.params.id || '');
      const node = nodesStore.find((n) => n.id === nodeId);
      if (!node) {
        res.status(404).json({ error: 'Node not found.' });
        return;
      }
      node.status = node.status === 'online' ? 'maintenance' : 'online';
      recordAudit(
        req.user?.email ?? 'admin@basalthost.net',
        node.status === 'maintenance' ? 'Node set to maintenance' : 'Node restored online',
        node.hostname
      );
      res.json({ nodes: nodesStore, auditLog: auditStore });
    }
  );

  app.post('/api/admin/audit', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const target = typeof req.body?.target === 'string' ? req.body.target.trim() : '';
    if (!action || !target) {
      res.status(400).json({ error: 'Action and target are required.' });
      return;
    }
    recordAudit(req.user?.email ?? 'admin@basalthost.net', action.slice(0, 80), target.slice(0, 120));
    res.status(201).json({ auditLog: auditStore });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BasaltHost server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
