import fs from 'fs';
import path from 'path';
import type { DatabaseSchema, SafeUser, User } from './types';
import { buildSeedData } from './seed';
import { TEMPLATES } from './templates';

const DATA_DIR = path.resolve(process.cwd(), process.env.DATA_DIR || './data');
const DB_FILE = path.join(DATA_DIR, 'devzard.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

let cachedDb: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function loadDbFromDisk(): DatabaseSchema {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = buildSeedData();
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(seeded, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
    cachedDb = seeded;
    return seeded;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  const parsed = JSON.parse(raw) as DatabaseSchema;
  // Backfill any newly added collections gracefully
  parsed.users = parsed.users || [];
  parsed.sessions = parsed.sessions || [];
  parsed.stores = parsed.stores || [];
  parsed.products = parsed.products || [];
  parsed.orders = parsed.orders || [];
  parsed.bookmarks = parsed.bookmarks || [];
  parsed.likes = parsed.likes || [];
  parsed.ads = parsed.ads || [];
  parsed.templates =
    Array.isArray(parsed.templates) && parsed.templates.length > 0
      ? parsed.templates
      : TEMPLATES.map((t) => ({ ...t }));

  // Auto-migrate removed templates (bewelz, techgrid) and ensure flagship 'dijla' exists
  const hadRemoved = parsed.templates.some((t) => t.id === 'bewelz' || t.id === 'techgrid');
  if (hadRemoved) {
    parsed.templates = parsed.templates.filter((t) => t.id !== 'bewelz' && t.id !== 'techgrid');
  }
  const dijlaSeed = TEMPLATES.find((t) => t.id === 'dijla');
  if (dijlaSeed && !parsed.templates.some((t) => t.id === 'dijla')) {
    parsed.templates.unshift({ ...dijlaSeed });
  }
  // Ensure every built-in template (Noir Atelier + the Atelier family) exists on existing installs
  let addedTemplates = false;
  for (const seed of TEMPLATES) {
    if (!parsed.templates.some((t) => t.id === seed.id)) {
      parsed.templates.push({ ...seed });
      addedTemplates = true;
    }
  }
  for (const st of parsed.stores) {
    if (st.template === 'bewelz' || st.template === 'techgrid') {
      st.template = 'dijla';
    }
  }
  // Ensure existing DB doesn't break if template list ended up empty
  if (parsed.templates.length === 0) {
    parsed.templates = TEMPLATES.map((t) => ({ ...t }));
  }

  // Persist template migration once so API reads stay aligned immediately
  if (hadRemoved || addedTemplates) {
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.migrate.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  cachedDb = parsed;
  return parsed;
}

export function readDb(): DatabaseSchema {
  // Always reload from disk if file exists so multiple workers/hot-reload stay consistent
  if (cachedDb && process.env.NODE_ENV === 'production') {
    return cachedDb;
  }
  return loadDbFromDisk();
}

export async function mutateDb<T>(fn: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = loadDbFromDisk();
    result = await fn(db);
    ensureDirs();
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
    cachedDb = db;
  };

  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    authProvider: user.authProvider,
    avatarUrl: user.avatarUrl || '',
    bio: user.bio || '',
    role: user.role,
    isMerchant: Boolean(user.isMerchant),
    isSuspended: Boolean(user.isSuspended),
    preferredTheme: user.preferredTheme || 'white',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
