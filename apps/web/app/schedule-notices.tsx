import { formatTime, type Entry } from './model';

export function ScheduleNotices({
  changes,
  onRead,
  busy,
}: {
  changes: Entry[];
  onRead: (id: string) => void;
  busy: boolean;
}) {
  if (!changes.length)
    return <p className="empty">暂无符合条件的课务变更记录</p>;

  return (
    <ul className="schedule-notices">
      {changes.map((change) => (
        <li key={change.id}>
          <div className="schedule-notice-heading">
            <strong>
              {change.topic}
              {change.cancellationReason ? ' · 已取消' : ''}
            </strong>
            <small>{formatTime(change.createdAt)} 更新</small>
            <span className={`pill ${change.readAt ? 'green' : 'blue'}`}>
              {change.readAt ? '已读' : '未读'}
            </span>
          </div>
          <dl>
            <div>
              <dt>原时间</dt>
              <dd>
                {formatTime(change.previousStart)} 至{' '}
                {formatTime(change.previousEnd)}
              </dd>
            </div>
            {change.cancellationReason ? (
              <div>
                <dt>取消原因</dt>
                <dd>{change.cancellationReason}</dd>
              </div>
            ) : (
              <div>
                <dt>新时间</dt>
                <dd>
                  {formatTime(change.start)} 至 {formatTime(change.end)}
                </dd>
              </div>
            )}
          </dl>
          {!change.readAt && (
            <button
              className="text-button schedule-read"
              disabled={busy}
              onClick={() => onRead(change.id)}
            >
              标记已读
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
