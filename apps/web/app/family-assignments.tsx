import { formatTime, type Entry } from './model';

export function familyAssignmentProgress(records: Entry[]) {
  const submitted = new Map(
    records
      .filter((entry) => entry.kind === 'submission')
      .map((entry) => [entry.assignmentId, entry]),
  );
  const now = Date.now();
  return records
    .filter((entry) => entry.kind === 'assignment')
    .map((assignment) => {
      const result = submitted.get(assignment.id);
      const due = Date.parse(assignment.dueAt ?? '');
      const state = result ? '已提交' : due <= now ? '逾期未交' : '待提交';
      return { assignment, result, state, due };
    })
    .sort(
      (a, b) =>
        Number(Boolean(a.result)) - Number(Boolean(b.result)) || a.due - b.due,
    );
}

export function FamilyAssignments({
  entries,
}: {
  entries: ReturnType<typeof familyAssignmentProgress>;
}) {
  if (!entries.length)
    return <section className="panel empty">暂无符合条件的作业</section>;

  return (
    <div className="assignment-list">
      {entries.map(({ assignment, result, state }) => (
        <article className="panel assignment" key={assignment.id}>
          <header className="panel-head">
            <div>
              <h2>{assignment.name}</h2>
              <p>{formatTime(assignment.dueAt)} 截止（北京时间）</p>
            </div>
            <span
              className={`pill ${result ? 'green' : state === '逾期未交' ? 'orange' : ''}`}
            >
              {state}
            </span>
          </header>
          {result && (
            <div className="exercise">
              <p>
                {result.correct ? '答案匹配标准输出' : '答案未匹配标准输出'} ·{' '}
                {formatTime(result.createdAt)} 提交
              </p>
              {result.reviewComment ? (
                <div className="assignment-review">
                  <strong>老师评语</strong>
                  <p>{result.reviewComment}</p>
                  <small>
                    更新于 {formatTime(result.reviewedAt)}（北京时间）
                  </small>
                </div>
              ) : (
                <p className="hint">待老师讲评</p>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
