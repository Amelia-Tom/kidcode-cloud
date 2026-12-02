import { formatTime, type Entry } from './model';

export function Assignments({
  assignments,
  records,
  student,
  running,
  submit,
  review,
}: {
  assignments: Entry[];
  records: Entry[];
  student: boolean;
  running: boolean;
  review: (entry: Entry) => void;
  submit: (
    assignmentId: string,
    answer: FormDataEntryValue | null,
  ) => Promise<void>;
}) {
  if (!assignments.length)
    return <section className="panel empty">暂无符合条件的作业</section>;

  const names = new Map(records.map((entry) => [entry.id, entry.name]));
  const submissions = records.filter((entry) => entry.kind === 'submission');
  const students = records.filter((entry) => entry.kind === 'student');
  return (
    <div className="assignment-list">
      {[...assignments].reverse().map((assignment) => {
        const results = submissions.filter(
          (entry) => entry.assignmentId === assignment.id,
        );
        const closed = Date.parse(assignment.dueAt ?? '') <= Date.now();
        const own = results[0];
        const roster = students.filter(
          (entry) => entry.classId === assignment.classId,
        );
        return (
          <article className="panel assignment" key={assignment.id}>
            <header className="panel-head">
              <div>
                <h2>{assignment.name}</h2>
                <p>
                  {names.get(assignment.classId ?? '')} ·{' '}
                  {formatTime(assignment.dueAt)} 截止（北京时间）
                </p>
              </div>
              <span className={`pill ${closed ? 'orange' : 'green'}`}>
                {own && student ? '已提交' : closed ? '已截止' : '开放提交'}
              </span>
            </header>
            <div className="exercise">
              <p className="assignment-description">{assignment.description}</p>
              <pre>
                <code>{assignment.code}</code>
              </pre>
              {student ? (
                own ? (
                  <div>
                    <p>你的答案：{own.answer}</p>
                    <p className={own.correct ? 'success' : 'hint'}>
                      {own.correct ? '回答正确！' : '答案未匹配标准输出。'}
                    </p>
                    <Review entry={own} />
                  </div>
                ) : (
                  !closed && (
                    <form
                      className="assignment-form"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void submit(
                          assignment.id,
                          new FormData(event.currentTarget).get('answer'),
                        );
                      }}
                    >
                      <label>
                        你的答案
                        <input
                          name="answer"
                          required
                          maxLength={500}
                          placeholder="多项输出用逗号分隔"
                        />
                      </label>
                      <button className="button primary" disabled={running}>
                        提交作业
                      </button>
                    </form>
                  )
                )
              ) : (
                <details>
                  <summary>
                    提交情况（{results.length}/{roster.length}）
                  </summary>
                  <p>
                    待讲评{' '}
                    {results.filter((entry) => !entry.reviewComment).length} 份
                  </p>
                  <p>标准输出：{assignment.answer}</p>
                  {roster.length === 0 ? (
                    <p>班级暂无学员</p>
                  ) : (
                    <ul className="assignment-roster">
                      {roster.map((person) => {
                        const result = results.find(
                          (entry) => entry.studentId === person.id,
                        );
                        return (
                          <li key={person.id}>
                            <strong>{person.name}</strong>
                            <div>
                              <span>
                                {result
                                  ? `${result.correct ? '正确' : '未通过'} · ${result.answer}`
                                  : '待提交'}
                              </span>
                              {result && (
                                <>
                                  <Review entry={result} />
                                  <button
                                    className="text-button"
                                    onClick={() => review(result)}
                                  >
                                    {result.reviewComment
                                      ? '编辑评语'
                                      : '写评语'}
                                  </button>
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </details>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Review({ entry }: { entry: Entry }) {
  if (!entry.reviewComment) return null;

  return (
    <div className="assignment-review">
      <strong>老师评语</strong>
      <p>{entry.reviewComment}</p>
      <small>更新于 {formatTime(entry.reviewedAt)}（北京时间）</small>
    </div>
  );
}
