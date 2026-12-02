import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { demoDatabase, execute, overview } from '../packages/domain/index.mjs';

test('首次启动创建数据目录，关闭数据库后已提交业务数据可重新读出', async () => {
  const root = await mkdtemp(join(tmpdir(), 'kidcode-db-'));
  process.env.KIDCODE_DATA = join(root, 'nested', 'postgres');
  const actor = { role: 'admin', tenant: 'xinghe' };
  try {
    const writer = await demoDatabase();
    try {
      await execute(
        writer,
        actor,
        'lead',
        {
          name: '持久化验证',
          source: '官网预约',
          course: 'Python',
        },
        randomUUID(),
      );
    } finally {
      await writer.close();
    }
    const reader = new PGlite(process.env.KIDCODE_DATA);
    try {
      const result = await overview(reader, actor);
      assert.ok(result.records.some((record) => record.name === '持久化验证'));
    } finally {
      await reader.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
