import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { TREN_WORKERS } from './moi-truong';

export type Row = Record<string, any>;
export interface Tx {
  q<T = Row>(text: string, params?: unknown[]): Promise<T[]>;
}
export interface Db extends Tx {
  tx<T>(fn: (t: Tx) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
}

/** Postgres nhúng, lưu trong thư mục `dir`. Bỏ trống `dir` để chạy trong bộ nhớ (dùng cho test). */
export async function openEmbedded(dir?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dir) await mkdir(dir, { recursive: true });
  const num = (v: string) => Number(v);
  const pg = new PGlite({ dataDir: dir, parsers: { 20: num, 1700: num } });
  await pg.waitReady;
  return {
    q: async (text, params) => (await pg.query(text, params as any[])).rows as any,
    tx: (fn) => pg.transaction((t) => fn({ q: async (s, p) => (await t.query(s, p as any[])).rows as any })) as any,
    exec: async (sql) => void (await pg.exec(sql)),
    close: () => pg.close(),
  };
}

export async function openServer(url: string): Promise<Db> {
  const { default: pg } = await import('pg');
  pg.types.setTypeParser(20, Number);
  pg.types.setTypeParser(1700, Number);
  const pool = new pg.Pool({ connectionString: url, max: 5 });
  return {
    q: async (text, params) => (await pool.query(text, params as any[])).rows,
    tx: async (fn) => {
      const c = await pool.connect();
      try {
        await c.query('begin');
        const r = await fn({ q: async (s, p) => (await c.query(s, p as any[])).rows as any });
        await c.query('commit');
        return r;
      } catch (e) {
        await c.query('rollback');
        throw e;
      } finally {
        c.release();
      }
    },
    exec: async (sql) => void (await pool.query(sql)),
    close: () => pool.end(),
  };
}

/** Trên Workers, kết nối không dùng lại được giữa các yêu cầu. Mỗi lần gọi mở một kết nối tới Hyperdrive, nơi giữ sẵn kết nối tới Supabase. */
async function openWorkers(): Promise<Db> {
  const [{ default: pg }, { getCloudflareContext }] = await Promise.all([import('pg'), import('@opennextjs/cloudflare')]);
  pg.types.setTypeParser(20, Number);
  pg.types.setTypeParser(1700, Number);
  const noi = async <T>(fn: (c: InstanceType<typeof pg.Client>) => Promise<T>) => {
    const env = (await getCloudflareContext({ async: true })).env as { HYPERDRIVE?: { connectionString: string } };
    if (!env.HYPERDRIVE) throw new Error('Thiếu HYPERDRIVE trong wrangler.jsonc.');
    const c = new pg.Client({ connectionString: env.HYPERDRIVE.connectionString });
    // Socket của Workers báo lỗi "đã đóng" sau khi end() xong. Lỗi lúc đang hỏi dữ liệu vẫn trả về qua chính câu hỏi đó.
    c.on('error', () => {});
    (c as unknown as { connection: NodeJS.EventEmitter }).connection.on('error', () => {});
    await c.connect();
    try { return await fn(c); } finally { await c.end(); }
  };
  return {
    q: (text, params) => noi(async (c) => (await c.query(text, params as any[])).rows as any),
    tx: (fn) => noi(async (c) => {
      await c.query('begin');
      try {
        const r = await fn({ q: async (s, p) => (await c.query(s, p as any[])).rows as any });
        await c.query('commit');
        return r;
      } catch (e) {
        await c.query('rollback');
        throw e;
      }
    }),
    exec: (sql) => noi(async (c) => void (await c.query(sql))),
    close: async () => {},
  };
}

export async function migrate(db: Db, dir = path.join(/*turbopackIgnore: true*/ process.cwd(), 'db/migrations')) {
  await db.exec('create table if not exists schema_migrations (name text primary key, at timestamptz not null default now()); alter table schema_migrations enable row level security');
  const done = new Set((await db.q<{ name: string }>('select name from schema_migrations')).map((r) => r.name));
  for (const f of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    const sql = await readFile(path.join(dir, f), 'utf8');
    await db.exec(`begin;\n${sql}\n;insert into schema_migrations (name) values ('${f.replace(/'/g, "''")}');\ncommit;`);
  }
}

const g = globalThis as unknown as { __pyvyDb?: Promise<Db> };
/** Có DATABASE_URL thì dùng máy chủ Postgres, không thì dùng Postgres nhúng trong .data/. Trên Cloudflare thì qua Hyperdrive, và bảng được tạo trước bằng `npm run di-tru`. */
export function getDb(): Promise<Db> {
  g.__pyvyDb ??= (async () => {
    if (TREN_WORKERS) return openWorkers();
    const url = process.env.DATABASE_URL;
    const db = url ? await openServer(url) : await openEmbedded(path.join(/*turbopackIgnore: true*/ process.cwd(), '.data', 'pg'));
    await migrate(db);
    return db;
  })().catch((e) => {
    g.__pyvyDb = undefined;
    throw e;
  });
  return g.__pyvyDb;
}
