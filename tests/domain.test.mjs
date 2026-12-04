import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { before, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { migration, scoped } from '../packages/db/index.mjs';
import { execute, overview } from '../packages/domain/index.mjs';
import { demoClass, demoStudent, seed } from '../packages/domain/seed.mjs';

const db = new PGlite();
const admin = { role: 'admin', tenant: 'xinghe' };
const parent = { ...admin, role: 'parent' };
const teacher = { ...admin, role: 'teacher' };
const student = { ...admin, role: 'student' };
const run = (actor, action, data, key = randomUUID()) =>
  execute(db, actor, action, data, key);
const pastSession = '00000000-0000-4000-8000-000000000409';
const futureSession = '00000000-0000-4000-8000-000000000401';
const otherStudent = '00000000-0000-4000-8000-000000000102';

before(async () => {
  await db.exec(await migration());
  await seed(db);
});

test('招生阶段可以向前推进，订单并发重试只记一次', async () => {
  const key = randomUUID();
  const sale = { studentId: demoStudent, hours: 4, cents: 40000 };
  await run(admin, 'lead', {
    name: '并发测试',
    source: '官网预约',
    course: 'Python',
  });
  const lead = (await overview(db, admin)).records.find(
    (record) => record.name === '并发测试',
  );
  await run(admin, 'advance', { id: lead.id });
  await run(admin, 'advance', { id: lead.id });
  await run(admin, 'enroll', {
    leadId: lead.id,
    classId: demoClass,
    level: '小学高年级',
  });
  await assert.rejects(
    run(admin, 'enroll', {
      leadId: lead.id,
      classId: demoClass,
      level: '小学高年级',
    }),
    { status: 409 },
  );
  await Promise.all([
    run(admin, 'order', sale, key),
    run(admin, 'order', sale, key),
  ]);
  const result = await overview(db, admin);
  const enrolled = result.records.find((record) => record.id === lead.id);
  assert.equal(enrolled.stage, 3);
  assert.equal(
    result.records.find((record) => record.id === enrolled.studentId).name,
    lead.name,
  );
  assert.equal(result.balances[demoStudent], 12);
  assert.equal(
    result.records.filter(
      (record) => record.kind === 'order' && record.cents === 40000,
    ).length,
    1,
  );
  await assert.rejects(run(admin, 'order', { ...sale, hours: 5 }, key), {
    status: 409,
  });
});

test('同班、同一教师和同校区同一教室不能重叠排课', async () => {
  const entries = (await overview(db, admin)).records;
  const session = entries.find((record) => record.id === futureSession);
  const course = entries.find((record) => record.kind === 'course');
  const classroom = entries.find((record) => record.id === demoClass);
  const time = { topic: '冲突测试', start: session.start, end: session.end };
  await assert.rejects(run(admin, 'session', { ...time, classId: demoClass }), {
    status: 409,
  });
  for (const [name, teacherName, room] of [
    ['同师班', classroom.teacher, '其他教室'],
    ['同室班', '王老师', classroom.room],
  ]) {
    await run(admin, 'class', {
      name,
      courseId: course.id,
      teacher: teacherName,
      campus: classroom.campus,
      room,
    });
    const added = (await overview(db, admin)).records.find(
      (record) => record.name === name,
    );
    await assert.rejects(
      run(admin, 'session', { ...time, classId: added.id }),
      { status: 409 },
    );
  }
});

test('点名结算原子扣课时，重复提交和越范围提交被阻断', async () => {
  const key = randomUUID();
  await assert.rejects(
    run(teacher, 'attendance', {
      sessionId: pastSession,
      present: [demoStudent, '00000000-0000-4000-8000-000000000104'],
    }),
    { status: 409 },
  );
  assert.equal((await overview(db, parent)).balances[demoStudent], 12);
  const attendance = {
    sessionId: pastSession,
    present: [demoStudent, demoStudent],
  };
  await Promise.all([
    run(teacher, 'attendance', attendance, key),
    run(teacher, 'attendance', attendance, key),
  ]);
  assert.equal((await overview(db, parent)).balances[demoStudent], 11);
  await assert.rejects(run(teacher, 'attendance', attendance), { status: 409 });
});

test('反馈和请假遵守家庭关系，学生只看到个人学习数据', async () => {
  await run(teacher, 'feedback', {
    sessionId: pastSession,
    studentId: demoStudent,
    body: '独立完成循环练习。',
  });
  await run(teacher, 'feedback', {
    sessionId: pastSession,
    studentId: otherStudent,
    body: '继续练习。',
  });
  await assert.rejects(
    run(parent, 'leave', {
      sessionId: futureSession,
      studentId: otherStudent,
      reason: '家中有事',
    }),
    { status: 403 },
  );
  await run(parent, 'leave', {
    sessionId: futureSession,
    studentId: demoStudent,
    reason: '家中有事',
  });
  const first = (await overview(db, parent)).records.find(
    (r) => r.kind === 'leave',
  );
  await assert.rejects(run(teacher, 'withdrawLeave', { id: first.id }), {
    status: 403,
  });
  await run(parent, 'withdrawLeave', { id: first.id });
  await assert.rejects(
    run(admin, 'reviewLeave', { id: first.id, approved: true }),
    { status: 409 },
  );
  assert.equal(
    (await overview(db, parent)).records.find((r) => r.id === first.id).status,
    '已撤回',
  );
  await run(parent, 'leave', {
    sessionId: futureSession,
    studentId: demoStudent,
    reason: '重新提交',
  });
  const leave = (await overview(db, admin)).records.find(
    (record) => record.kind === 'leave' && record.status === '待审批',
  );
  await run(admin, 'reviewLeave', { id: leave.id, approved: true });
  const family = (await overview(db, parent)).records;
  assert.equal(
    family.find((record) => record.id === leave.id).status,
    '已批准',
  );
  assert.equal(family.filter((record) => record.kind === 'feedback').length, 1);
  assert.ok(!family.some((record) => record.id === otherStudent));
  await run(student, 'exercise', { studentId: demoStudent, answer: '0, 1, 2' });
  const learning = (await overview(db, student)).records;
  assert.equal(
    learning.find((record) => record.kind === 'exercise').correct,
    true,
  );
  assert.ok(
    !learning.some((record) =>
      ['order', 'feedback', 'lead', 'attendance'].includes(record.kind),
    ),
  );
  assert.deepEqual(await overview(db, { ...admin, role: 'ops' }), {
    records: [],
    balances: {},
  });
});

test('班级作业隔离、隐藏标准输出，重复提交保持幂等', async () => {
  const otherClass = '00000000-0000-4000-8000-000000000202';
  const task = {
    classId: demoClass,
    name: '循环的结果',
    description: '预测输出',
    code: 'for i in range(3): print(i)',
    answer: '0,1,2',
    dueAt: new Date(Date.now() + 60_000).toISOString(),
  };
  await assert.rejects(
    run(teacher, 'assignment', { ...task, classId: otherClass }),
    { status: 403 },
  );
  await assert.rejects(
    run(teacher, 'assignment', { ...task, dueAt: new Date(0).toISOString() }),
    { status: 409 },
  );
  await run(teacher, 'assignment', task);
  await run(admin, 'assignment', {
    ...task,
    name: '另一班作业',
    classId: otherClass,
  });
  const teacherRecords = (await overview(db, teacher)).records;
  const assignment = teacherRecords.find(
    (record) => record.kind === 'assignment',
  );
  const otherAssignment = (await overview(db, admin)).records.find(
    (record) => record.name === '另一班作业',
  );
  assert.equal(assignment.answer, '0,1,2');
  assert.ok(!teacherRecords.some((record) => record.id === otherAssignment.id));
  const studentRecords = (await overview(db, student)).records;
  assert.ok(
    !Object.hasOwn(
      studentRecords.find((record) => record.id === assignment.id),
      'answer',
    ),
  );
  await assert.rejects(
    run(student, 'submission', {
      assignmentId: otherAssignment.id,
      answer: '0,1,2',
    }),
    { status: 404 },
  );
  await assert.rejects(
    run({ ...student, tenant: 'qiming' }, 'submission', {
      assignmentId: assignment.id,
      answer: '0,1,2',
    }),
    { status: 404 },
  );
  const key = randomUUID();
  const submission = { assignmentId: assignment.id, answer: '0， 1，2' };
  await Promise.all([
    run(student, 'submission', submission, key),
    run(student, 'submission', submission, key),
  ]);
  await assert.rejects(run(student, 'submission', submission), { status: 409 });
  for (const actor of [teacher, student]) {
    const results = (await overview(db, actor)).records.filter(
      (record) => record.kind === 'submission',
    );
    assert.equal(results.length, 1);
    assert.equal(results[0].correct, true);
  }
  const peerSubmission = randomUUID();
  await scoped(db, admin.tenant, (tx) =>
    tx.query(
      "INSERT INTO entity(tenant_id,id,kind,data) VALUES($1,$2,'submission',$3)",
      [
        admin.tenant,
        peerSubmission,
        JSON.stringify({
          assignmentId: assignment.id,
          classId: demoClass,
          studentId: otherStudent,
          answer: '0,1',
          correct: false,
          reviewComment: '同班另一位学生的评语',
        }),
      ],
    ),
  );
  const family = (await overview(db, parent)).records;
  assert.ok(!family.some((record) => record.id === peerSubmission));
  const familyTask = family.find((record) => record.id === assignment.id);
  const familyResult = family.find((record) => record.kind === 'submission');
  assert.equal(familyTask.name, task.name);
  assert.equal(familyTask.dueAt, task.dueAt);
  assert.ok(!Object.hasOwn(familyTask, 'answer'));
  assert.ok(!Object.hasOwn(familyTask, 'code'));
  assert.ok(!family.some((record) => record.id === otherAssignment.id));
  assert.equal(familyResult.correct, true);
  assert.ok(!Object.hasOwn(familyResult, 'answer'));
  assert.ok(
    !(await overview(db, { ...parent, tenant: 'qiming' })).records.some(
      (record) => record.id === assignment.id,
    ),
  );
  await assert.rejects(run(parent, 'submission', submission), { status: 403 });
});

test('作业评语仅由有权限的老师维护，旧版本和跨机构写入被阻断', async () => {
  const submission = (await overview(db, student)).records.find(
    (record) => record.kind === 'submission',
  );
  const draft = {
    submissionId: submission.id,
    comment: '循环次数判断正确。',
    expectedRevision: 0,
  };
  await assert.rejects(run(student, 'reviewSubmission', draft), {
    status: 403,
  });
  await assert.rejects(
    run({ ...teacher, tenant: 'qiming' }, 'reviewSubmission', draft),
    { status: 404 },
  );
  const otherSubmission = randomUUID();
  await scoped(db, admin.tenant, (tx) =>
    tx.query(
      "INSERT INTO entity(tenant_id,id,kind,data) VALUES($1,$2,'submission',$3)",
      [
        admin.tenant,
        otherSubmission,
        JSON.stringify({ classId: '00000000-0000-4000-8000-000000000202' }),
      ],
    ),
  );
  await assert.rejects(
    run(teacher, 'reviewSubmission', {
      ...draft,
      submissionId: otherSubmission,
    }),
    { status: 404 },
  );
  const key = randomUUID();
  await run(teacher, 'reviewSubmission', draft, key);
  await run(teacher, 'reviewSubmission', draft, key);
  await assert.rejects(
    run(admin, 'reviewSubmission', { ...draft, comment: '会覆盖旧内容' }),
    { status: 409 },
  );
  await run(teacher, 'reviewSubmission', {
    ...draft,
    comment: '再试试带步长的循环。',
    expectedRevision: 1,
  });
  const reviewed = (await overview(db, student)).records.find(
    (record) => record.id === submission.id,
  );
  assert.equal(reviewed.reviewComment, '再试试带步长的循环。');
  assert.equal(reviewed.reviewRevision, 2);
  assert.equal(reviewed.correct, submission.correct);
  assert.equal(reviewed.answer, submission.answer);
  assert.ok(Number.isFinite(Date.parse(reviewed.reviewedAt)));
  const family = (await overview(db, parent)).records;
  const familyReview = family.find((record) => record.id === submission.id);
  assert.equal(familyReview.reviewComment, reviewed.reviewComment);
  assert.ok(!Object.hasOwn(familyReview, 'reviewRevision'));
  assert.ok(!family.some((record) => record.id === otherSubmission));
});

test('教务改期沿用冲突检测，保留课次和请假，并拒绝旧版本', async () => {
  const at = (hours) => new Date(Date.now() + hours * 3_600_000).toISOString();
  await run(admin, 'session', {
    classId: demoClass,
    topic: '改期测试',
    start: at(240),
    end: at(241),
  });
  const original = (await overview(db, admin)).records.find(
    (record) => record.topic === '改期测试',
  );
  await run(parent, 'leave', {
    sessionId: original.id,
    studentId: demoStudent,
    reason: '家庭安排',
  });
  const change = {
    sessionId: original.id,
    start: at(240.5),
    end: at(241.5),
    expectedRevision: 0,
  };
  const collision = (await overview(db, admin)).records.find(
    (record) => record.id === '00000000-0000-4000-8000-000000000401',
  );
  await assert.rejects(run(teacher, 'reschedule', change), { status: 403 });
  await assert.rejects(
    run({ ...admin, tenant: 'qiming' }, 'reschedule', change),
    { status: 404 },
  );
  await assert.rejects(
    run(admin, 'reschedule', { ...change, sessionId: pastSession }),
    { status: 409 },
  );
  await assert.rejects(
    run(admin, 'reschedule', { ...change, start: at(-2), end: at(-1) }),
    { status: 409 },
  );
  await assert.rejects(
    run(admin, 'reschedule', {
      ...change,
      start: collision.start,
      end: collision.end,
    }),
    { status: 409 },
  );
  const key = randomUUID();
  await Promise.all([
    run(admin, 'reschedule', change, key),
    run(admin, 'reschedule', change, key),
  ]);
  await assert.rejects(
    run(admin, 'reschedule', { ...change, start: at(270), end: at(271) }),
    { status: 409 },
  );
  for (const actor of [admin, teacher, parent, student]) {
    const updated = (await overview(db, actor)).records.find(
      (record) => record.id === original.id,
    );
    assert.equal(updated.start, change.start);
    assert.equal(updated.end, change.end);
    assert.equal(updated.scheduleRevision, 1);
    assert.equal(updated.topic, original.topic);
  }
  const leave = (await overview(db, parent)).records.find(
    (record) => record.kind === 'leave' && record.sessionId === original.id,
  );
  assert.equal(leave.status, '待审批');
  const notices = async (actor) =>
    (await overview(db, actor)).records.filter(
      (record) =>
        record.kind === 'scheduleChange' && record.sessionId === original.id,
    );
  for (const actor of [admin, teacher, parent]) {
    const [notice, ...duplicates] = await notices(actor);
    assert.equal(notice.previousStart, original.start);
    assert.equal(notice.previousEnd, original.end);
    assert.equal(notice.start, change.start);
    assert.equal(notice.end, change.end);
    assert.equal(duplicates.length, 0);
  }
  assert.equal((await notices({ ...parent, tenant: 'qiming' })).length, 0);
  assert.equal((await notices(student)).length, 0);
  await run(admin, 'reschedule', { ...change, expectedRevision: 1 });
  assert.equal((await notices(parent)).length, 1);
  const secondChange = {
    ...change,
    start: at(270),
    end: at(271),
    expectedRevision: 1,
  };
  await run(admin, 'reschedule', secondChange);
  const history = await notices(parent);
  assert.equal(history.length, 2);
  assert.ok(
    history.some(
      (notice) =>
        notice.previousStart === change.start &&
        notice.start === secondChange.start,
    ),
  );

  const otherClass = '00000000-0000-4000-8000-000000000202';
  await run(admin, 'session', {
    classId: otherClass,
    topic: '另一班改期',
    start: at(300),
    end: at(301),
  });
  const otherSession = (await overview(db, admin)).records.find(
    (record) => record.topic === '另一班改期',
  );
  await run(admin, 'reschedule', {
    sessionId: otherSession.id,
    start: at(302),
    end: at(303),
    expectedRevision: 0,
  });
  for (const actor of [teacher, parent]) {
    assert.ok(
      !(await overview(db, actor)).records.some(
        (record) =>
          record.kind === 'scheduleChange' &&
          record.sessionId === otherSession.id,
      ),
    );
  }
  const [unread] = await notices(parent);
  assert.equal(unread.readAt, null);
  const receipt = { noticeId: unread.id };
  await assert.rejects(run(student, 'readScheduleChange', receipt), {
    status: 403,
  });
  await assert.rejects(
    run({ ...parent, tenant: 'qiming' }, 'readScheduleChange', receipt),
    { status: 404 },
  );
  const restrictedNotice = (await overview(db, admin)).records.find(
    (record) =>
      record.kind === 'scheduleChange' && record.sessionId === otherSession.id,
  );
  await assert.rejects(
    run(teacher, 'readScheduleChange', { noticeId: restrictedNotice.id }),
    { status: 404 },
  );
  await run(parent, 'readScheduleChange', receipt);
  const read = async (actor) =>
    (await notices(actor)).find((notice) => notice.id === unread.id);
  const familyReceipt = await read(parent);
  assert.ok(Number.isFinite(Date.parse(familyReceipt.readAt)));
  assert.ok(!Object.hasOwn(familyReceipt, 'readBy'));
  assert.equal((await read(teacher)).readAt, null);
  await Promise.all([
    run(parent, 'readScheduleChange', receipt),
    run(teacher, 'readScheduleChange', receipt),
  ]);
  assert.equal((await read(parent)).readAt, familyReceipt.readAt);
  assert.ok(Number.isFinite(Date.parse((await read(teacher)).readAt)));
  assert.equal(
    (await notices(parent)).filter((notice) => notice.readAt === null).length,
    1,
  );
});

test('取消未开始的课程释放排课时段，关闭待审批请假且不扣课', async () => {
  const start = new Date(Date.now() + 20 * 86_400_000).toISOString();
  const end = new Date(Date.parse(start) + 3_600_000).toISOString();
  const course = { classId: demoClass, topic: '取消测试', start, end };
  await run(admin, 'session', course);
  const session = (await overview(db, admin)).records.find(
    (record) => record.topic === course.topic,
  );
  const application = {
    sessionId: session.id,
    studentId: demoStudent,
    reason: '家庭行程',
  };
  await run(parent, 'leave', application);
  const before = (await overview(db, parent)).balances[demoStudent];
  const cancellation = {
    sessionId: session.id,
    reason: '教室维护',
    expectedRevision: 0,
  };
  await assert.rejects(run(parent, 'cancelSession', cancellation), {
    status: 403,
  });
  await assert.rejects(
    run(admin, 'cancelSession', { ...cancellation, expectedRevision: 1 }),
    { status: 409 },
  );
  await assert.rejects(
    run(admin, 'cancelSession', { ...cancellation, sessionId: pastSession }),
    { status: 409 },
  );
  const key = randomUUID();
  await Promise.all([
    run(admin, 'cancelSession', cancellation, key),
    run(admin, 'cancelSession', cancellation, key),
  ]);
  await assert.rejects(
    run(teacher, 'attendance', {
      sessionId: session.id,
      present: [demoStudent],
    }),
    { status: 409 },
  );
  await assert.rejects(
    run(teacher, 'feedback', {
      sessionId: session.id,
      studentId: demoStudent,
      body: '反馈',
    }),
    { status: 409 },
  );
  await assert.rejects(run(parent, 'leave', application), { status: 409 });
  await assert.rejects(
    run(admin, 'reschedule', {
      sessionId: session.id,
      start,
      end,
      expectedRevision: 1,
    }),
    { status: 409 },
  );
  await run(admin, 'session', { ...course, topic: '重新腾出的时段' });
  const family = await overview(db, parent);
  assert.equal(family.balances[demoStudent], before);
  assert.equal(
    family.records.find(
      (record) => record.kind === 'leave' && record.sessionId === session.id,
    ).status,
    '课程已取消',
  );
  for (const actor of [parent, teacher]) {
    const notices = (await overview(db, actor)).records.filter(
      (record) =>
        record.kind === 'scheduleChange' && record.sessionId === session.id,
    );
    assert.equal(notices.length, 1);
    assert.equal(notices[0].cancellationReason, '教室维护');
    assert.equal(notices[0].readAt, null);
  }
  assert.ok(
    !(await overview(db, { ...parent, tenant: 'qiming' })).records.some(
      (record) => record.sessionId === session.id,
    ),
  );
});
