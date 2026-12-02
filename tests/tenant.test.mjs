import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { migration, scoped } from '../packages/db/index.mjs';
import { execute, overview } from '../packages/domain/index.mjs';
import { seed } from '../packages/domain/seed.mjs';

const db = new PGlite();
before(async () => {
  await db.exec(await migration());
  await seed(db);
});
test('四张表开启强制 RLS，缺少租户和跨租户读取均失败关闭', async () => {
  const { rows } = await db.query(
    "SELECT relname,relrowsecurity,relforcerowsecurity FROM pg_class WHERE relname IN ('tenant','entity','ledger','journal')",
  );
  assert.equal(rows.length, 4);
  assert.ok(rows.every((row) => row.relrowsecurity && row.relforcerowsecurity));
  const key = randomUUID();
  await execute(
    db,
    { role: 'admin', tenant: 'qiming' },
    'lead',
    { name: '隔离验证', source: '官网预约', course: 'Python' },
    key,
  );
  await db.transaction(async (tx) => {
    await tx.query('SET LOCAL ROLE kidcode_app');
    const role = await tx.query(
      'SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=current_user',
    );
    assert.deepEqual(role.rows, [{ rolsuper: false, rolbypassrls: false }]);
    for (const table of ['tenant', 'entity', 'ledger', 'journal']) {
      const result = await tx.query(`SELECT * FROM ${table}`);
      assert.equal(result.rows.length, 0);
    }
  });
  await scoped(db, 'xinghe', async (tx) => {
    assert.equal(
      (await tx.query("SELECT id FROM tenant WHERE id='qiming'")).rows.length,
      0,
    );
    for (const table of ['entity', 'ledger', 'journal']) {
      const result = await tx.query(
        `SELECT * FROM ${table} WHERE tenant_id=$1`,
        ['qiming'],
      );
      assert.equal(result.rows.length, 0);
    }
  });
  await assert.rejects(
    scoped(db, 'xinghe', (tx) =>
      tx.query(
        "INSERT INTO entity(tenant_id,id,kind,data) VALUES('qiming',$1,'lead','{}')",
        [randomUUID()],
      ),
    ),
    { code: '42501' },
  );
  await assert.rejects(
    scoped(db, 'xinghe', (tx) =>
      tx.query(
        "INSERT INTO journal(tenant_id,request_id,actor,action,fingerprint) VALUES('qiming',$1,'admin','lead','x')",
        [randomUUID()],
      ),
    ),
    { code: '42501' },
  );
  await assert.rejects(
    scoped(db, 'xinghe', (tx) =>
      tx.query(
        "INSERT INTO ledger(tenant_id,id,student_id,reference_id,units) VALUES('qiming',$1,$2,$2,1)",
        [randomUUID(), randomUUID()],
      ),
    ),
    { code: '42501' },
  );
  await assert.rejects(
    scoped(db, 'xinghe', (tx) => tx.query('UPDATE ledger SET units=0')),
    { code: '42501' },
  );
  await assert.rejects(
    scoped(db, 'xinghe', (tx) => tx.query('DELETE FROM journal')),
    { code: '42501' },
  );
  const rowsA = (await overview(db, { role: 'admin', tenant: 'xinghe' }))
    .records;
  const rowsB = (await overview(db, { role: 'admin', tenant: 'qiming' }))
    .records;
  assert.ok(!rowsA.some((record) => record.name === '隔离验证'));
  assert.ok(rowsB.some((record) => record.name === '隔离验证'));
});
