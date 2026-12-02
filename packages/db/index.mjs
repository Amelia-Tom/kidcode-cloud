import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import pg from 'pg';

export async function migration() {
  const candidates = [
    resolve('packages/db/schema.sql'),
    resolve('../../packages/db/schema.sql'),
  ];
  for (const path of candidates) {
    try {
      return await readFile(/* turbopackIgnore: true */ path, 'utf8');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error('Missing packages/db/schema.sql');
}
const state = (globalThis[Symbol.for('kidcode.db')] ??= {});
export async function database() {
  state.connection ??= connect().catch((error) => {
    delete state.connection;
    throw error;
  });
  return state.connection;
}

async function connect() {
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
    return {
      async transaction(work) {
        const tx = await pool.connect();
        try {
          await tx.query('BEGIN');
          const result = await work(tx);
          await tx.query('COMMIT');
          return result;
        } catch (error) {
          await tx.query('ROLLBACK');
          throw error;
        } finally {
          tx.release();
        }
      },
    };
  }
  const directory =
    process.env.KIDCODE_DATA === ':memory:'
      ? undefined
      : resolve(
          /* turbopackIgnore: true */ process.env.KIDCODE_DATA ||
            '.kidcode/postgres',
        );
  if (directory)
    await mkdir(/* turbopackIgnore: true */ directory, { recursive: true });
  const db = new PGlite(directory);
  try {
    await db.exec(await migration());
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

export async function scoped(db, tenant, work) {
  return db.transaction(async (tx) => {
    await tx.query('SET LOCAL ROLE kidcode_app');
    await tx.query("SELECT set_config('app.tenant_id',$1,true)", [tenant]);
    return work(tx);
  });
}

export async function rows(tx, sql, values) {
  return (await tx.query(sql, values)).rows;
}
