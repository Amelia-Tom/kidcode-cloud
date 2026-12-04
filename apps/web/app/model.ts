export type Role = 'admin' | 'teacher' | 'student' | 'parent' | 'ops';
export type Tenant = 'xinghe' | 'qiming';
export type Entry = {
  id: string;
  kind: string;
  name?: string;
  createdAt: string;
  classId?: string;
  courseId?: string;
  start?: string;
  end?: string;
  topic?: string;
  campus?: string;
  teacher?: string;
  room?: string;
  studentId?: string;
  sessionId?: string;
  level?: string;
  track?: string;
  description?: string;
  source?: string;
  course?: string;
  stage?: number;
  hours?: number;
  cents?: number;
  present?: string[];
  body?: string;
  reason?: string;
  status?: string;
  correct?: boolean;
  dueAt?: string;
  code?: string;
  answer?: string;
  assignmentId?: string;
  reviewComment?: string;
  reviewedAt?: string;
  reviewRevision?: number;
  scheduleRevision?: number;
  cancelledAt?: string;
  cancellationReason?: string;
  readAt?: string | null;
  previousStart?: string;
  previousEnd?: string;
};
export type Snapshot = {
  actor: { role: Role; tenant: Tenant };
  tenantName: string;
  records: Entry[];
  balances: Record<string, number>;
};
export type DialogState = { action: string; entry?: Entry };
export const roleNames = {
  admin: '机构管理员',
  teacher: '授课老师',
  student: '学生',
  parent: '家长',
  ops: '平台运营',
};
export const stages = ['待跟进', '已联系', '已试听', '已签约'];
export function formatTime(value?: string, withDate = true) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    ...(withDate ? ({ month: '2-digit', day: '2-digit' } as const) : {}),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}
export const money = (cents = 0) =>
  new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(
    cents / 100,
  );
export const sortSessions = (entries: Entry[]) =>
  [...entries].sort(
    (a, b) => Date.parse(a.start ?? '') - Date.parse(b.start ?? ''),
  );
