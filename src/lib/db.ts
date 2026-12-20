import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  AI_TOOLS_CATALOG,
  DEFAULT_PRONUNCIATION_RULES,
  PLANS_CATALOG,
} from './catalog';
import type {
  AccountState,
  CreditTransaction,
  JobRecord,
  PlanId,
  WorkspaceConfig,
} from './types';

export function getStorageDir(): string {
  const configured = process.env.STORAGE_DIR || './storage';
  const resolved = path.isAbsolute(configured)
    ? configured
    : path.join(process.cwd(), configured);
  fs.mkdirSync(resolved, { recursive: true });
  fs.mkdirSync(path.join(resolved, 'renders'), { recursive: true });
  fs.mkdirSync(path.join(resolved, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(resolved, 'uploads'), { recursive: true });
  return resolved;
}

const DEFAULT_CONFIG: WorkspaceConfig = {
  defaultVoiceId: 'auto',
  defaultBgmId: 'auto',
  bgmVolume: 0.25,
  defaultSfxLevel: 'normal',
  systemPrompt:
    'Viết phong cách bản tin ngắn hiện đại, mở đầu bằng câu hook gây tò mò trong 3 giây đầu, ngôn ngữ tự nhiên dễ nghe, kết bằng 1 câu hỏi gợi thảo luận.',
  pronunciationRules: DEFAULT_PRONUNCIATION_RULES,
  enabledTools: AI_TOOLS_CATALOG.filter((t) => t.defaultEnabled).map((t) => t.id),
  brandKit: {
    channelName: 'TIN NHANH AI',
    accentColor: '#38bdf8',
    hookLayout: 'breaking_news',
    footerEdge: 'straight',
    footerSurface: 'glass',
    showCornerWatermark: true,
  },
  dailyAutoVideo: {
    enabled: false,
    topic: 'breaking',
    hourLocal: 7,
  },
  apiKeys: {},
  uiLang: 'vi',
};

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  const dbPath = path.join(getStorageDir(), 'ainius.db');
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      status TEXT NOT NULL,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS kv_store (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS credit_ledger (
      id TEXT PRIMARY KEY,
      delta INTEGER NOT NULL,
      reason TEXT NOT NULL,
      job_id TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Seed default workspace config
  const existingCfg = db
    .prepare('SELECT value FROM kv_store WHERE key = ?')
    .get('workspace_config') as { value: string } | undefined;
  if (!existingCfg) {
    db.prepare('INSERT INTO kv_store (key, value) VALUES (?, ?)').run(
      'workspace_config',
      JSON.stringify(DEFAULT_CONFIG),
    );
  }

  // Seed default account
  const existingAcc = db
    .prepare('SELECT value FROM kv_store WHERE key = ?')
    .get('account_state') as { value: string } | undefined;
  if (!existingAcc) {
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 86400 * 1000);
    const offerEnds = new Date(now.getTime() + 12 * 3600 * 1000);
    const initialAccount = {
      plan: 'free' as PlanId,
      credits: 10,
      planExpiresAt: expires.toISOString(),
      firstPurchaseOfferEndsAt: offerEnds.toISOString(),
    };
    db.prepare('INSERT INTO kv_store (key, value) VALUES (?, ?)').run(
      'account_state',
      JSON.stringify(initialAccount),
    );
    db.prepare(
      'INSERT INTO credit_ledger (id, delta, reason, job_id, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(
      'tx_welcome',
      10,
      'Tín dụng chào mừng tài khoản mới',
      null,
      now.toISOString(),
    );
  }

  dbInstance = db;
  return db;
}

export function getWorkspaceConfig(): WorkspaceConfig {
  const db = getDb();
  const row = db
    .prepare('SELECT value FROM kv_store WHERE key = ?')
    .get('workspace_config') as { value: string } | undefined;
  if (!row) return DEFAULT_CONFIG;
  try {
    const parsed = JSON.parse(row.value) as Partial<WorkspaceConfig>;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      brandKit: { ...DEFAULT_CONFIG.brandKit, ...(parsed.brandKit || {}) },
      dailyAutoVideo: {
        ...DEFAULT_CONFIG.dailyAutoVideo,
        ...(parsed.dailyAutoVideo || {}),
      },
      apiKeys: { ...DEFAULT_CONFIG.apiKeys, ...(parsed.apiKeys || {}) },
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveWorkspaceConfig(patch: Partial<WorkspaceConfig>): WorkspaceConfig {
  const current = getWorkspaceConfig();
  const next: WorkspaceConfig = {
    ...current,
    ...patch,
    brandKit: patch.brandKit
      ? { ...current.brandKit, ...patch.brandKit }
      : current.brandKit,
    dailyAutoVideo: patch.dailyAutoVideo
      ? { ...current.dailyAutoVideo, ...patch.dailyAutoVideo }
      : current.dailyAutoVideo,
    apiKeys: patch.apiKeys
      ? { ...current.apiKeys, ...patch.apiKeys }
      : current.apiKeys,
  };
  const db = getDb();
  db.prepare(
    'INSERT INTO kv_store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run('workspace_config', JSON.stringify(next));
  return next;
}

export function getAccountState(): AccountState {
  const db = getDb();
  const row = db
    .prepare('SELECT value FROM kv_store WHERE key = ?')
    .get('account_state') as { value: string } | undefined;
  const base = row
    ? (JSON.parse(row.value) as Omit<AccountState, 'transactions'>)
    : {
        plan: 'free' as PlanId,
        credits: 10,
        planExpiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
        firstPurchaseOfferEndsAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      };

  const txRows = db
    .prepare(
      'SELECT id, delta, reason, job_id, created_at FROM credit_ledger ORDER BY created_at DESC LIMIT 50',
    )
    .all() as Array<{
    id: string;
    delta: number;
    reason: string;
    job_id: string | null;
    created_at: string;
  }>;

  const transactions: CreditTransaction[] = txRows.map((r) => ({
    id: r.id,
    delta: r.delta,
    reason: r.reason,
    jobId: r.job_id || undefined,
    createdAt: r.created_at,
  }));

  return { ...base, transactions };
}

export function adjustCredits(delta: number, reason: string, jobId?: string): AccountState {
  const db = getDb();
  const current = getAccountState();
  const nextCredits = Math.max(0, current.credits + delta);
  const updatedBase = {
    plan: current.plan,
    credits: nextCredits,
    planExpiresAt: current.planExpiresAt,
    firstPurchaseOfferEndsAt: current.firstPurchaseOfferEndsAt,
  };
  db.prepare(
    'INSERT INTO kv_store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run('account_state', JSON.stringify(updatedBase));

  const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  db.prepare(
    'INSERT INTO credit_ledger (id, delta, reason, job_id, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(txId, delta, reason, jobId || null, new Date().toISOString());

  return getAccountState();
}

export function upgradePlan(planId: PlanId, bonusApplied = true): AccountState {
  const plan = PLANS_CATALOG.find((p) => p.id === planId);
  if (!plan) throw new Error(`Unknown plan: ${planId}`);
  const db = getDb();
  const current = getAccountState();
  const grant = plan.credits + (bonusApplied ? plan.firstBonusCredits : 0);
  const expires = new Date(Date.now() + plan.durationDays * 86400 * 1000).toISOString();

  const updatedBase = {
    plan: plan.id,
    credits: current.credits + grant,
    planExpiresAt: expires,
    firstPurchaseOfferEndsAt: current.firstPurchaseOfferEndsAt,
  };
  db.prepare(
    'INSERT INTO kv_store (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run('account_state', JSON.stringify(updatedBase));

  const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  db.prepare(
    'INSERT INTO credit_ledger (id, delta, reason, job_id, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(
    txId,
    grant,
    `Nâng cấp gói ${plan.name}${bonusApplied && plan.firstBonusCredits ? ` (+${plan.firstBonusCredits} thưởng)` : ''}`,
    null,
    new Date().toISOString(),
  );

  // Retroactively mark jobs from past 7 days as watermark-free eligible
  if (!plan.watermark) {
    const sevenDaysAgo = Date.now() - 7 * 86400 * 1000;
    const allJobs = listJobs();
    for (const job of allJobs) {
      if (new Date(job.createdAt).getTime() >= sevenDaysAgo && job.storyboard) {
        job.watermarked = false;
        job.storyboard.watermarked = false;
        saveJob(job);
      }
    }
  }

  return getAccountState();
}

export function saveJob(job: JobRecord): JobRecord {
  const db = getDb();
  db.prepare(
    `INSERT INTO jobs (id, title, status, is_favorite, created_at, updated_at, data)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       status = excluded.status,
       is_favorite = excluded.is_favorite,
       updated_at = excluded.updated_at,
       data = excluded.data`,
  ).run(
    job.id,
    job.title,
    job.status,
    job.isFavorite ? 1 : 0,
    job.createdAt,
    job.updatedAt,
    JSON.stringify(job),
  );
  return job;
}

export function getJob(id: string): JobRecord | null {
  const db = getDb();
  const row = db
    .prepare('SELECT data FROM jobs WHERE id = ?')
    .get(id) as { data: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.data) as JobRecord;
  } catch {
    return null;
  }
}

export function listJobs(filters?: {
  q?: string;
  status?: string;
  favorite?: boolean;
  days?: number;
}): JobRecord[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT data FROM jobs ORDER BY created_at DESC LIMIT 200')
    .all() as Array<{ data: string }>;

  let jobs = rows
    .map((r) => {
      try {
        return JSON.parse(r.data) as JobRecord;
      } catch {
        return null;
      }
    })
    .filter((j): j is JobRecord => Boolean(j));

  if (filters?.status && filters.status !== 'all') {
    jobs = jobs.filter((j) => j.status === filters.status);
  }
  if (filters?.favorite) {
    jobs = jobs.filter((j) => j.isFavorite);
  }
  if (filters?.days && filters.days > 0) {
    const cutoff = Date.now() - filters.days * 86400 * 1000;
    jobs = jobs.filter((j) => new Date(j.createdAt).getTime() >= cutoff);
  }
  if (filters?.q && filters.q.trim()) {
    const q = filters.q.toLowerCase().trim();
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.config.rawInput.toLowerCase().includes(q) ||
        (j.config.sourceUrl || '').toLowerCase().includes(q),
    );
  }
  return jobs;
}

export function deleteJob(id: string): boolean {
  const db = getDb();
  const job = getJob(id);
  if (!job) return false;
  if (job.outputVideoPath && fs.existsSync(job.outputVideoPath)) {
    try {
      fs.unlinkSync(job.outputVideoPath);
    } catch {
      // ignore
    }
  }
  db.prepare('DELETE FROM jobs WHERE id = ?').run(id);
  return true;
}
