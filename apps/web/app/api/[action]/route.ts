import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { roles, tenants } from '../../../../../packages/contracts/index.mjs';
import {
  demoDatabase,
  execute,
  overview,
  Problem,
} from '../../../../../packages/domain/index.mjs';
import { tenantNames } from '../../../../../packages/domain/seed.mjs';

type Actor = { role: string; tenant: keyof typeof tenantNames };
const secret =
  process.env.KIDCODE_SESSION_SECRET ?? randomBytes(32).toString('hex');
const cookie = 'kidcode_demo';
const tag = (data: string) =>
  createHmac('sha256', secret).update(data).digest('hex');
const enabled = () =>
  !process.env.DATABASE_URL &&
  (process.env.KIDCODE_DEMO === '1' || process.env.NODE_ENV !== 'production');
const noStore = { 'Cache-Control': 'no-store' };
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: noStore });

function actor(request: NextRequest): Actor | null {
  const raw = request.cookies.get(cookie)?.value;
  if (!raw) return null;
  const [role, tenant, expires, signature] = raw.split('.');
  if (
    !roles.includes(role) ||
    !tenants.includes(tenant) ||
    Number(expires) <= Date.now() ||
    !/^[a-f0-9]{64}$/.test(signature ?? '')
  )
    return null;
  if (
    !timingSafeEqual(
      Buffer.from(tag(`${role}.${tenant}.${expires}`), 'hex'),
      Buffer.from(signature, 'hex'),
    )
  )
    return null;
  return { role, tenant: tenant as Actor['tenant'] };
}

type Context = { params: Promise<{ action: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { action } = await context.params;
  if (action === 'health')
    return reply({ status: 'ok', service: 'kidcode-cloud', demo: enabled() });
  if (!enabled()) return reply({ error: '演示模式未开启' }, 403);
  const user = actor(request);
  if (action !== 'overview') return reply({ error: '未找到此接口' }, 404);
  if (!user) return reply({ error: '请选择演示身份' }, 401);
  try {
    const db = await demoDatabase();
    return reply({
      ...(await overview(db, user)),
      actor: user,
      tenantName: tenantNames[user.tenant],
    });
  } catch (error) {
    console.error(
      'kidcode overview error',
      error instanceof Error ? error.name : 'unknown',
    );
    return reply({ error: '暂时无法读取工作台' }, 500);
  }
}

export async function POST(request: NextRequest, context: Context) {
  if (!enabled()) return reply({ error: '演示模式未开启' }, 403);
  const origin = request.headers.get('origin');
  const host =
    request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (
    origin &&
    new URL(origin).host !== host &&
    origin !== new URL(request.url).origin
  )
    return reply({ error: '请求来源无效' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return reply({ error: '请求格式无效' }, 415);
  const { action } = await context.params;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 24_000)
      return reply({ error: '请求内容过长' }, 413);
    const data = JSON.parse(body);
    if (!data || typeof data !== 'object' || Array.isArray(data))
      return reply({ error: '请求格式无效' }, 400);
    if (action === 'login') {
      if (!roles.includes(data.role) || !tenants.includes(data.tenant))
        return reply({ error: '演示身份无效' }, 400);
      const token = `${data.role}.${data.tenant}.${Date.now() + 28_800_000}`;
      const response = reply({ ok: true });
      response.cookies.set(cookie, `${token}.${tag(token)}`, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 28_800,
        secure: origin?.startsWith('https:') ?? false,
      });
      return response;
    }
    if (action === 'logout') {
      const response = reply({ ok: true });
      response.cookies.delete(cookie);
      return response;
    }
    const user = actor(request);
    if (!user) return reply({ error: '请选择演示身份' }, 401);
    return reply(
      await execute(
        await demoDatabase(),
        user,
        action,
        data,
        request.headers.get('idempotency-key'),
      ),
    );
  } catch (error) {
    if (error instanceof SyntaxError)
      return reply({ error: '请求格式无效' }, 400);
    if (error instanceof Problem)
      return reply({ error: error.message }, error.status);
    console.error(
      'kidcode write error',
      error instanceof Error ? error.name : 'unknown',
    );
    return reply({ error: '操作失败，请稍后再试' }, 500);
  }
}
