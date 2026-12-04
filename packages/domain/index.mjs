import { randomUUID, createHash } from 'node:crypto';
import { commands } from '../contracts/index.mjs';
import { database, scoped, rows } from '../db/index.mjs';
import { seed, demoClass, demoStudent } from './seed.mjs';

export class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const denied = () => {
  throw new Problem(403, '当前角色没有此操作权限');
};
const conflict = (message) => {
  throw new Problem(409, message);
};
const policy = {
  admin: [
    'lead',
    'advance',
    'enroll',
    'student',
    'course',
    'class',
    'session',
    'reschedule',
    'cancelSession',
    'order',
    'attendance',
    'feedback',
    'reviewLeave',
    'assignment',
    'reviewSubmission',
  ],
  teacher: [
    'attendance',
    'feedback',
    'assignment',
    'reviewSubmission',
    'readScheduleChange',
  ],
  parent: ['leave', 'withdrawLeave', 'readScheduleChange'],
  student: ['exercise', 'submission'],
};
const ready = (globalThis[Symbol.for('kidcode.seed')] ??= {});
export async function demoDatabase() {
  const db = await database();
  if (!process.env.DATABASE_URL) await (ready.seed ??= seed(db));
  return db;
}

async function snapshot(tx) {
  const records = await rows(
    tx,
    'SELECT id,kind,data,created_at FROM entity ORDER BY created_at,id',
  );
  const balances = await rows(
    tx,
    'SELECT student_id, SUM(units)::int AS units FROM ledger GROUP BY student_id',
  );
  return {
    records: records.map((record) => ({
      id: record.id,
      kind: record.kind,
      createdAt: record.created_at,
      ...record.data,
    })),
    balances: Object.fromEntries(
      balances.map(({ student_id, units }) => [student_id, units]),
    ),
  };
}

function scheduleNoticeClass(records, role) {
  if (role === 'teacher') return demoClass;
  if (role === 'parent') {
    return records.find(
      (record) => record.kind === 'student' && record.id === demoStudent,
    )?.classId;
  }
}

export async function overview(db, actor) {
  if (actor.role === 'ops') {
    return { records: [], balances: {} };
  }
  return scoped(db, actor.tenant, async (tx) => {
    const { records, balances } = await snapshot(tx);
    if (actor.role === 'admin') return { records, balances };
    const students = records.filter(
      (record) =>
        record.kind === 'student' &&
        (actor.role === 'teacher'
          ? record.classId === demoClass
          : record.id === demoStudent),
    );
    const ids = new Set(students.map((student) => student.id));
    const classes = new Set(students.map((student) => student.classId));
    if (actor.role === 'teacher') classes.add(demoClass);
    const courses = new Set(
      records
        .filter((record) => record.kind === 'class' && classes.has(record.id))
        .map((record) => record.courseId),
    );
    const noticeClass = scheduleNoticeClass(records, actor.role);
    const allowed = records.filter((record) => {
      if (record.kind === 'student') return ids.has(record.id);
      if (record.kind === 'class') return classes.has(record.id);
      if (record.kind === 'course') return courses.has(record.id);
      if (record.kind === 'session') return classes.has(record.classId);
      if (record.kind === 'scheduleChange')
        return Boolean(noticeClass) && record.classId === noticeClass;
      if (record.kind === 'attendance')
        return actor.role === 'teacher' && classes.has(record.classId);
      if (record.kind === 'feedback')
        return actor.role !== 'student' && ids.has(record.studentId);
      if (record.kind === 'leave')
        return actor.role === 'parent' && ids.has(record.studentId);
      if (record.kind === 'assignment') return classes.has(record.classId);
      if (record.kind === 'submission')
        return (
          (actor.role === 'teacher' && classes.has(record.classId)) ||
          (['student', 'parent'].includes(actor.role) &&
            ids.has(record.studentId))
        );
      if (record.kind === 'exercise')
        return actor.role === 'student' && ids.has(record.studentId);
      if (record.kind === 'order')
        return actor.role === 'parent' && ids.has(record.studentId);
      return false;
    });
    return {
      records: allowed.map((record) => {
        if (record.kind === 'scheduleChange') {
          const { readBy, ...notice } = record;
          return { ...notice, readAt: readBy?.[actor.role] ?? null };
        }
        if (actor.role === 'parent') {
          const { id, kind, createdAt } = record;
          if (kind === 'assignment') {
            const { name, classId, dueAt } = record;
            return { id, kind, createdAt, name, classId, dueAt };
          }
          if (kind === 'submission') {
            const {
              studentId,
              assignmentId,
              correct,
              reviewComment,
              reviewedAt,
            } = record;
            return {
              id,
              kind,
              createdAt,
              studentId,
              assignmentId,
              correct,
              reviewComment,
              reviewedAt,
            };
          }
        }
        if (actor.role === 'student' && record.kind === 'assignment') {
          const { answer, ...question } = record;
          return question;
        }
        return record;
      }),
      balances: Object.fromEntries(
        Object.entries(balances).filter(([id]) => ids.has(id)),
      ),
    };
  });
}

export async function execute(db, actor, action, input, requestId) {
  if (!Object.hasOwn(commands, action) || !policy[actor.role]?.includes(action))
    denied();
  const result = commands[action].safeParse(input);
  if (!result.success) throw new Problem(400, '请检查表单中的必填项与输入格式');
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      requestId ?? '',
    )
  ) {
    throw new Problem(400, '请求缺少有效的幂等键');
  }
  const data = result.data;
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(data))
    .digest('hex');
  return scoped(db, actor.tenant, async (tx) => {
    const lock = await tx.query(
      'UPDATE tenant SET version=version+1 WHERE id=$1 RETURNING id',
      [actor.tenant],
    );
    if (!lock.rows.length) denied();
    const [previous] = await rows(
      tx,
      'SELECT actor,action,fingerprint FROM journal WHERE request_id=$1',
      [requestId],
    );
    if (previous) {
      if (
        previous.actor !== actor.role ||
        previous.action !== action ||
        previous.fingerprint !== fingerprint
      )
        conflict('此请求编号已经使用');
      return { ok: true };
    }
    const { records, balances } = await snapshot(tx);
    const get = (id, kind) => {
      const record = records.find(
        (record) => record.id === id && record.kind === kind,
      );
      if (!record) throw new Problem(404, '未找到该记录');
      return record;
    };
    const insert = async (kind, value) => {
      const id = randomUUID();
      await tx.query(
        'INSERT INTO entity(tenant_id,id,kind,data) VALUES($1,$2,$3,$4)',
        [actor.tenant, id, kind, JSON.stringify(value)],
      );
      return id;
    };
    const update = (id, patch) =>
      tx.query('UPDATE entity SET data=data || $2::jsonb WHERE id=$1', [
        id,
        JSON.stringify(patch),
      ]);
    const ledger = (student, reference, units) =>
      tx.query(
        'INSERT INTO ledger(tenant_id,id,student_id,reference_id,units) VALUES($1,$2,$3,$4,$5)',
        [actor.tenant, randomUUID(), student, reference, units],
      );

    switch (action) {
      case 'lead':
        await insert('lead', { ...data, stage: 0 });
        break;
      case 'advance': {
        const lead = get(data.id, 'lead');
        if (lead.stage >= 2) conflict('请从已试听线索办理报名');
        await update(lead.id, { stage: lead.stage + 1 });
        break;
      }
      case 'enroll': {
        const lead = get(data.leadId, 'lead');
        if (lead.stage !== 2) conflict('只有已试听的线索可办理报名');
        get(data.classId, 'class');
        const studentId = await insert('student', {
          name: lead.name,
          level: data.level,
          classId: data.classId,
        });
        await update(lead.id, { stage: 3, studentId });
        break;
      }
      case 'student':
        get(data.classId, 'class');
        await insert('student', data);
        break;
      case 'course':
        await insert('course', data);
        break;
      case 'class':
        get(data.courseId, 'course');
        await insert('class', data);
        break;
      case 'session':
      case 'reschedule': {
        const original =
          action === 'reschedule' ? get(data.sessionId, 'session') : null;
        if (original?.cancelledAt) conflict('课程已取消');
        const revision = original?.scheduleRevision ?? 0;
        if (original && revision !== data.expectedRevision)
          conflict('课程时间已更新，请刷新后再编辑');
        const target = get(original?.classId ?? data.classId, 'class');
        const from = Date.parse(data.start);
        const to = Date.parse(data.end);
        if (to <= from || to - from > 8 * 3_600_000)
          conflict('课程结束时间须晚于开始时间，且跨度最多 8 小时');
        if (original) {
          const now = Date.now();
          if (
            Date.parse(original.start) <= now ||
            records.some(
              (record) =>
                record.kind === 'attendance' &&
                record.sessionId === original.id,
            )
          )
            conflict('已开始或已结算的课程不可改期');
          if (from <= now) conflict('新的开始时间须晚于当前时间');
          if (
            from === Date.parse(original.start) &&
            to === Date.parse(original.end)
          )
            break;
        }
        for (const session of records.filter(
          (record) =>
            record.kind === 'session' &&
            record.id !== original?.id &&
            !record.cancelledAt &&
            Date.parse(record.start) < to &&
            Date.parse(record.end) > from,
        )) {
          const current = get(session.classId, 'class');
          if (
            current.id === target.id ||
            current.teacher === target.teacher ||
            (current.campus === target.campus && current.room === target.room)
          ) {
            conflict('该时间段的老师、教室或班级已有排课');
          }
        }
        if (original) {
          const start = new Date(from).toISOString();
          const end = new Date(to).toISOString();
          await update(original.id, {
            start,
            end,
            scheduleRevision: revision + 1,
          });
          await insert('scheduleChange', {
            sessionId: original.id,
            classId: original.classId,
            topic: original.topic,
            previousStart: original.start,
            previousEnd: original.end,
            start,
            end,
          });
        } else {
          await insert('session', data);
        }
        break;
      }
      case 'cancelSession': {
        const session = get(data.sessionId, 'session');
        const revision = session.scheduleRevision ?? 0;
        if (session.cancelledAt) conflict('课程已取消');
        if (revision !== data.expectedRevision)
          conflict('课程时间已更新，请刷新后再操作');
        const now = Date.now();
        if (
          Date.parse(session.start) <= now ||
          records.some(
            (record) =>
              record.kind === 'attendance' && record.sessionId === session.id,
          )
        )
          conflict('已开始或已结算的课程不可取消');
        await update(session.id, {
          cancelledAt: new Date(now).toISOString(),
          cancellationReason: data.reason,
          scheduleRevision: revision + 1,
        });
        for (const leave of records.filter(
          (record) =>
            record.kind === 'leave' &&
            record.sessionId === session.id &&
            record.status === '待审批',
        )) {
          await update(leave.id, { status: '课程已取消' });
        }
        await insert('scheduleChange', {
          sessionId: session.id,
          classId: session.classId,
          topic: session.topic,
          previousStart: session.start,
          previousEnd: session.end,
          cancellationReason: data.reason,
        });
        break;
      }
      case 'readScheduleChange': {
        const notice = get(data.noticeId, 'scheduleChange');
        const noticeClass = scheduleNoticeClass(records, actor.role);
        if (!noticeClass || notice.classId !== noticeClass)
          throw new Problem(404, '未找到该课务提醒');
        if (!notice.readBy?.[actor.role]) {
          await update(notice.id, {
            readBy: {
              ...notice.readBy,
              [actor.role]: new Date().toISOString(),
            },
          });
        }
        break;
      }
      case 'order': {
        get(data.studentId, 'student');
        const order = await insert('order', data);
        await ledger(data.studentId, order, data.hours);
        break;
      }
      case 'attendance': {
        const session = get(data.sessionId, 'session');
        if (actor.role === 'teacher' && session.classId !== demoClass) denied();
        if (session.cancelledAt) conflict('已取消的课程不可点名');
        if (Date.parse(session.start) > Date.now())
          conflict('课程开始后才可提交点名');
        if (
          records.some(
            (record) =>
              record.kind === 'attendance' && record.sessionId === session.id,
          )
        )
          conflict('本节课程已结算');
        const present = [...new Set(data.present)];
        for (const id of present) {
          if (get(id, 'student').classId !== session.classId)
            conflict('点名名单包含其他班级的学员');
          if (
            records.some(
              (record) =>
                record.kind === 'leave' &&
                record.sessionId === session.id &&
                record.studentId === id &&
                record.status === '已批准',
            )
          )
            conflict('点名名单包含已批准请假的学员');
          if ((balances[id] ?? 0) < 1)
            conflict('出勤学员课时不足，请先登记续费');
        }
        const attendance = await insert('attendance', {
          ...data,
          present,
          classId: session.classId,
        });
        for (const id of present) await ledger(id, attendance, -1);
        break;
      }
      case 'feedback':
      case 'leave': {
        const session = get(data.sessionId, 'session');
        if (get(data.studentId, 'student').classId !== session.classId)
          denied();
        if (actor.role === 'teacher' && session.classId !== demoClass) denied();
        if (actor.role === 'parent' && data.studentId !== demoStudent) denied();
        if (session.cancelledAt) conflict('课程已取消');
        if (action === 'leave' && Date.parse(session.start) <= Date.now())
          conflict('课程已经开始');
        if (action === 'feedback' && Date.parse(session.start) > Date.now())
          conflict('课程开始后才可发布反馈');
        if (
          records.some(
            (record) =>
              record.kind === action &&
              (action !== 'leave' || record.status !== '已撤回') &&
              record.studentId === data.studentId &&
              record.sessionId === session.id,
          )
        )
          conflict('已有同一课次的记录');
        await insert(
          action,
          action === 'leave' ? { ...data, status: '待审批' } : data,
        );
        break;
      }
      case 'withdrawLeave': {
        const leave = get(data.id, 'leave');
        if (leave.studentId !== demoStudent) denied();
        if (leave.status !== '待审批') conflict('这条申请已经处理');
        const session = get(leave.sessionId, 'session');
        if (session.cancelledAt || Date.parse(session.start) <= Date.now())
          conflict('仅可在开课前撤回申请');
        await update(leave.id, { status: '已撤回' });
        break;
      }
      case 'reviewLeave': {
        const leave = get(data.id, 'leave');
        if (leave.status !== '待审批') conflict('这条申请已经处理');
        if (
          data.approved &&
          records.some(
            (record) =>
              record.kind === 'attendance' &&
              record.sessionId === leave.sessionId,
          )
        )
          conflict('已结算课程的考勤无法通过请假修改');
        await update(leave.id, { status: data.approved ? '已批准' : '已驳回' });
        break;
      }
      case 'assignment': {
        if (actor.role === 'teacher' && data.classId !== demoClass) denied();
        get(data.classId, 'class');
        if (Date.parse(data.dueAt) <= Date.now())
          conflict('截止时间须晚于当前时间');
        await insert('assignment', data);
        break;
      }
      case 'submission': {
        const student = get(demoStudent, 'student');
        const assignment = records.find(
          (record) =>
            record.kind === 'assignment' &&
            record.id === data.assignmentId &&
            record.classId === student.classId,
        );
        if (!assignment) throw new Problem(404, '未找到该作业');
        if (Date.parse(assignment.dueAt) <= Date.now()) conflict('作业已截止');
        if (
          records.some(
            (record) =>
              record.kind === 'submission' &&
              record.assignmentId === assignment.id &&
              record.studentId === student.id,
          )
        )
          conflict('这份作业已提交');
        const normalize = (answer) =>
          answer
            .trim()
            .replace(/，/gu, ',')
            .replace(/\s*,\s*/gu, ',');
        await insert('submission', {
          assignmentId: assignment.id,
          classId: assignment.classId,
          studentId: student.id,
          answer: data.answer,
          correct: normalize(data.answer) === normalize(assignment.answer),
        });
        break;
      }
      case 'reviewSubmission': {
        const submission = records.find(
          (record) =>
            record.kind === 'submission' &&
            record.id === data.submissionId &&
            (actor.role === 'admin' || record.classId === demoClass),
        );
        if (!submission) throw new Problem(404, '未找到该作业提交');
        const revision = submission.reviewRevision ?? 0;
        if (revision !== data.expectedRevision)
          conflict('评语已更新，请刷新后再编辑');
        await update(submission.id, {
          reviewComment: data.comment,
          reviewedAt: new Date().toISOString(),
          reviewRevision: revision + 1,
        });
        break;
      }
      case 'exercise': {
        if (data.studentId !== demoStudent) denied();
        get(data.studentId, 'student');
        const correct = data.answer.replace(/\s/g, '') === '0,1,2';
        await insert('exercise', { studentId: data.studentId, correct });
        break;
      }
    }
    await tx.query(
      'INSERT INTO journal(tenant_id,request_id,actor,action,fingerprint) VALUES($1,$2,$3,$4,$5)',
      [actor.tenant, requestId, actor.role, action, fingerprint],
    );
    return { ok: true };
  });
}
