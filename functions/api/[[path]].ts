/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Cloudflare Pages Functions API Router (/api/*) backed by Cloudflare D1 (env.DB).
 * Enables full multi-user / cross-device persistence on *.pages.dev deployments.
 */

import { DEFAULT_CAPSULES, DEFAULT_HIDDEN_SPOTS } from '../../src/data/seedData';
import type {
  AnalyticsSummary,
  HiddenSpot,
  MagnetCapsule,
  VisitorPassportProfile,
} from '../../src/types';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<{ success: boolean; meta?: unknown; results?: T[] }>;
  all<T = Record<string, unknown>>(): Promise<{ success: boolean; results: T[] }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<T[]>;
}

interface Env {
  DB?: D1Database;
  [key: string]: unknown;
}

function isD1Database(val: unknown): val is D1Database {
  return (
    Boolean(val) &&
    typeof val === 'object' &&
    typeof (val as D1Database).prepare === 'function' &&
    typeof (val as D1Database).batch === 'function'
  );
}

function resolveD1Database(env: Env): { db: D1Database | null; bindingName: string | null } {
  const preferredKeys = ['DB', 'db', 'ANIDA_DB', 'anida_db', 'DATABASE', 'D1'];
  for (const key of preferredKeys) {
    const candidate = env?.[key];
    if (isD1Database(candidate)) {
      return { db: candidate, bindingName: key };
    }
  }
  if (env && typeof env === 'object') {
    for (const [key, val] of Object.entries(env)) {
      if (key.toUpperCase() === 'ASSETS') continue;
      if (isD1Database(val)) {
        return { db: val, bindingName: key };
      }
    }
  }
  return { db: null, bindingName: null };
}

interface PagesContext {
  request: Request;
  env: Env;
  params: { path?: string | string[] };
}

const DEFAULT_CATEGORIES = [
  {
    label: 'Mirador',
    category: 'Mirador secreto',
    bestTime: 'Atardecer (18:30 – 20:15)',
    photoTip: 'Aprovecha tomas horizontales con el horizonte despejado al ocaso.',
  },
  {
    label: 'Playa / Caleta',
    category: 'Caleta tradicional',
    bestTime: 'Mañana o atardecer',
    photoTip: 'Captura la espuma del mar contrastando con rocas o botes.',
  },
  {
    label: 'Bosque / Sendero',
    category: 'Bosque y senderos',
    bestTime: 'Media tarde (16:00 – 18:00)',
    photoTip: 'Encuadra en vertical siguiendo la fuga natural de los árboles.',
  },
  {
    label: 'Patrimonio',
    category: 'Patrimonio histórico',
    bestTime: 'Luz suave de media mañana',
    photoTip: 'Destaca detalles arquitectónicos, madera, tejas o adobe.',
  },
  {
    label: 'Humedal',
    category: 'Avifauna y espejos de agua',
    bestTime: 'Amanecer (07:30 – 09:30)',
    photoTip: 'Busca reflejos en el agua quieta a primera hora del día.',
  },
  {
    label: 'Artesanía',
    category: 'Tradición y artesanía',
    bestTime: 'Todo el día',
    photoTip: 'Primer plano a texturas, piezas y taller local.',
  },
];

const CHILE_CITY_COORDS: Record<
  string,
  { city: string; region: string; country: string; lat: number; lng: number }
> = {
  santiago: { city: 'Santiago (RM)', region: 'Región Metropolitana', country: 'Chile', lat: -33.4489, lng: -70.6693 },
  providencia: { city: 'Providencia, Santiago', region: 'Región Metropolitana', country: 'Chile', lat: -33.4288, lng: -70.611 },
  las_condes: { city: 'Las Condes, Santiago', region: 'Región Metropolitana', country: 'Chile', lat: -33.4103, lng: -70.5672 },
  vina: { city: 'Viña del Mar', region: 'Valparaíso', country: 'Chile', lat: -33.0153, lng: -71.55 },
  valparaiso: { city: 'Valparaíso', region: 'Valparaíso', country: 'Chile', lat: -33.0472, lng: -71.6127 },
  rancagua: { city: 'Rancagua', region: "O'Higgins", country: 'Chile', lat: -34.1708, lng: -70.7444 },
  san_fernando: { city: 'San Fernando', region: "O'Higgins", country: 'Chile', lat: -34.5844, lng: -70.9889 },
  concepcion: { city: 'Concepción', region: 'Biobío', country: 'Chile', lat: -36.8201, lng: -73.0444 },
  talca: { city: 'Talca', region: 'Maule', country: 'Chile', lat: -35.4264, lng: -71.6554 },
  la_serena: { city: 'La Serena', region: 'Coquimbo', country: 'Chile', lat: -29.9027, lng: -71.2519 },
  temuco: { city: 'Temuco', region: 'La Araucanía', country: 'Chile', lat: -38.7359, lng: -72.5904 },
  puerto_varas: { city: 'Puerto Varas', region: 'Los Lagos', country: 'Chile', lat: -41.3167, lng: -72.9833 },
  pichilemu: { city: 'Pichilemu', region: "O'Higgins", country: 'Chile', lat: -34.3853, lng: -72.005 },
  mendoza: { city: 'Mendoza', region: 'Mendoza', country: 'Argentina', lat: -32.8895, lng: -68.8458 },
};

const OPEN_DATA_HEADERS = {
  'User-Agent': 'ANIDA-Recuerdos-NFC/1.0 (+https://anida.cl)',
  'Accept-Language': 'es-CL,es;q=0.9',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function normalizeToken(val: string): string {
  return val
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function resolveCityEntry(cityInput?: string) {
  if (!cityInput) return null;
  const norm = normalizeToken(cityInput);
  for (const [key, val] of Object.entries(CHILE_CITY_COORDS)) {
    if (norm.includes(key.replace('_', ' ')) || norm.includes(normalizeToken(val.city))) {
      return val;
    }
  }
  return null;
}

function computeDistanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

const verifiedDbs = new WeakSet<object>();
const initDbPromises = new WeakMap<object, Promise<{ ok: boolean; error?: string }>>();

interface PragmaColInfo {
  cid: number;
  name: string;
  type: string;
  notnull: number;
  dflt_value: string | null;
  pk: number;
}

interface TableMigrationSpec {
  table: string;
  columns: string[];
  createSql: (tableName: string) => string;
  selectExprs: (existing: Set<string>) => string[];
  indexSqls: string[];
}

function buildDataJsonSelectExpr(existing: Set<string>): string {
  const hasDataJson = existing.has('data_json');
  const hasLegacyData = existing.has('data');
  if (hasDataJson && hasLegacyData) {
    return `CASE
      WHEN TRIM(COALESCE(data_json, '')) NOT IN ('', '{}', 'null') THEN data_json
      WHEN TRIM(COALESCE(data, '')) NOT IN ('', '{}', 'null') THEN data
      ELSE '{}'
    END`;
  }
  if (hasDataJson) {
    return `COALESCE(NULLIF(TRIM(data_json), ''), '{}')`;
  }
  if (hasLegacyData) {
    return `COALESCE(NULLIF(TRIM(data), ''), '{}')`;
  }
  return `'{}'`;
}

// Child / independent tables first, capsules last so legacy foreign keys never block table rebuilds
const TABLE_MIGRATION_SPECS: TableMigrationSpec[] = [
  {
    table: 'hidden_spots',
    columns: ['id', 'capsule_id', 'name', 'category', 'has_mini_site', 'data_json', 'updated_at'],
    createSql: (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      id TEXT PRIMARY KEY,
      capsule_id TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      has_mini_site INTEGER NOT NULL DEFAULT 0,
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT ''
    )`,
    selectExprs: (ex) => [
      ex.has('id') ? 'id' : `''`,
      ex.has('capsule_id') ? `COALESCE(capsule_id, '')` : `''`,
      ex.has('name') ? `COALESCE(name, '')` : `''`,
      ex.has('category') ? `COALESCE(category, '')` : `''`,
      ex.has('has_mini_site') ? `COALESCE(has_mini_site, 0)` : `0`,
      buildDataJsonSelectExpr(ex),
      ex.has('updated_at') ? `COALESCE(updated_at, '')` : `''`,
    ],
    indexSqls: [
      `CREATE INDEX IF NOT EXISTS idx_hidden_spots_capsule ON hidden_spots (capsule_id)`,
    ],
  },
  {
    table: 'guide_visitors',
    columns: ['visitor_id', 'email', 'visitor_type', 'capsule_id', 'data_json', 'updated_at'],
    createSql: (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      visitor_id TEXT PRIMARY KEY,
      email TEXT NOT NULL DEFAULT '',
      visitor_type TEXT NOT NULL DEFAULT 'guia_visitante',
      capsule_id TEXT NOT NULL DEFAULT '',
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT ''
    )`,
    selectExprs: (ex) => [
      ex.has('visitor_id') ? 'visitor_id' : ex.has('id') ? 'id' : `''`,
      ex.has('email') ? `COALESCE(email, '')` : `''`,
      ex.has('visitor_type') ? `COALESCE(visitor_type, 'guia_visitante')` : `'guia_visitante'`,
      ex.has('capsule_id') ? `COALESCE(capsule_id, '')` : `''`,
      buildDataJsonSelectExpr(ex),
      ex.has('updated_at') ? `COALESCE(updated_at, '')` : `''`,
    ],
    indexSqls: [
      `CREATE INDEX IF NOT EXISTS idx_guide_visitors_capsule ON guide_visitors (capsule_id)`,
      `CREATE INDEX IF NOT EXISTS idx_guide_visitors_email ON guide_visitors (email)`,
    ],
  },
  {
    table: 'spot_categories',
    columns: ['category', 'label', 'best_time', 'photo_tip', 'sort_order'],
    createSql: (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      category TEXT PRIMARY KEY,
      label TEXT NOT NULL DEFAULT '',
      best_time TEXT NOT NULL DEFAULT '',
      photo_tip TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    selectExprs: (ex) => [
      ex.has('category') ? 'category' : ex.has('id') ? 'id' : `''`,
      ex.has('label') ? `COALESCE(label, '')` : `''`,
      ex.has('best_time') ? `COALESCE(best_time, '')` : `''`,
      ex.has('photo_tip') ? `COALESCE(photo_tip, '')` : `''`,
      ex.has('sort_order') ? `COALESCE(sort_order, 0)` : `0`,
    ],
    indexSqls: [],
  },
  {
    table: 'analytics_state',
    columns: ['id', 'data_json', 'updated_at'],
    createSql: (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      id TEXT PRIMARY KEY,
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT ''
    )`,
    selectExprs: (ex) => [
      ex.has('id') ? 'id' : `'main'`,
      buildDataJsonSelectExpr(ex),
      ex.has('updated_at') ? `COALESCE(updated_at, '')` : `''`,
    ],
    indexSqls: [],
  },
  {
    table: 'capsules',
    columns: ['id', 'mode', 'code', 'title', 'location_name', 'data_json', 'updated_at'],
    createSql: (t) => `CREATE TABLE IF NOT EXISTS ${t} (
      id TEXT PRIMARY KEY,
      mode TEXT NOT NULL DEFAULT 'turismo',
      code TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      location_name TEXT NOT NULL DEFAULT '',
      data_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL DEFAULT ''
    )`,
    selectExprs: (ex) => [
      ex.has('id') ? 'id' : `''`,
      ex.has('mode') ? `COALESCE(mode, 'turismo')` : `'turismo'`,
      ex.has('code') ? `COALESCE(code, '')` : `''`,
      ex.has('title') ? `COALESCE(title, '')` : `''`,
      ex.has('location_name') ? `COALESCE(location_name, '')` : `''`,
      buildDataJsonSelectExpr(ex),
      ex.has('updated_at') ? `COALESCE(updated_at, '')` : `''`,
    ],
    indexSqls: [],
  },
];

async function reconcileTableSchema(db: D1Database, spec: TableMigrationSpec): Promise<void> {
  const info = await db.prepare(`PRAGMA table_info(${spec.table})`).all<PragmaColInfo>();
  const cols = info.results || [];

  if (cols.length === 0) {
    await db.prepare(spec.createSql(spec.table)).run();
    for (const idxSql of spec.indexSqls) {
      await db.prepare(idxSql).run();
    }
    return;
  }

  const existingNames = new Set(cols.map((c) => c.name));
  const expectedSet = new Set(spec.columns);

  const hasMissingExpected = spec.columns.some((col) => !existingNames.has(col));
  const hasLegacyOrRogueCol = cols.some(
    (c) =>
      !expectedSet.has(c.name) &&
      (c.name === 'data' || (c.notnull === 1 && (c.dflt_value === null || c.dflt_value === '')))
  );

  if (hasMissingExpected || hasLegacyOrRogueCol) {
    const tmpTable = `${spec.table}__v2mig`;
    await db.prepare(`DROP TABLE IF EXISTS ${tmpTable}`).run();
    await db.prepare(spec.createSql(tmpTable)).run();
    const copySql = `INSERT OR IGNORE INTO ${tmpTable} (${spec.columns.join(', ')})
      SELECT ${spec.selectExprs(existingNames).join(', ')} FROM ${spec.table}`;
    await db.prepare(copySql).run();
    await db.prepare(`DROP TABLE ${spec.table}`).run();
    await db.prepare(`ALTER TABLE ${tmpTable} RENAME TO ${spec.table}`).run();
  }

  for (const idxSql of spec.indexSqls) {
    await db.prepare(idxSql).run();
  }
}

async function backfillMigratedMetadata(db: D1Database): Promise<void> {
  try {
    const { results: capRows } = await db
      .prepare(`SELECT id, code, title, location_name, data_json FROM capsules`)
      .all<{ id: string; code: string; title: string; location_name: string; data_json: string }>();
    for (const row of capRows || []) {
      let parsed: MagnetCapsule | null = null;
      try {
        parsed = JSON.parse(row.data_json) as MagnetCapsule;
      } catch {
        parsed = null;
      }
      if (!parsed || !parsed.id || !parsed.locationName) {
        await db.prepare(`DELETE FROM capsules WHERE id = ?`).bind(row.id).run().catch(() => {});
        continue;
      }
      if (!row.code || !row.title || !row.location_name) {
        await db
          .prepare(`UPDATE capsules SET mode = ?, code = ?, title = ?, location_name = ? WHERE id = ?`)
          .bind(
            parsed.mode || 'turismo',
            parsed.code || parsed.id.toUpperCase(),
            parsed.title || parsed.locationName,
            parsed.locationName,
            row.id
          )
          .run()
          .catch(() => {});
      }
    }
  } catch {
    // ignore optional backfill issues
  }

  try {
    const { results: spotRows } = await db
      .prepare(`SELECT id, capsule_id, name, category, data_json FROM hidden_spots`)
      .all<{ id: string; capsule_id: string; name: string; category: string; data_json: string }>();
    for (const row of spotRows || []) {
      let parsed: HiddenSpot | null = null;
      try {
        parsed = JSON.parse(row.data_json) as HiddenSpot;
      } catch {
        parsed = null;
      }
      if (!parsed || !parsed.id || !parsed.name || !parsed.capsuleId) {
        await db.prepare(`DELETE FROM hidden_spots WHERE id = ?`).bind(row.id).run().catch(() => {});
        continue;
      }
      if (!row.capsule_id || !row.name || !row.category) {
        await db
          .prepare(
            `UPDATE hidden_spots SET capsule_id = ?, name = ?, category = ?, has_mini_site = ? WHERE id = ?`
          )
          .bind(
            parsed.capsuleId,
            parsed.name,
            parsed.category || 'Rincón oculto',
            parsed.hasMiniSite ? 1 : 0,
            row.id
          )
          .run()
          .catch(() => {});
      }
    }
  } catch {
    // ignore optional backfill issues
  }

  try {
    const { results: visRows } = await db
      .prepare(`SELECT visitor_id, email, visitor_type, capsule_id, data_json FROM guide_visitors`)
      .all<{
        visitor_id: string;
        email: string;
        visitor_type: string;
        capsule_id: string;
        data_json: string;
      }>();
    for (const row of visRows || []) {
      let parsed: VisitorPassportProfile | null = null;
      try {
        parsed = JSON.parse(row.data_json) as VisitorPassportProfile;
      } catch {
        parsed = null;
      }
      if (!parsed || !parsed.visitorId || !parsed.name) {
        await db
          .prepare(`DELETE FROM guide_visitors WHERE visitor_id = ?`)
          .bind(row.visitor_id)
          .run()
          .catch(() => {});
        continue;
      }
      if (!row.capsule_id) {
        await db
          .prepare(
            `UPDATE guide_visitors SET email = ?, visitor_type = ?, capsule_id = ? WHERE visitor_id = ?`
          )
          .bind(
            parsed.email || '',
            parsed.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante',
            parsed.capsuleId || 'pichilemu-042',
            row.visitor_id
          )
          .run()
          .catch(() => {});
      }
    }
  } catch {
    // ignore optional backfill issues
  }
}

async function ensureSchemaAndSeed(db: D1Database): Promise<{ ok: boolean; error?: string }> {
  if (verifiedDbs.has(db)) return { ok: true };

  const existingPromise = initDbPromises.get(db);
  if (existingPromise) {
    return existingPromise;
  }

  const runInit = (async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      let hasSeededV1 = false;
      let hasSchemaV2Clean = false;
      let hasSeededV2Defaults = false;

      // Fast path: 1 single D1 query on cold isolate when schema_v2_clean & seeds already exist
      try {
        const { results: flagRows } = await db
          .prepare(
            `SELECT key, value FROM meta_flags WHERE key IN ('seeded_v1', 'schema_v2_clean', 'seeded_v2_defaults')`
          )
          .all<{ key: string; value: string }>();
        for (const r of flagRows || []) {
          if (r.key === 'seeded_v1' && r.value) hasSeededV1 = true;
          if (r.key === 'schema_v2_clean' && r.value) hasSchemaV2Clean = true;
          if (r.key === 'seeded_v2_defaults' && r.value) hasSeededV2Defaults = true;
        }
        if (hasSeededV1 && hasSchemaV2Clean && hasSeededV2Defaults) {
          verifiedDbs.add(db);
          return { ok: true };
        }
      } catch {
        // Table meta_flags does not exist yet — create schema below
      }

      await db
        .prepare(`CREATE TABLE IF NOT EXISTS meta_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL)`)
        .run();

      if (!hasSchemaV2Clean) {
        for (const spec of TABLE_MIGRATION_SPECS) {
          await reconcileTableSchema(db, spec);
        }
        await backfillMigratedMetadata(db);
      }

      const seededAfterCreate = hasSeededV1
        ? { value: '1' }
        : await db
            .prepare(`SELECT value FROM meta_flags WHERE key = 'seeded_v1'`)
            .first<{ value: string }>()
            .catch(() => null);

      const nowIso = new Date().toISOString();

      // Insert missing default seed records safely with INSERT OR IGNORE (preserves RURALTRUCK and custom edits)
      if (!seededAfterCreate || !hasSeededV2Defaults) {
        const seedStatements: D1PreparedStatement[] = [];
        for (const cap of DEFAULT_CAPSULES) {
          seedStatements.push(
            db
              .prepare(
                `INSERT OR IGNORE INTO capsules (id, mode, code, title, location_name, data_json, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                cap.id,
                cap.mode,
                cap.code,
                cap.title,
                cap.locationName,
                JSON.stringify(cap),
                nowIso
              )
          );
        }
        for (const sp of DEFAULT_HIDDEN_SPOTS) {
          seedStatements.push(
            db
              .prepare(
                `INSERT OR IGNORE INTO hidden_spots (id, capsule_id, name, category, has_mini_site, data_json, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                sp.id,
                sp.capsuleId,
                sp.name,
                sp.category,
                sp.hasMiniSite ? 1 : 0,
                JSON.stringify(sp),
                nowIso
              )
          );
        }
        for (let idx = 0; idx < DEFAULT_CATEGORIES.length; idx++) {
          const c = DEFAULT_CATEGORIES[idx];
          seedStatements.push(
            db
              .prepare(
                `INSERT OR IGNORE INTO spot_categories (category, label, best_time, photo_tip, sort_order)
                 VALUES (?, ?, ?, ?, ?)`
              )
              .bind(c.category, c.label, c.bestTime, c.photoTip, idx)
          );
        }
        seedStatements.push(
          db
            .prepare(`INSERT OR REPLACE INTO meta_flags (key, value) VALUES ('seeded_v1', ?)`)
            .bind(nowIso),
          db
            .prepare(`INSERT OR REPLACE INTO meta_flags (key, value) VALUES ('seeded_v2_defaults', ?)`)
            .bind(nowIso)
        );
        // Chunk seed statements into small batches of 5 to respect D1 limits
        for (let i = 0; i < seedStatements.length; i += 5) {
          const chunk = seedStatements.slice(i, i + 5);
          try {
            await db.batch(chunk);
          } catch {
            for (const stmt of chunk) {
              await stmt.run();
            }
          }
        }
      }

      if (!hasSchemaV2Clean) {
        await db
          .prepare(`INSERT OR REPLACE INTO meta_flags (key, value) VALUES ('schema_v2_clean', ?)`)
          .bind(nowIso)
          .run();
      }

      verifiedDbs.add(db);
      return { ok: true };
    } catch (err: any) {
      const msg = err?.message || String(err);
      console.error('ensureSchemaAndSeed error:', msg);
      return { ok: false, error: msg };
    } finally {
      initDbPromises.delete(db);
    }
  })();

  initDbPromises.set(db, runInit);
  return runInit;
}

async function getAllCapsules(db: D1Database): Promise<MagnetCapsule[]> {
  try {
    const { results } = await db
      .prepare(`SELECT data_json FROM capsules`)
      .all<{ data_json: string }>();
    if (!results || results.length === 0) return DEFAULT_CAPSULES;
    const parsed = results
      .map((r) => {
        try {
          const c = JSON.parse(r.data_json) as MagnetCapsule;
          if (!c || !c.id || !c.locationName) return null;
          return {
            ...c,
            memories: Array.isArray(c.memories) ? c.memories : [],
          };
        } catch {
          return null;
        }
      })
      .filter((c): c is MagnetCapsule => Boolean(c));
    return parsed.length > 0 ? parsed : DEFAULT_CAPSULES;
  } catch {
    return DEFAULT_CAPSULES;
  }
}

async function getAllSpots(db: D1Database, capsuleId?: string): Promise<HiddenSpot[]> {
  try {
    const stmt = capsuleId
      ? db
          .prepare(`SELECT data_json FROM hidden_spots WHERE capsule_id = ?`)
          .bind(capsuleId)
      : db.prepare(`SELECT data_json FROM hidden_spots`);
    const { results } = await stmt.all<{ data_json: string }>();
    if (!results || results.length === 0) {
      return capsuleId
        ? DEFAULT_HIDDEN_SPOTS.filter((s) => s.capsuleId === capsuleId)
        : DEFAULT_HIDDEN_SPOTS;
    }
    const parsed = results
      .map((r) => {
        try {
          const s = JSON.parse(r.data_json) as HiddenSpot;
          if (!s || !s.id || !s.name || !s.capsuleId) return null;
          return {
            ...s,
            gps:
              s.gps && Number.isFinite(s.gps.lat) && Number.isFinite(s.gps.lng)
                ? s.gps
                : { lat: -34.39, lng: -72.01 },
          };
        } catch {
          return null;
        }
      })
      .filter((s): s is HiddenSpot => Boolean(s));
    return parsed.length > 0
      ? parsed
      : capsuleId
      ? DEFAULT_HIDDEN_SPOTS.filter((s) => s.capsuleId === capsuleId)
      : DEFAULT_HIDDEN_SPOTS;
  } catch {
    return capsuleId
      ? DEFAULT_HIDDEN_SPOTS.filter((s) => s.capsuleId === capsuleId)
      : DEFAULT_HIDDEN_SPOTS;
  }
}

async function getAllVisitors(db: D1Database): Promise<VisitorPassportProfile[]> {
  try {
    const { results } = await db
      .prepare(`SELECT data_json FROM guide_visitors ORDER BY updated_at DESC`)
      .all<{ data_json: string }>();
    return (results || [])
      .map((r) => {
        try {
          const v = JSON.parse(r.data_json) as VisitorPassportProfile;
          if (!v || !v.visitorId || !v.name) return null;
          return {
            ...v,
            visitorType:
              v.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante',
          } as VisitorPassportProfile;
        } catch {
          return null;
        }
      })
      .filter((v): v is VisitorPassportProfile => Boolean(v));
  } catch {
    return [];
  }
}

interface AnalyticsStateDoc {
  sectorStats: Record<
    string,
    { scans: number; clicks: number; uniqueVisitors: number; spotViews: number; shares: number }
  >;
  spotStats: Record<string, { views: number; memoriesCreated: number }>;
  magnetUnits: Array<{
    magnetUnitId: string;
    capsuleId: string;
    code: string;
    homeCity: string;
    homeRegion: string;
    homeCountry: string;
    homeGps: { lat: number; lng: number };
    source: 'gps' | 'manual' | 'estimated';
    scans: number;
    shares: number;
    lastActiveAt: string;
  }>;
  dailyTrend: Array<{
    date: string;
    label: string;
    scans: number;
    clicks: number;
    uploads: number;
    shares: number;
  }>;
  seenVisitors: Record<string, string[]>;
}

function createInitialAnalyticsState(): AnalyticsStateDoc {
  const now = new Date();
  const h = (hrs: number) => new Date(now.getTime() - hrs * 3600 * 1000).toISOString();
  const dailyTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    return {
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }),
      scans: [18, 24, 31, 27, 42, 56, 38][i] || 15,
      clicks: [12, 18, 22, 19, 34, 48, 31][i] || 10,
      uploads: [3, 5, 4, 6, 9, 11, 7][i] || 3,
      shares: [4, 7, 8, 6, 12, 16, 10][i] || 4,
    };
  });

  return {
    sectorStats: {
      'pichilemu-042': { scans: 214, clicks: 156, uniqueVisitors: 118, spotViews: 89, shares: 44 },
      'cahuil-022': { scans: 132, clicks: 84, uniqueVisitors: 79, spotViews: 61, shares: 29 },
      'ciruelos-015': { scans: 74, clicks: 41, uniqueVisitors: 46, spotViews: 28, shares: 16 },
      'panul-008': { scans: 58, clicks: 32, uniqueVisitors: 34, spotViews: 19, shares: 11 },
      '4medio-108': { scans: 89, clicks: 67, uniqueVisitors: 51, spotViews: 0, shares: 21 },
    },
    spotStats: {
      'spot-pich-acantilados': { views: 41, memoriesCreated: 12 },
      'spot-pich-cipreses': { views: 27, memoriesCreated: 8 },
      'spot-cah-caleta': { views: 38, memoriesCreated: 14 },
      'spot-cir-laguna': { views: 19, memoriesCreated: 5 },
      'spot-pan-greda': { views: 16, memoriesCreated: 6 },
    },
    magnetUnits: [
      {
        magnetUnitId: 'unit-pich-042-a',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042',
        homeCity: 'Santiago (RM)',
        homeRegion: 'Región Metropolitana',
        homeCountry: 'Chile',
        homeGps: { lat: -33.4489, lng: -70.6693 },
        source: 'gps',
        scans: 68,
        shares: 14,
        lastActiveAt: h(1.4),
      },
      {
        magnetUnitId: 'unit-pich-042-b',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042-B',
        homeCity: 'Viña del Mar',
        homeRegion: 'Valparaíso',
        homeCountry: 'Chile',
        homeGps: { lat: -33.0153, lng: -71.55 },
        source: 'manual',
        scans: 52,
        shares: 12,
        lastActiveAt: h(4),
      },
      {
        magnetUnitId: 'unit-cah-022-a',
        capsuleId: 'cahuil-022',
        code: 'CAH-022',
        homeCity: 'Providencia, Santiago',
        homeRegion: 'Región Metropolitana',
        homeCountry: 'Chile',
        homeGps: { lat: -33.4288, lng: -70.611 },
        source: 'gps',
        scans: 74,
        shares: 18,
        lastActiveAt: h(2.2),
      },
      {
        magnetUnitId: 'unit-cir-015-a',
        capsuleId: 'ciruelos-015',
        code: 'CIR-015',
        homeCity: 'San Fernando',
        homeRegion: "O'Higgins",
        homeCountry: 'Chile',
        homeGps: { lat: -34.5844, lng: -70.9889 },
        source: 'gps',
        scans: 44,
        shares: 9,
        lastActiveAt: h(6),
      },
    ],
    dailyTrend,
    seenVisitors: {},
  };
}

async function getAnalyticsState(db: D1Database): Promise<AnalyticsStateDoc> {
  const row = await db
    .prepare(`SELECT data_json FROM analytics_state WHERE id = 'main'`)
    .first<{ data_json: string }>();
  if (row?.data_json) {
    try {
      return JSON.parse(row.data_json) as AnalyticsStateDoc;
    } catch {
      // reset below
    }
  }
  const initial = createInitialAnalyticsState();
  await db
    .prepare(`INSERT OR REPLACE INTO analytics_state (id, data_json, updated_at) VALUES ('main', ?, ?)`)
    .bind(JSON.stringify(initial), new Date().toISOString())
    .run();
  return initial;
}

async function saveAnalyticsState(db: D1Database, state: AnalyticsStateDoc): Promise<void> {
  await db
    .prepare(`INSERT OR REPLACE INTO analytics_state (id, data_json, updated_at) VALUES ('main', ?, ?)`)
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

async function buildAnalyticsSummary(
  db: D1Database,
  filterCapsuleId?: string
): Promise<AnalyticsSummary> {
  const [allCapsules, allSpots, allVisitors, state] = await Promise.all([
    getAllCapsules(db),
    getAllSpots(db),
    getAllVisitors(db),
    getAnalyticsState(db),
  ]);

  const capsuleMap = new Map(allCapsules.map((c) => [c.id, c]));
  const targetCaps = allCapsules.filter((c) => !filterCapsuleId || c.id === filterCapsuleId);

  const sectorRows = targetCaps
    .map((cap) => {
      const stat = state.sectorStats[cap.id] || {
        scans: 0,
        clicks: 0,
        uniqueVisitors: 0,
        spotViews: 0,
        shares: 0,
      };
      const spotsForSector = allSpots.filter((s) => s.capsuleId === cap.id);
      const unitsForSector = state.magnetUnits.filter((u) => u.capsuleId === cap.id);
      const topUnit = [...unitsForSector].sort((a, b) => b.scans - a.scans)[0];
      const engagementBase = Math.max(stat.scans, 1);
      const engagementRate = Math.min(
        100,
        Math.round(
          ((stat.shares + stat.spotViews + (stat.clicks || 0) + cap.memories.length * 2) /
            engagementBase) *
            100
        )
      );

      return {
        capsuleId: cap.id,
        sectorName: cap.locationName,
        code: cap.code,
        scans: stat.scans,
        clicks: stat.clicks || 0,
        uniqueVisitors: stat.uniqueVisitors,
        memoriesCount: cap.memories.length,
        spotsCount: spotsForSector.length,
        spotVisits: stat.spotViews,
        shares: stat.shares,
        topOriginCity: topUnit?.homeCity || 'Santiago (RM)',
        engagementRate,
      };
    })
    .sort((a, b) => b.scans - a.scans);

  const filteredUnits = state.magnetUnits.filter(
    (u) => !filterCapsuleId || u.capsuleId === filterCapsuleId
  );

  const originMap: Record<
    string,
    {
      city: string;
      region: string;
      country: string;
      gps: { lat: number; lng: number };
      magnetsCount: number;
      scansCount: number;
      sectorCounts: Record<string, number>;
    }
  > = {};

  for (const unit of filteredUnits) {
    const key = unit.homeCity;
    if (!originMap[key]) {
      originMap[key] = {
        city: unit.homeCity,
        region: unit.homeRegion,
        country: unit.homeCountry,
        gps: unit.homeGps,
        magnetsCount: 0,
        scansCount: 0,
        sectorCounts: {},
      };
    }
    originMap[key].magnetsCount += 1;
    originMap[key].scansCount += unit.scans;
    const sectorName = capsuleMap.get(unit.capsuleId)?.locationName || unit.capsuleId;
    originMap[key].sectorCounts[sectorName] =
      (originMap[key].sectorCounts[sectorName] || 0) + unit.scans;
  }

  const totalOriginScans = Math.max(
    Object.values(originMap).reduce((sum, o) => sum + o.scansCount, 0),
    1
  );

  const origins = Object.values(originMap)
    .map((o) => {
      const topSectorEntry = Object.entries(o.sectorCounts).sort((a, b) => b[1] - a[1])[0];
      return {
        city: o.city,
        region: o.region,
        country: o.country,
        gps: o.gps,
        magnetsCount: o.magnetsCount,
        scansCount: o.scansCount,
        sharePercent: Math.round((o.scansCount / totalOriginScans) * 100),
        topSector: topSectorEntry?.[0] || 'Pichilemu',
      };
    })
    .sort((a, b) => b.scansCount - a.scansCount);

  const popularSpots = allSpots
    .filter((sp) => !filterCapsuleId || sp.capsuleId === filterCapsuleId)
    .map((sp) => {
      const stat = state.spotStats[sp.id] || { views: sp.checkinsCount || 0, memoriesCreated: 0 };
      const views = Math.max(stat.views, sp.checkinsCount || 0, stat.memoriesCreated);
      const conversionRate = views > 0 ? Math.round((stat.memoriesCreated / views) * 100) : 0;
      return {
        spotId: sp.id,
        capsuleId: sp.capsuleId,
        sectorName: capsuleMap.get(sp.capsuleId)?.locationName || sp.capsuleId,
        spotName: sp.name,
        category: sp.category,
        views,
        memoriesCreated: stat.memoriesCreated,
        conversionRate,
        gps: sp.gps,
      };
    })
    .sort((a, b) => b.views - a.views);

  const magnets = filteredUnits
    .map((u) => {
      const cap = capsuleMap.get(u.capsuleId);
      return {
        capsuleId: u.capsuleId,
        code: u.code,
        albumTitle: cap?.title || u.capsuleId,
        destinationSector: cap?.locationName || u.capsuleId,
        destinationGps: {
          lat: cap?.infographic?.latitude || -34.39,
          lng: cap?.infographic?.longitude || -72.01,
        },
        homeCity: u.homeCity,
        homeRegion: u.homeRegion,
        homeCountry: u.homeCountry,
        homeGps: u.homeGps,
        source: u.source,
        scans: u.scans,
        shares: u.shares,
        memoriesCount: cap?.memories?.length || 0,
        lastActiveAt: u.lastActiveAt,
      };
    })
    .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));

  const filteredVisitors = allVisitors.filter(
    (v) => !filterCapsuleId || v.capsuleId === filterCapsuleId
  );
  const guideOnlyVisitorsCount = filteredVisitors.filter(
    (v) => v.visitorType !== 'comprador_album'
  ).length;
  const albumBuyersCount = filteredVisitors.filter(
    (v) => v.visitorType === 'comprador_album'
  ).length;
  const totalGuideCheckins = filteredVisitors.reduce(
    (sum, v) => sum + (v.visitedSpotIds?.length || 0),
    0
  );

  const topSector = sectorRows[0];
  const topOrigin = origins[0];
  const topSpot = popularSpots[0];

  const insights = [
    topSector
      ? {
          title: 'Sector líder en atracción turística',
          sector: topSector.sectorName,
          metricLabel: `${topSector.scans} visualizaciones · ${topSector.clicks} clics`,
          recommendation: `${topSector.sectorName} concentra la mayor actividad territorial desde ${topSector.topOriginCity}.`,
        }
      : null,
    topOrigin
      ? {
          title: 'Principal mercado emisor de visitantes',
          sector: topOrigin.city,
          metricLabel: `${topOrigin.sharePercent}% de las aperturas`,
          recommendation: `La mayor densidad de imanes activos proviene de ${topOrigin.city}.`,
        }
      : null,
    topSpot
      ? {
          title: 'Rincón con mayor tracción',
          sector: topSpot.spotName,
          metricLabel: `${topSpot.views} visitas / vistas`,
          recommendation: `${topSpot.spotName} (${topSpot.sectorName}) lidera el interés en la ruta local.`,
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      totalScans: sectorRows.reduce((s, r) => s + r.scans, 0),
      totalClicks: sectorRows.reduce((s, r) => s + (r.clicks || 0), 0),
      uniqueVisitors: sectorRows.reduce((s, r) => s + r.uniqueVisitors, 0),
      trackedMagnets: magnets.length,
      totalMemories: sectorRows.reduce((s, r) => s + r.memoriesCount, 0),
      totalShares: sectorRows.reduce((s, r) => s + r.shares, 0),
      totalSpotViews: sectorRows.reduce((s, r) => s + r.spotVisits, 0),
      topOriginCity: topOrigin?.city || 'Santiago (RM)',
      topSector: topSector?.sectorName || 'Pichilemu',
      registeredVisitorsCount: filteredVisitors.length,
      guideOnlyVisitorsCount,
      albumBuyersCount,
      totalGuideCheckins,
    },
    sectors: sectorRows,
    origins,
    popularSpots,
    magnets,
    registeredVisitors: filteredVisitors,
    dailyTrend: state.dailyTrend,
    insights,
  };
}

async function enrichLocationOpenData(locationName: string, geographyContext: string) {
  const cleanName = locationName.trim();
  const q = geographyContext ? `${cleanName}, ${geographyContext}, Chile` : `${cleanName}, Chile`;
  const osmRes = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`,
    { headers: OPEN_DATA_HEADERS }
  );
  const results = osmRes.ok ? ((await osmRes.json()) as any[]) : [];
  const osm = results[0];
  if (!osm) return null;

  const lat = parseFloat(osm.lat);
  const lon = parseFloat(osm.lon);
  const resolvedName = osm.name || cleanName;
  let summary = `${resolvedName} es una localidad ubicada en ${osm.display_name || geographyContext || 'Chile'}.`;
  let recommendedCoverImage: string | null = null;
  const sources: Array<{ title: string; uri: string }> = [
    {
      title: `${resolvedName} — OpenStreetMap`,
      uri: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`,
    },
  ];

  try {
    const wikiRes = await fetch(
      `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(resolvedName)}`,
      { headers: OPEN_DATA_HEADERS }
    );
    if (wikiRes.ok) {
      const w = (await wikiRes.json()) as any;
      if (w.extract) summary = w.extract;
      if (w.thumbnail?.source) recommendedCoverImage = w.thumbnail.source;
      if (w.content_urls?.desktop?.page) {
        sources.unshift({
          title: `${w.title || resolvedName} — Wikipedia`,
          uri: w.content_urls.desktop.page,
        });
      }
    }
  } catch {
    // optional wiki
  }

  return {
    cleanLocationName: resolvedName,
    fullGeography: osm.display_name || geographyContext,
    title: resolvedName,
    subtitle: `ANIDA Recuerdos · ${resolvedName}`,
    summary,
    history: `${resolvedName} forma parte del patrimonio cultural y turístico del territorio.`,
    heritageAndTraditions: `Entorno local y puntos destacados de ${resolvedName}.`,
    highlights: [
      {
        label: resolvedName,
        detail: `Ubicación georreferenciada (${lat.toFixed(4)}, ${lon.toFixed(4)}).`,
      },
    ],
    coordinatesLabel: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    latitude: lat,
    longitude: lon,
    recommendedCoverImage,
    sources,
  };
}

async function handlePagesRequest(context: PagesContext): Promise<Response> {
  const { request, env, params } = context;
  const method = request.method.toUpperCase();
  const segments = Array.isArray(params.path)
    ? params.path
    : typeof params.path === 'string' && params.path.length > 0
    ? params.path.split('/').filter(Boolean)
    : [];
  const subPath = '/' + segments.join('/');
  const url = new URL(request.url);

  const resolvedDb = resolveD1Database(env);

  // Health Check endpoint (verifies actual D1 schema & query execution)
  if (method === 'GET' && subPath === '/health') {
    if (!resolvedDb.db) {
      return jsonResponse({
        ok: false,
        backend: 'cloudflare-d1',
        dbBound: false,
        bindingName: null,
        d1Error: 'No se encontró ningún binding D1 (DB) en Cloudflare Pages.',
      });
    }
    const schemaStatus = await ensureSchemaAndSeed(resolvedDb.db);
    return jsonResponse({
      ok: schemaStatus.ok,
      backend: 'cloudflare-d1',
      dbBound: true,
      bindingName: resolvedDb.bindingName,
      d1Error: schemaStatus.error || null,
    });
  }

  // Single-request bootstrap endpoint (health + capsules + hiddenSpots in 1 roundtrip)
  if (method === 'GET' && subPath === '/bootstrap') {
    if (!resolvedDb.db) {
      return jsonResponse({
        ok: false,
        backend: 'cloudflare-d1',
        dbBound: false,
        bindingName: null,
        d1Error: 'No se encontró ningún binding D1 (DB) en Cloudflare Pages.',
        capsules: [],
        hiddenSpots: [],
      });
    }
    const schemaStatus = await ensureSchemaAndSeed(resolvedDb.db);
    if (!schemaStatus.ok) {
      return jsonResponse({
        ok: false,
        backend: 'cloudflare-d1',
        dbBound: true,
        bindingName: resolvedDb.bindingName,
        d1Error: schemaStatus.error || 'Error al inicializar tablas en D1.',
        capsules: [],
        hiddenSpots: [],
      });
    }
    const [capsules, hiddenSpots] = await Promise.all([
      getAllCapsules(resolvedDb.db),
      getAllSpots(resolvedDb.db),
    ]);
    return jsonResponse({
      ok: true,
      backend: 'cloudflare-d1',
      dbBound: true,
      bindingName: resolvedDb.bindingName,
      capsules,
      hiddenSpots,
    });
  }

  // Stateless OpenStreetMap / Wikipedia proxies (work even before DB binding)
  if (method === 'GET' && subPath === '/geocode/search') {
    const q = (url.searchParams.get('q') || '').trim();
    const contextName = (url.searchParams.get('context') || '').trim();
    if (!q) return jsonResponse({ matches: [] });
    const fullQuery =
      contextName && !q.toLowerCase().includes(contextName.toLowerCase())
        ? `${q}, ${contextName}, Chile`
        : `${q}, Chile`;
    try {
      const osmRes = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(fullQuery)}`,
        { headers: OPEN_DATA_HEADERS }
      );
      const raw = osmRes.ok ? ((await osmRes.json()) as any[]) : [];
      const matches = raw
        .map((r) => ({
          name: r.name || String(r.display_name || '').split(',')[0] || q,
          displayName: r.display_name || q,
          lat: parseFloat(r.lat),
          lng: parseFloat(r.lon),
          type: r.type || r.category || '',
        }))
        .filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng));
      return jsonResponse({ matches });
    } catch {
      return jsonResponse({ matches: [] });
    }
  }

  if (method === 'GET' && subPath === '/geocode/spot-lookup') {
    const lat = parseFloat(url.searchParams.get('lat') || '');
    const lng = parseFloat(url.searchParams.get('lng') || '');
    const capsuleId = url.searchParams.get('capsuleId') || '';
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return jsonResponse({ error: 'Valid lat and lng parameters required' }, 400);
    }
    try {
      const osmRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&extratags=1&namedetails=1&lat=${lat}&lon=${lng}`,
        { headers: OPEN_DATA_HEADERS }
      );
      const data = osmRes.ok ? ((await osmRes.json()) as any) : {};
      const addr = data?.address || {};
      const detectedName =
        data?.name || addr.tourism || addr.road || addr.town || addr.city || `Rincón en ${capsuleId || 'destino'}`;
      return jsonResponse({
        name: detectedName,
        category: 'Rincón secreto',
        description: `Lugar ubicado en ${addr.road || addr.town || addr.city || 'el sector'} (${lat.toFixed(4)}, ${lng.toFixed(4)}).`,
        photoTip: 'Composición abierta mostrando el entorno natural.',
        bestTime: 'Atardecer',
        addressLabel: data?.display_name || '',
        gps: { lat, lng },
        source: 'openstreetmap',
      });
    } catch {
      return jsonResponse({
        name: `Rincón (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        category: 'Rincón secreto',
        description: 'Lugar recomendado en la ruta local.',
        photoTip: 'Composición abierta mostrando el entorno natural.',
        bestTime: 'Atardecer',
        gps: { lat, lng },
        source: 'coordinates',
      });
    }
  }

  if (method === 'POST' && subPath === '/enrich-location') {
    const body = (await request.json().catch(() => ({}))) as {
      locationName?: string;
      geographyContext?: string;
    };
    if (!body.locationName) {
      return jsonResponse({ error: 'El nombre de la localidad es obligatorio.' }, 400);
    }
    const result = await enrichLocationOpenData(body.locationName, body.geographyContext || '');
    if (!result) {
      return jsonResponse(
        { error: 'No se encontró coincidencia en OpenStreetMap.', code: 'LOCATION_NOT_FOUND' },
        404
      );
    }
    return jsonResponse(result);
  }

  // All remaining routes require a Cloudflare D1 binding
  const db = resolvedDb.db;
  if (!db) {
    return jsonResponse(
      {
        error: 'D1 database binding "DB" is not configured in Cloudflare Pages Settings -> Bindings / Functions.',
        code: 'D1_NOT_BOUND',
      },
      503
    );
  }

  const schemaCheck = await ensureSchemaAndSeed(db);
  if (!schemaCheck.ok) {
    return jsonResponse(
      {
        error: schemaCheck.error || 'D1 schema initialization failed',
        code: 'D1_SCHEMA_ERROR',
      },
      500
    );
  }

  // ---------------- CAPSULES ----------------
  if (method === 'GET' && subPath === '/capsules') {
    return jsonResponse(await getAllCapsules(db));
  }

  if (method === 'POST' && subPath === '/capsules') {
    const newCap = (await request.json().catch(() => null)) as MagnetCapsule | null;
    if (!newCap || !newCap.id || !newCap.locationName) {
      return jsonResponse({ error: 'Missing required fields' }, 400);
    }
    try {
      await db
        .prepare(
          `INSERT OR REPLACE INTO capsules (id, mode, code, title, location_name, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          newCap.id,
          newCap.mode || 'turismo',
          newCap.code || newCap.id.toUpperCase(),
          newCap.title || newCap.locationName,
          newCap.locationName,
          JSON.stringify(newCap),
          new Date().toISOString()
        )
        .run();
      return jsonResponse({ success: true, capsule: newCap });
    } catch (err: any) {
      return jsonResponse(
        {
          error: err?.message || 'Error al guardar sitio en D1',
          code: 'D1_WRITE_ERROR',
        },
        500
      );
    }
  }

  if (method === 'DELETE' && segments[0] === 'capsules' && segments[1]) {
    const id = decodeURIComponent(segments[1]);
    try {
      await db.prepare(`DELETE FROM capsules WHERE id = ?`).bind(id).run();
      return jsonResponse({ success: true });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al eliminar sitio en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  // ---------------- SPOT CATEGORIES ----------------
  if (method === 'GET' && subPath === '/spot-categories') {
    const { results } = await db
      .prepare(`SELECT category, label, best_time, photo_tip FROM spot_categories ORDER BY sort_order ASC`)
      .all<{ category: string; label: string; best_time: string; photo_tip: string }>();
    return jsonResponse(
      results.map((r) => ({
        category: r.category,
        label: r.label,
        bestTime: r.best_time,
        photoTip: r.photo_tip,
      }))
    );
  }

  if (method === 'POST' && subPath === '/spot-categories') {
    const cat = (await request.json().catch(() => null)) as {
      category?: string;
      label?: string;
      bestTime?: string;
      photoTip?: string;
    } | null;
    if (!cat?.category || !cat?.label) {
      return jsonResponse({ error: 'Missing category or label' }, 400);
    }
    try {
      await db
        .prepare(
          `INSERT OR REPLACE INTO spot_categories (category, label, best_time, photo_tip, sort_order)
           VALUES (?, ?, ?, ?, 99)`
        )
        .bind(
          cat.category,
          cat.label,
          cat.bestTime || 'Atardecer',
          cat.photoTip || 'Toma panorámica del entorno.',
        )
        .run();
      const { results } = await db
        .prepare(`SELECT category, label, best_time, photo_tip FROM spot_categories ORDER BY sort_order ASC`)
        .all<{ category: string; label: string; best_time: string; photo_tip: string }>();
      return jsonResponse({
        success: true,
        categories: results.map((r) => ({
          category: r.category,
          label: r.label,
          bestTime: r.best_time,
          photoTip: r.photo_tip,
        })),
      });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al guardar categoría en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  if (method === 'DELETE' && segments[0] === 'spot-categories' && segments[1]) {
    const catName = decodeURIComponent(segments[1]);
    try {
      await db.prepare(`DELETE FROM spot_categories WHERE category = ?`).bind(catName).run();
      const { results } = await db
        .prepare(`SELECT category, label, best_time, photo_tip FROM spot_categories ORDER BY sort_order ASC`)
        .all<{ category: string; label: string; best_time: string; photo_tip: string }>();
      return jsonResponse({
        success: true,
        categories: results.map((r) => ({
          category: r.category,
          label: r.label,
          bestTime: r.best_time,
          photoTip: r.photo_tip,
        })),
      });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al eliminar categoría en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  // ---------------- HIDDEN SPOTS & MINI SITES ----------------
  if (method === 'GET' && subPath === '/hidden-spots') {
    const capsuleId = url.searchParams.get('capsuleId') || undefined;
    return jsonResponse(await getAllSpots(db, capsuleId));
  }

  if (method === 'POST' && subPath === '/hidden-spots') {
    const spot = (await request.json().catch(() => null)) as HiddenSpot | null;
    if (!spot || !spot.name || !spot.capsuleId) {
      return jsonResponse({ error: 'Nombre y sector obligatorios.' }, 400);
    }
    const id = spot.id || `spot-${Date.now()}`;
    let existing: HiddenSpot | undefined;
    try {
      const existingRow = await db
        .prepare(`SELECT data_json FROM hidden_spots WHERE id = ?`)
        .bind(id)
        .first<{ data_json: string }>();
      if (existingRow?.data_json) {
        existing = JSON.parse(existingRow.data_json) as HiddenSpot;
      }
    } catch {
      existing = undefined;
    }

    const saved: HiddenSpot = {
      ...(existing || {}),
      ...spot,
      id,
      category: spot.category || 'Rincón oculto',
      description: spot.description || '',
      photoTip: spot.photoTip || '',
      imageUrl: spot.imageUrl || '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
      gps: spot.gps || { lat: -34.39, lng: -72.01 },
      checkinsCount:
        typeof spot.checkinsCount === 'number'
          ? spot.checkinsCount
          : existing?.checkinsCount ?? 0,
      recentCheckins: Array.isArray(spot.recentCheckins)
        ? spot.recentCheckins
        : existing?.recentCheckins ?? [],
    };

    try {
      await db
        .prepare(
          `INSERT OR REPLACE INTO hidden_spots (id, capsule_id, name, category, has_mini_site, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          saved.id,
          saved.capsuleId,
          saved.name,
          saved.category,
          saved.hasMiniSite ? 1 : 0,
          JSON.stringify(saved),
          new Date().toISOString()
        )
        .run();
      return jsonResponse({ success: true, spot: saved });
    } catch (err: any) {
      return jsonResponse(
        {
          error: err?.message || 'Error al guardar rincón en D1',
          code: 'D1_WRITE_ERROR',
        },
        500
      );
    }
  }

  if (
    method === 'POST' &&
    segments[0] === 'hidden-spots' &&
    segments[1] &&
    segments[2] === 'checkin'
  ) {
    const id = decodeURIComponent(segments[1]);
    const existingRow = await db
      .prepare(`SELECT data_json FROM hidden_spots WHERE id = ?`)
      .bind(id)
      .first<{ data_json: string }>();
    if (!existingRow) {
      return jsonResponse({ error: 'Rincón no encontrado' }, 404);
    }

    const existing = JSON.parse(existingRow.data_json) as HiddenSpot;
    const body = (await request.json().catch(() => ({}))) as {
      visitorId?: string;
      visitorEmail?: string;
      visitorLabel?: string;
      visitorType?: 'guia_visitante' | 'comprador_album';
    };

    const incomingVisitorId = typeof body.visitorId === 'string' ? body.visitorId.trim() : '';
    const incomingEmail =
      typeof body.visitorEmail === 'string' ? body.visitorEmail.trim().toLowerCase() : '';

    const visitors = await getAllVisitors(db);
    const matchedVisitor = visitors.find(
      (v) =>
        (incomingEmail && v.email.toLowerCase() === incomingEmail) ||
        (incomingVisitorId && v.visitorId === incomingVisitorId)
    );

    if (matchedVisitor) {
      if (!matchedVisitor.visitedSpotIds.includes(id)) {
        matchedVisitor.visitedSpotIds = [...matchedVisitor.visitedSpotIds, id];
      }
      matchedVisitor.updatedAt = new Date().toISOString();
      await db
        .prepare(
          `INSERT OR REPLACE INTO guide_visitors (visitor_id, email, visitor_type, capsule_id, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          matchedVisitor.visitorId,
          matchedVisitor.email,
          matchedVisitor.visitorType,
          matchedVisitor.capsuleId,
          JSON.stringify(matchedVisitor),
          matchedVisitor.updatedAt
        )
        .run();
    }

    const rawLabel =
      typeof body.visitorLabel === 'string' && body.visitorLabel.trim()
        ? body.visitorLabel.trim()
        : '';

    const effectiveVisitorType: 'guia_visitante' | 'comprador_album' =
      body.visitorType === 'comprador_album' || matchedVisitor?.visitorType === 'comprador_album'
        ? 'comprador_album'
        : 'guia_visitante';

    const visitorLabel =
      rawLabel && rawLabel !== 'Visitante QR'
        ? rawLabel
        : matchedVisitor
        ? matchedVisitor.originCity
          ? `${matchedVisitor.name} (${matchedVisitor.originCity})`
          : matchedVisitor.name
        : 'Visitante QR';

    const entry = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      visitorLabel,
      visitorType: effectiveVisitorType,
    };

    const updated: HiddenSpot = {
      ...existing,
      checkinsCount: (existing.checkinsCount || 0) + 1,
      recentCheckins: [entry, ...(existing.recentCheckins || [])].slice(0, 30),
    };

    try {
      await db
        .prepare(
          `INSERT OR REPLACE INTO hidden_spots (id, capsule_id, name, category, has_mini_site, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          updated.id,
          updated.capsuleId,
          updated.name,
          updated.category,
          updated.hasMiniSite ? 1 : 0,
          JSON.stringify(updated),
          entry.timestamp
        )
        .run();

      return jsonResponse({ success: true, spot: updated, entry, visitor: matchedVisitor || null });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al registrar check-in en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  if (method === 'DELETE' && segments[0] === 'hidden-spots' && segments[1]) {
    const id = decodeURIComponent(segments[1]);
    try {
      await db.prepare(`DELETE FROM hidden_spots WHERE id = ?`).bind(id).run();
      return jsonResponse({ success: true });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al eliminar rincón en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  // ---------------- GUIDE VISITORS ----------------
  if (method === 'GET' && subPath === '/guide-visitors') {
    const capsuleId = url.searchParams.get('capsuleId') || '';
    const visitorType = url.searchParams.get('visitorType') || '';
    const all = await getAllVisitors(db);
    const byCapsule = all.filter((v) => !capsuleId || v.capsuleId === capsuleId);
    const visitors = byCapsule.filter((v) => !visitorType || v.visitorType === visitorType);
    return jsonResponse({
      visitors,
      totalVisitors: visitors.length,
      guideOnlyVisitorsCount: byCapsule.filter((v) => v.visitorType !== 'comprador_album').length,
      albumBuyersCount: byCapsule.filter((v) => v.visitorType === 'comprador_album').length,
    });
  }

  if (method === 'POST' && subPath === '/guide-visitors') {
    const body = (await request.json().catch(() => ({}))) as Partial<VisitorPassportProfile>;
    const cleanName = typeof body.name === 'string' ? body.name.trim() : '';
    const cleanEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const cleanPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const cleanCity = typeof body.originCity === 'string' ? body.originCity.trim() : '';
    const cleanType = body.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante';
    const cleanAlbumCode =
      cleanType === 'comprador_album' && typeof body.albumCode === 'string'
        ? body.albumCode.trim().toUpperCase()
        : '';
    const cleanCapsuleId =
      typeof body.capsuleId === 'string' && body.capsuleId.trim()
        ? body.capsuleId.trim()
        : 'pichilemu-042';
    const incomingSpots = Array.isArray(body.visitedSpotIds)
      ? body.visitedSpotIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];

    if (!cleanName) {
      return jsonResponse({ error: 'El nombre es obligatorio para registrar tu pasaporte.' }, 400);
    }
    if (!cleanEmail && !cleanPhone) {
      return jsonResponse({ error: 'Ingresa un correo electrónico o número de WhatsApp.' }, 400);
    }

    const nowIso = new Date().toISOString();
    const cleanVisitorId =
      typeof body.visitorId === 'string' && body.visitorId.trim()
        ? body.visitorId.trim()
        : `vis-${Date.now().toString(36)}`;

    const all = await getAllVisitors(db);
    const prev = all.find(
      (v) =>
        (cleanEmail && v.email.toLowerCase() === cleanEmail) ||
        v.visitorId === cleanVisitorId
    );

    const savedProfile: VisitorPassportProfile = prev
      ? {
          ...prev,
          visitorId: prev.visitorId || cleanVisitorId,
          name: cleanName,
          email: cleanEmail || prev.email,
          phone: cleanPhone || prev.phone,
          originCity: cleanCity || prev.originCity,
          visitorType: cleanType,
          albumCode: cleanType === 'comprador_album' ? cleanAlbumCode || prev.albumCode : undefined,
          capsuleId: cleanCapsuleId,
          visitedSpotIds: Array.from(new Set([...(prev.visitedSpotIds || []), ...incomingSpots])),
          updatedAt: nowIso,
        }
      : {
          visitorId: cleanVisitorId,
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone || undefined,
          originCity: cleanCity || undefined,
          visitorType: cleanType,
          albumCode: cleanAlbumCode || undefined,
          capsuleId: cleanCapsuleId,
          visitedSpotIds: Array.from(new Set(incomingSpots)),
          registeredAt: nowIso,
          updatedAt: nowIso,
        };

    try {
      await db
        .prepare(
          `INSERT OR REPLACE INTO guide_visitors (visitor_id, email, visitor_type, capsule_id, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .bind(
          savedProfile.visitorId,
          savedProfile.email,
          savedProfile.visitorType,
          savedProfile.capsuleId,
          JSON.stringify(savedProfile),
          nowIso
        )
        .run();

      return jsonResponse({ success: true, profile: savedProfile });
    } catch (err: any) {
      return jsonResponse(
        { error: err?.message || 'Error al guardar pasaporte en D1', code: 'D1_WRITE_ERROR' },
        500
      );
    }
  }

  // ---------------- ANALYTICS & EXPORT ----------------
  if (method === 'GET' && subPath === '/analytics/summary') {
    const capsuleId = url.searchParams.get('capsuleId') || undefined;
    return jsonResponse(await buildAnalyticsSummary(db, capsuleId));
  }

  if (method === 'POST' && subPath === '/analytics/event') {
    const body = (await request.json().catch(() => ({}))) as {
      type?: string;
      capsuleId?: string;
      spotId?: string;
      visitorId?: string;
      clientCity?: string;
      clientGps?: { lat: number; lng: number };
    };
    if (!body.type || !body.capsuleId) {
      return jsonResponse({ error: 'type and capsuleId are required' }, 400);
    }

    const state = await getAnalyticsState(db);
    const capsuleId = body.capsuleId;
    if (!state.sectorStats[capsuleId]) {
      state.sectorStats[capsuleId] = {
        scans: 0,
        clicks: 0,
        uniqueVisitors: 0,
        spotViews: 0,
        shares: 0,
      };
    }
    const sec = state.sectorStats[capsuleId];
    const todayIso = new Date().toISOString().slice(0, 10);
    let bucket = state.dailyTrend.find((d) => d.date === todayIso);
    if (!bucket) {
      bucket = {
        date: todayIso,
        label: new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }),
        scans: 0,
        clicks: 0,
        uploads: 0,
        shares: 0,
      };
      state.dailyTrend.push(bucket);
      if (state.dailyTrend.length > 14) state.dailyTrend = state.dailyTrend.slice(-14);
    }

    const nowIso = new Date().toISOString();
    let unit = state.magnetUnits.find((u) => u.capsuleId === capsuleId);
    if (!unit && body.type !== 'owner_config') {
      const cap = (await getAllCapsules(db)).find((c) => c.id === capsuleId);
      const cityMatch = resolveCityEntry(body.clientCity) || CHILE_CITY_COORDS.santiago;
      unit = {
        magnetUnitId: `unit-${capsuleId}-${Date.now()}`,
        capsuleId,
        code: cap?.code || capsuleId.toUpperCase(),
        homeCity: cityMatch.city,
        homeRegion: cityMatch.region,
        homeCountry: cityMatch.country,
        homeGps: body.clientGps || { lat: cityMatch.lat, lng: cityMatch.lng },
        source: body.clientGps ? 'gps' : body.clientCity ? 'manual' : 'estimated',
        scans: 0,
        shares: 0,
        lastActiveAt: nowIso,
      };
      state.magnetUnits.push(unit);
    }

    if (body.type === 'nfc_scan' || body.type === 'album_view' || body.type === 'magnet_checkin') {
      sec.scans += 1;
      bucket.scans += 1;
      if (unit) {
        unit.scans += 1;
        unit.lastActiveAt = nowIso;
      }
      if (body.visitorId) {
        const list = state.seenVisitors[capsuleId] || [];
        if (!list.includes(body.visitorId)) {
          state.seenVisitors[capsuleId] = [...list, body.visitorId];
          sec.uniqueVisitors += 1;
        }
      }
    } else if (body.type === 'memory_click') {
      sec.clicks += 1;
      bucket.clicks += 1;
    } else if (body.type === 'spot_view') {
      sec.spotViews += 1;
      sec.clicks += 1;
      if (body.spotId) {
        state.spotStats[body.spotId] = state.spotStats[body.spotId] || {
          views: 0,
          memoriesCreated: 0,
        };
        state.spotStats[body.spotId].views += 1;
      }
    } else if (body.type === 'memory_upload') {
      bucket.uploads += 1;
      if (body.spotId) {
        state.spotStats[body.spotId] = state.spotStats[body.spotId] || {
          views: 0,
          memoriesCreated: 0,
        };
        state.spotStats[body.spotId].memoriesCreated += 1;
      }
    } else if (body.type === 'story_share') {
      sec.shares += 1;
      bucket.shares += 1;
      if (unit) unit.shares += 1;
    }

    await saveAnalyticsState(db, state);
    return jsonResponse({ success: true });
  }

  if (method === 'POST' && subPath === '/analytics/magnet-location') {
    const body = (await request.json().catch(() => ({}))) as {
      capsuleId?: string;
      city?: string;
      gps?: { lat: number; lng: number };
    };
    if (!body.capsuleId) return jsonResponse({ error: 'capsuleId is required' }, 400);
    const state = await getAnalyticsState(db);
    let unit = state.magnetUnits.find((u) => u.capsuleId === body.capsuleId);
    const cityMatch = resolveCityEntry(body.city) || CHILE_CITY_COORDS.santiago;
    if (!unit) {
      unit = {
        magnetUnitId: `unit-${body.capsuleId}-${Date.now()}`,
        capsuleId: body.capsuleId,
        code: body.capsuleId.toUpperCase(),
        homeCity: body.city || cityMatch.city,
        homeRegion: cityMatch.region,
        homeCountry: cityMatch.country,
        homeGps: body.gps || { lat: cityMatch.lat, lng: cityMatch.lng },
        source: body.gps ? 'gps' : 'manual',
        scans: 1,
        shares: 0,
        lastActiveAt: new Date().toISOString(),
      };
      state.magnetUnits.push(unit);
    } else {
      unit.homeCity = body.city || cityMatch.city;
      unit.homeRegion = cityMatch.region;
      unit.homeCountry = cityMatch.country;
      if (body.gps) unit.homeGps = body.gps;
      unit.source = body.gps ? 'gps' : 'manual';
      unit.lastActiveAt = new Date().toISOString();
    }
    await saveAnalyticsState(db, state);
    return jsonResponse({ success: true, unit });
  }

  if (method === 'GET' && subPath === '/analytics/export.csv') {
    const capsuleId = url.searchParams.get('capsuleId') || undefined;
    const summary = await buildAnalyticsSummary(db, capsuleId);
    const esc = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

    const lines: string[] = [
      'Tipo,Sector/Ciudad,Codigo,Escaneos,VisitantesUnicos,Recuerdos,Rincones,VistasRincones,Compartidos,OrigenPrincipal',
      ...summary.sectors.map((s) =>
        [
          'Sector',
          esc(s.sectorName),
          esc(s.code),
          s.scans,
          s.uniqueVisitors,
          s.memoriesCount,
          s.spotsCount,
          s.spotVisits,
          s.shares,
          esc(s.topOriginCity),
        ].join(',')
      ),
      '',
      'OrigenVisitantes,Region,Pais,ImanesActivos,Escaneos,Porcentaje,SectorFavorito',
      ...summary.origins.map((o) =>
        [
          esc(o.city),
          esc(o.region),
          esc(o.country),
          o.magnetsCount,
          o.scansCount,
          `${o.sharePercent}%`,
          esc(o.topSector),
        ].join(',')
      ),
      '',
      'VisitanteRegistrado,TipoUsuario,CodigoAlbum,Correo,Telefono,CiudadOrigen,Sector,RinconesVisitados,UltimoRegistro',
      ...(summary.registeredVisitors || []).map((v) =>
        [
          esc(v.name),
          esc(v.visitorType === 'comprador_album' ? 'Comprador Album' : 'Visitante Guia'),
          esc(v.albumCode || ''),
          esc(v.email),
          esc(v.phone || ''),
          esc(v.originCity || ''),
          esc(v.capsuleId),
          v.visitedSpotIds?.length || 0,
          esc(v.updatedAt),
        ].join(',')
      ),
    ];

    return new Response('\uFEFF' + lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="anida-metricas-turismo.csv"',
      },
    });
  }

  if (method === 'POST' && segments[0] === 'enrich-capsule-ai' && segments[1]) {
    const id = decodeURIComponent(segments[1]);
    const all = await getAllCapsules(db);
    const cap = all.find((c) => c.id === id);
    if (!cap) return jsonResponse({ error: 'Capsule not found' }, 404);
    const result = await enrichLocationOpenData(
      cap.locationName,
      cap.infographic?.fullGeography || "Comuna de Pichilemu, Región de O'Higgins, Chile"
    );
    if (result) {
      cap.title = result.title || cap.title;
      cap.subtitle = result.subtitle || cap.subtitle;
      cap.infographic = {
        ...cap.infographic,
        fullGeography: result.fullGeography || cap.infographic?.fullGeography || '',
        summary: result.summary || cap.infographic?.summary || '',
        history: result.history || cap.infographic?.history || '',
        heritageAndTraditions:
          result.heritageAndTraditions || cap.infographic?.heritageAndTraditions || '',
        highlights: result.highlights?.length ? result.highlights : cap.infographic?.highlights || [],
        coordinatesLabel: result.coordinatesLabel || cap.infographic?.coordinatesLabel || '',
        latitude: result.latitude ?? cap.infographic?.latitude ?? -34.39,
        longitude: result.longitude ?? cap.infographic?.longitude ?? -72.01,
        sources: result.sources?.length ? result.sources : cap.infographic?.sources || [],
      };
      await db
        .prepare(
          `INSERT OR REPLACE INTO capsules (id, mode, code, title, location_name, data_json, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          cap.id,
          cap.mode,
          cap.code,
          cap.title,
          cap.locationName,
          JSON.stringify(cap),
          new Date().toISOString()
        )
        .run();
    }
    return jsonResponse({ success: true, capsule: cap });
  }

  // Silence unused warning if computeDistanceKm not yet triggered in reverse lookup
  void computeDistanceKm;

  return jsonResponse({ error: 'Not Found' }, 404);
}

export async function onRequest(context: PagesContext): Promise<Response> {
  try {
    return await handlePagesRequest(context);
  } catch (err: any) {
    console.error('Unhandled Pages API Error:', err);
    return jsonResponse(
      {
        error: err?.message || String(err),
        stack: err?.stack || '',
        code: 'WORKER_INTERNAL_ERROR',
      },
      500
    );
  }
}
