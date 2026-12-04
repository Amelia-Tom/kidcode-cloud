'use client';
import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { DialogState, Entry, Snapshot } from './model';

const titles: Record<string, string> = {
  assignment: '布置作业',
  reviewSubmission: '作业讲评',
  lead: '新建线索',
  enroll: '办理报名',
  student: '新增学员',
  course: '新建课程',
  class: '新建班级',
  session: '新增排课',
  reschedule: '调整上课时间',
  cancelSession: '取消课程',
  order: '登记课时订单',
  attendance: '课堂点名',
  feedback: '发布课后反馈',
  leave: '申请请假',
};
function localDate(value: FormDataEntryValue | null) {
  return new Date(`${String(value)}:00+08:00`).toISOString();
}

function beijingInput(value?: string) {
  return value
    ? new Date(Date.parse(value) + 8 * 3_600_000).toISOString().slice(0, 16)
    : undefined;
}

export function CommandDialog({
  state,
  data,
  close,
  save,
}: {
  state: DialogState;
  data: Snapshot;
  close: () => void;
  save: (action: string, data: object, key: string) => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef({ fingerprint: '', key: '' });
  const titleId = useId();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { action, entry } = state;
  const records = (kind: string) =>
    data.records.filter((record) => record.kind === kind);
  const roster =
    action === 'order'
      ? records('student')
      : records('student').filter(
          (student) => student.classId === entry?.classId,
        );
  const option = (item: Entry) => (
    <option key={item.id} value={item.id}>
      {item.name}
    </option>
  );
  const field = (name: string, label: string, placeholder: string) => (
    <label>
      {label}
      <input name={name} placeholder={placeholder} maxLength={80} required />
    </label>
  );
  const select = (name: string, label: string, options: React.ReactNode) => (
    <label>
      {label}
      <select aria-label={label} name={name} required defaultValue="">
        <option value="" disabled>
          请选择
        </option>
        {options}
      </select>
    </label>
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    let payload: Record<string, unknown> = {};
    try {
      const fields = new FormData(event.currentTarget);
      payload = Object.fromEntries(fields);
      if (action === 'session' || action === 'reschedule') {
        payload.start = localDate(fields.get('start'));
        payload.end = localDate(fields.get('end'));
      }
      if (action === 'assignment')
        payload.dueAt = localDate(fields.get('dueAt'));
      if (action === 'order') {
        payload.hours = Number(fields.get('hours'));
        const [yuan, fraction = ''] = String(fields.get('amount')).split('.');
        payload.cents = Number(yuan) * 100 + Number(fraction.padEnd(2, '0'));
        delete payload.amount;
      }
      if (action === 'attendance')
        payload = { present: fields.getAll('present') };
      if (entry && action === 'reviewSubmission') {
        payload.submissionId = entry.id;
        payload.expectedRevision = entry.reviewRevision ?? 0;
      } else if (entry)
        payload[action === 'enroll' ? 'leadId' : 'sessionId'] = entry.id;
      if (action === 'reschedule' || action === 'cancelSession')
        payload.expectedRevision = entry?.scheduleRevision ?? 0;
      const fingerprint = JSON.stringify(payload);
      if (request.current.fingerprint !== fingerprint)
        request.current = { fingerprint, key: crypto.randomUUID() };
      await save(action, payload, request.current.key);
      close();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '提交失败');
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      className="business-sheet"
      aria-labelledby={titleId}
      ref={(element) => {
        dialog.current = element;
        if (element && !element.open) element.showModal();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog-head">
          <div>
            <h2 id={titleId}>{titles[action]}</h2>
            {entry && action === 'reviewSubmission' ? (
              <p>
                {
                  data.records.find((record) => record.id === entry.studentId)
                    ?.name
                }{' '}
                ·{' '}
                {
                  data.records.find(
                    (record) => record.id === entry.assignmentId,
                  )?.name
                }
              </p>
            ) : (
              entry && <p>{entry.topic ?? entry.name}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="关闭表单"
            className="icon-button"
            disabled={busy}
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        <div className="form-body">
          {action === 'reviewSubmission' && (
            <>
              <p className="assignment-description">
                学生答案：{entry?.answer}
              </p>
              <label>
                老师评语
                <textarea
                  name="comment"
                  required
                  maxLength={1000}
                  rows={5}
                  defaultValue={entry?.reviewComment}
                />
              </label>
              <p className="hint">保存后，学生和关联家长可以查看这条评语。</p>
            </>
          )}
          {action === 'assignment' && (
            <>
              {select('classId', '布置班级', records('class').map(option))}
              {field('name', '作业标题', '例如 循环从几开始')}
              <label>
                题目说明
                <textarea
                  name="description"
                  required
                  maxLength={1000}
                  rows={2}
                />
              </label>
              <label>
                Python 代码
                <textarea
                  name="code"
                  required
                  maxLength={2000}
                  rows={4}
                  spellCheck={false}
                />
              </label>
              <label>
                标准输出
                <input
                  name="answer"
                  required
                  maxLength={500}
                  placeholder="多项输出用逗号分隔"
                />
              </label>
              <label>
                截止时间（北京时间）
                <input type="datetime-local" name="dueAt" required />
              </label>
            </>
          )}
          {action === 'lead' && (
            <>
              {field('name', '学员昵称', '例如 小满')}
              {select(
                'source',
                '线索来源',
                ['家长转介绍', '官网预约', '到店咨询', '社区活动'].map(
                  (source) => <option key={source}>{source}</option>,
                ),
              )}
              {select(
                'course',
                '意向课程',
                records('course').map((course) => (
                  <option key={course.id}>{course.name}</option>
                )),
              )}
            </>
          )}
          {['student', 'enroll'].includes(action) && (
            <>
              {action === 'student' && field('name', '学员昵称', '例如 小满')}
              {select(
                'level',
                '年龄段',
                ['小学低年级', '小学高年级', '初中'].map((level) => (
                  <option key={level}>{level}</option>
                )),
              )}
              {select('classId', '所属班级', records('class').map(option))}
            </>
          )}
          {action === 'course' && (
            <>
              {field('name', '课程名称', '例如 Python 创意编程')}
              {field('track', '课程方向', '例如 Python')}
              <label>
                课程介绍
                <textarea name="description" required maxLength={1000} />
              </label>
            </>
          )}
          {action === 'class' && (
            <>
              {field('name', '班级名称', '例如 Python 进阶 A 班')}
              {select('courseId', '关联课程', records('course').map(option))}
              {field('campus', '校区', '例如 滨江校区')}
              {field('teacher', '授课老师', '例如 林老师')}
              {field('room', '教室', '例如 创客教室 01')}
            </>
          )}
          {['session', 'reschedule'].includes(action) && (
            <>
              {action === 'session' && (
                <>
                  {select('classId', '授课班级', records('class').map(option))}
                  {field('topic', '课堂主题', '例如 循环与图形')}
                </>
              )}
              <label>
                开始时间（北京时间）
                <input
                  type="datetime-local"
                  name="start"
                  required
                  defaultValue={beijingInput(entry?.start)}
                />
              </label>
              <label>
                结束时间（北京时间）
                <input
                  type="datetime-local"
                  name="end"
                  required
                  defaultValue={beijingInput(entry?.end)}
                />
              </label>
            </>
          )}
          {action === 'cancelSession' && (
            <>
              <label>
                取消原因
                <textarea name="reason" required maxLength={1000} rows={4} />
              </label>
              <p className="hint">
                取消后会通知老师和家长。该课次停止点名与扣课，待审批的请假申请会自动关闭。
              </p>
            </>
          )}
          {action === 'reschedule' && (
            <p className="hint">改期后，已有请假申请和审批结果仍关联本课次。</p>
          )}
          {action === 'order' && (
            <>
              {select('studentId', '购买学员', roster.map(option))}
              <label>
                课时数量
                <input name="hours" type="number" min="1" max="999" required />
              </label>
              <label>
                实收金额（元）
                <input
                  name="amount"
                  inputMode="decimal"
                  pattern="[0-9]{1,6}(\.[0-9]{1,2})?"
                  required
                  placeholder="例如 960.00"
                />
              </label>
              <p className="hint">
                用于登记已确认的线下收款，保存后增加对应学员的课时余额。
              </p>
            </>
          )}
          {action === 'attendance' && (
            <>
              <p className="hint">
                勾选实际到课的学员。提交后，每位到课学员扣减 1 课时。
              </p>
              {roster.length ? (
                roster.map((student) => (
                  <label className="check-field" key={student.id}>
                    <input type="checkbox" name="present" value={student.id} />
                    {student.name}
                    <small>{data.balances[student.id] ?? 0} 课时</small>
                  </label>
                ))
              ) : (
                <p>该班暂无学员。</p>
              )}
            </>
          )}
          {['feedback', 'leave'].includes(action) && (
            <>
              {select('studentId', '学员', roster.map(option))}
              <label>
                {action === 'feedback' ? '反馈内容' : '请假原因'}
                <textarea
                  name={action === 'feedback' ? 'body' : 'reason'}
                  required
                  maxLength={1000}
                  rows={4}
                />
              </label>
            </>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="dialog-foot">
          <button
            className="button"
            type="button"
            onClick={close}
            disabled={busy}
          >
            取消
          </button>
          <button className="button primary" disabled={busy}>
            {busy
              ? '提交中…'
              : action === 'cancelSession'
                ? '确认取消课程'
                : '确认提交'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
