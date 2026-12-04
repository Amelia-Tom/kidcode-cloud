import { z } from 'zod';

export const roles = ['admin', 'teacher', 'student', 'parent', 'ops'];
export const tenants = ['xinghe', 'qiming'];
const title = z.string().trim().min(1).max(80);
const id = z.string().uuid();
const note = z.string().trim().min(1).max(1000);
const hours = z.number().int().min(1).max(999);
const date = z.string().datetime({ offset: true });
export const commands = {
  lead: z.object({
    name: title,
    source: z.enum(['家长转介绍', '官网预约', '到店咨询', '社区活动']),
    course: title,
  }),
  advance: z.object({ id }),
  enroll: z.object({
    leadId: id,
    classId: id,
    level: z.enum(['小学低年级', '小学高年级', '初中']),
  }),
  student: z.object({
    name: title,
    level: z.enum(['小学低年级', '小学高年级', '初中']),
    classId: id,
  }),
  course: z.object({ name: title, track: title, description: note }),
  class: z.object({
    name: title,
    courseId: id,
    campus: title,
    teacher: title,
    room: title,
  }),
  session: z.object({ classId: id, topic: title, start: date, end: date }),
  readScheduleChange: z.object({ noticeId: id }),
  cancelSession: z.object({
    sessionId: id,
    reason: note,
    expectedRevision: z.number().int().nonnegative(),
  }),
  reschedule: z.object({
    sessionId: id,
    start: date,
    end: date,
    expectedRevision: z.number().int().nonnegative(),
  }),
  order: z.object({
    studentId: id,
    hours,
    cents: z.number().int().min(1).max(10000000),
  }),
  attendance: z.object({ sessionId: id, present: z.array(id).max(150) }),
  feedback: z.object({ sessionId: id, studentId: id, body: note }),
  leave: z.object({ sessionId: id, studentId: id, reason: note }),
  withdrawLeave: z.object({ id }),
  reviewLeave: z.object({ id, approved: z.boolean() }),
  assignment: z.object({
    classId: id,
    name: title,
    description: note,
    code: z.string().trim().min(1).max(2000),
    answer: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .refine((value) => /\S/u.test(value)),
    dueAt: date,
  }),
  submission: z.object({
    assignmentId: id,
    answer: z.string().trim().min(1).max(500),
  }),
  reviewSubmission: z.object({
    submissionId: id,
    comment: note,
    expectedRevision: z.number().int().nonnegative(),
  }),
  exercise: z.object({ studentId: id, answer: z.string().trim().max(500) }),
};
