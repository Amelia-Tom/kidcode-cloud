'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppearanceControl } from './appearance';
import { Assignments } from './assignments';
import { ScheduleNotices } from './schedule-notices';
import {
  FamilyAssignments,
  familyAssignmentProgress,
} from './family-assignments';
import { Brand, Hero } from './brand';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Code2,
  Command,
  GraduationCap,
  LayoutGrid,
  Settings2,
  Home,
  Layers3,
  LogOut,
  Menu,
  Plus,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CommandDialog } from './forms';
import { formatTime, money, roleNames, sortSessions, stages } from './model';
import type { DialogState, Entry, Role, Snapshot, Tenant } from './model';

const sections = [
  {
    title: '工作台',
    items: [{ id: 'overview', label: '教务总览', icon: Home }],
  },
  {
    title: '招生与学员',
    items: [
      { id: 'leads', label: '招生线索', icon: Users },
      { id: 'students', label: '学员档案', icon: GraduationCap },
    ],
  },
  {
    title: '排课与教学',
    items: [
      { id: 'schedule', label: '课程排课', icon: CalendarDays },
      { id: 'classes', label: '班级管理', icon: Layers3 },
      { id: 'courses', label: '课程资料', icon: BookOpen },
      { id: 'assignments', label: '班级作业', icon: Code2 },
      { id: 'leave', label: '请假审批', icon: ClipboardCheck },
    ],
  },
  {
    title: '财务',
    items: [{ id: 'billing', label: '订单与课时', icon: Wallet }],
  },
];
const roleSections = {
  teacher: [
    {
      title: '教学',
      items: [
        { id: 'overview', label: '教学工作台', icon: Home },
        { id: 'schedule', label: '我的课表', icon: CalendarDays },
        { id: 'scheduleChanges', label: '课务提醒', icon: CalendarDays },
        { id: 'feedback', label: '课后反馈', icon: ClipboardCheck },
        { id: 'assignments', label: '班级作业', icon: Code2 },
      ],
    },
  ],
  parent: [
    {
      title: '家校',
      items: [
        { id: 'overview', label: '家长首页', icon: Home },
        { id: 'familyAssignments', label: '作业进度', icon: BookOpen },
        { id: 'schedule', label: '孩子的课表', icon: CalendarDays },
        { id: 'scheduleChanges', label: '课务提醒', icon: CalendarDays },
        { id: 'feedback', label: '课后反馈', icon: ClipboardCheck },
        { id: 'billing', label: '课时与订单', icon: Wallet },
        { id: 'leave', label: '请假记录', icon: ClipboardCheck },
      ],
    },
  ],
  student: [
    {
      title: '学习',
      items: [
        { id: 'overview', label: '学习工作台', icon: Home },
        { id: 'assignments', label: '我的作业', icon: ClipboardCheck },
        { id: 'exercise', label: '编程练习', icon: Code2 },
        { id: 'schedule', label: '我的课表', icon: CalendarDays },
      ],
    },
  ],
  ops: [
    {
      title: '平台',
      items: [{ id: 'overview', label: '机构目录', icon: Building2 }],
    },
  ],
};
const tenants = { xinghe: '星河编程学院', qiming: '启明创客中心' };
const descriptions: Record<string, string> = {
  overview: '统筹排课、教学、学员与招生，帮助校区高效运营。',
  scheduleChanges: '查看课次改期或取消的详情和更新时间。',
  schedule: '查看班级课表、课堂点名及课程状态。',
  leads: '跟进意向学员，记录从首次接触到签约的进度。',
  students: '管理学员档案、所属班级和课时余额。',
  classes: '查看校区班级、授课老师与教室安排。',
  courses: '维护机构课程与教学方向。',
  billing: '登记收款并查看学员的课时余额。',
  leave: '查看课程请假申请及处理进度。',
  feedback: '查看老师发布的课堂学习记录。',
  familyAssignments: '查看孩子的作业截止时间、提交结果和老师评语。',
  assignments: '查看班级的 Python 输出题和提交记录。',
  exercise: '练习阅读 Python 循环，提交后查看结果。',
};
const createOptions: Record<string, [string, string]> = {
  leads: ['lead', '新建线索'],
  students: ['student', '新增学员'],
  schedule: ['session', '新增排课'],
  classes: ['class', '新建班级'],
  courses: ['course', '新建课程'],
  billing: ['order', '登记订单'],
};
const initial: Snapshot = {
  actor: { role: 'admin', tenant: 'xinghe' },
  tenantName: tenants.xinghe,
  records: [],
  balances: {},
};

async function api(action: string, input?: object, key?: string) {
  const response = await fetch(
    `/api/${action}`,
    input
      ? {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(key ? { 'Idempotency-Key': key } : {}),
          },
          body: JSON.stringify(input),
        }
      : { cache: 'no-store' },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '请求失败');
  return data;
}

const scheduleFilters = [
  { id: 'all', label: '全部' },
  { id: 'upcoming', label: '即将上课' },
  { id: 'ended', label: '已结束' },
  { id: 'cancelled', label: '已取消' },
] as const;
type ScheduleFilter = (typeof scheduleFilters)[number]['id'];

export function Workspace() {
  const [data, setData] = useState<Snapshot>(initial);
  const [page, setPage] = useState('overview');
  const [scheduleFilter, setScheduleFilter] = useState<ScheduleFilter>('all');
  const [query, setQuery] = useState('');
  const searchField = useRef<HTMLInputElement>(null);
  const [focusModules, setFocusModules] = useState(false);
  const [menu, setMenu] = useState<'tenant' | 'role' | null>(null);
  const [mobile, setMobile] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [status, setStatus] = useState({ text: '', error: false });
  const [loaded, setLoaded] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [running, setRunning] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await fetch('/api/overview', { cache: 'no-store' });
        if (session.status === 401) {
          await api('login', initial.actor);
          const result = await api('overview');
          if (active) setData(result);
        } else if (session.ok) {
          const result = await session.json();
          if (active) setData(result);
        } else {
          const result = await session.json();
          throw new Error(result.error);
        }
      } catch (error) {
        if (active)
          setStatus({
            text: String(error instanceof Error ? error.message : error),
            error: true,
          });
      } finally {
        if (active) setLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (page === 'modules' && focusModules) {
      searchField.current?.focus();
      setFocusModules(false);
    }
  }, [page, focusModules]);

  useEffect(() => {
    if (!mobile) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobile(false);
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [mobile]);

  const { actor, records, balances, tenantName } = data;
  const nav = actor.role === 'admin' ? sections : roleSections[actor.role];
  const modules = nav
    .flatMap((group) => group.items)
    .filter((item) => item.id !== 'overview' || actor.role === 'ops');
  const label =
    page === 'modules'
      ? '功能台'
      : (nav.flatMap((group) => group.items).find((item) => item.id === page)
          ?.label ?? '工作台');
  const shownModules = modules.filter((item) =>
    item.label.includes(query.trim()),
  );
  function openModuleSearch() {
    if (page !== 'modules') navigate('modules');
    setFocusModules(true);
  }
  const list = (kind: string) =>
    records.filter((record) => record.kind === kind);
  const entity = (id?: string) => records.find((record) => record.id === id);
  const search = (entries: Entry[]) =>
    entries.filter(
      (entry) =>
        [
          entry.name,
          entry.topic,
          entry.teacher,
          entry.course,
          entry.source,
          entity(entry.studentId)?.name,
          entity(entry.classId)?.name,
          entity(entry.classId)?.teacher,
          entity(entry.classId)?.campus,
          entity(entry.classId)?.room,
        ].some((value) =>
          value?.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
        ) || !query.trim(),
    );
  function navigate(id: string) {
    setPage(id);
    setScheduleFilter('all');
    window.scrollTo(0, 0);
    setQuery('');
    setMobile(false);
    setStatus({ text: '', error: false });
  }
  async function switchActor(role: Role, tenant: Tenant) {
    if (switching || running) return;
    setSwitching(true);
    try {
      await api('login', { role, tenant });
      setData(await api('overview'));
      navigate('overview');
      setMenu(null);
    } catch (error) {
      setStatus({ text: (error as Error).message, error: true });
    } finally {
      setSwitching(false);
    }
  }
  async function save(action: string, payload: object, key: string) {
    await api(action, payload, key);
    try {
      setData(await api('overview'));
      setStatus({ text: '操作已保存', error: false });
    } catch {
      setStatus({ text: '操作已保存，请刷新页面查看最新数据', error: false });
    }
  }
  async function run(action: string, payload: object) {
    if (running) return;
    setRunning(true);
    try {
      await save(action, payload, crypto.randomUUID());
    } catch (error) {
      setStatus({ text: (error as Error).message, error: true });
    } finally {
      setRunning(false);
    }
  }
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'short',
  }).format(new Date());
  const upcoming = sortSessions(list('session')).filter(
    (entry) => !entry.cancelledAt && Date.parse(entry.end ?? '') >= Date.now(),
  );
  const open = (action: string, entry?: Entry) => {
    setStatus({ text: '', error: false });
    setDialog({ action, entry });
  };
  const activeCreate =
    page === 'assignments' && ['admin', 'teacher'].includes(actor.role)
      ? ['assignment', '布置作业']
      : actor.role === 'admin'
        ? createOptions[page]
        : undefined;
  const canTeach = ['admin', 'teacher'].includes(actor.role);

  function scheduleTable(entries: Entry[]) {
    return (
      <Table
        headers={[
          '上课时间',
          '课程 / 班级',
          '授课老师',
          '校区 / 教室',
          '状态',
          '操作',
        ]}
        empty="暂无符合条件的课次"
        variant="schedule"
        rows={entries.map((entry) => {
          const classroom = entity(entry.classId);
          const settled = list('attendance').some(
            (attendance) => attendance.sessionId === entry.id,
          );
          const cancelled = Boolean(entry.cancelledAt);
          const begun = Date.parse(entry.start ?? '') <= Date.now();
          const finished = Date.parse(entry.end ?? '') <= Date.now();
          const pending = list('leave').some(
            (leave) =>
              leave.sessionId === entry.id && leave.status !== '已撤回',
          );
          return [
            <span className="date-cell" key="date">
              {formatTime(entry.start)}
              <small>至 {formatTime(entry.end, false)}</small>
            </span>,
            <strong key="class">
              {entry.topic}
              <small>{classroom?.name}</small>
              {entry.cancellationReason && (
                <small>取消原因：{entry.cancellationReason}</small>
              )}
            </strong>,
            classroom?.teacher,
            classroom?.campus && (
              <span key="room">
                {classroom.campus}
                <small>{classroom.room}</small>
              </span>
            ),
            <Pill
              key="status"
              tone={
                cancelled || (begun && !settled)
                  ? 'orange'
                  : settled
                    ? 'green'
                    : 'blue'
              }
            >
              {cancelled
                ? '已取消'
                : settled
                  ? '已结算'
                  : finished
                    ? '待结算'
                    : begun
                      ? '进行中'
                      : '待上课'}
            </Pill>,
            <div className="row-actions" key="actions">
              {cancelled ? (
                <span className="muted">—</span>
              ) : (
                <>
                  {actor.role === 'admin' && !begun && !settled && (
                    <>
                      <button onClick={() => open('reschedule', entry)}>
                        改期
                      </button>
                      <button onClick={() => open('cancelSession', entry)}>
                        取消课程
                      </button>
                    </>
                  )}
                  {canTeach && begun && !settled && (
                    <button onClick={() => open('attendance', entry)}>
                      点名
                    </button>
                  )}
                  {canTeach && begun && (
                    <button onClick={() => open('feedback', entry)}>
                      反馈
                    </button>
                  )}
                  {actor.role === 'parent' && !begun && !pending && (
                    <button onClick={() => open('leave', entry)}>请假</button>
                  )}
                  {!(actor.role === 'admin' && !begun && !settled) &&
                    (!canTeach || !begun) &&
                    !(actor.role === 'parent' && !begun && !pending) && (
                      <span className="muted">—</span>
                    )}
                </>
              )}
            </div>,
          ];
        })}
      />
    );
  }

  const scheduleChanges = list('scheduleChange').reverse();
  const unreadScheduleChanges = scheduleChanges.filter(
    (change) => !change.readAt,
  ).length;
  const markScheduleRead = (noticeId: string) =>
    void run('readScheduleChange', { noticeId });
  const latestScheduleChange = scheduleChanges[0];
  const scheduleNotice = latestScheduleChange && (
    <Panel
      title="最近课务变更"
      subtitle={`未读 ${unreadScheduleChanges} 条`}
      action={
        <LinkButton onClick={() => navigate('scheduleChanges')}>
          查看变更记录
        </LinkButton>
      }
    >
      <ScheduleNotices
        changes={[latestScheduleChange]}
        onRead={markScheduleRead}
        busy={running}
      />
    </Panel>
  );

  function dashboard() {
    if (actor.role === 'ops')
      return (
        <Panel title="演示机构" subtitle="机构目录">
          <div className="portal-grid">
            {Object.entries(tenants).map(([, name]) => (
              <div className="portal-card" key={name}>
                <Building2 size={22} />
                <div>
                  <strong>{name}</strong>
                  <p>演示租户</p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      );
    if (actor.role === 'student')
      return (
        <>
          <Hero
            title="今天，写点新代码。"
            description="跟着学习任务，积累自己的编程练习。"
          />
          <Panel title="本周练习">
            <div className="portal-card">
              <Code2 size={28} />
              <div>
                <strong>读懂 Python 循环</strong>
                <p>从 range 开始，预测程序每一步的输出。</p>
              </div>
              <button
                className="button primary"
                onClick={() => navigate('exercise')}
              >
                开始练习 <ArrowRight size={16} />
              </button>
            </div>
          </Panel>
        </>
      );
    if (actor.role === 'parent') {
      const child = list('student')[0];
      return (
        <>
          <Hero
            title={`${child?.name ?? '孩子'}的学习概况`}
            description={`剩余 ${balances[child?.id ?? ''] ?? 0} 课时 · ${entity(child?.classId)?.name ?? '未分班'}`}
          />
          {scheduleNotice}
          <Panel
            title="作业进度"
            subtitle={`待提交 ${familyAssignmentProgress(records).filter((item) => item.state === '待提交').length} 份`}
            action={
              <LinkButton onClick={() => navigate('familyAssignments')}>
                查看作业进度
              </LinkButton>
            }
          />
          <Panel
            title="接下来的课程"
            action={
              <LinkButton onClick={() => navigate('schedule')}>
                查看课表
              </LinkButton>
            }
          >
            {scheduleTable(upcoming)}
          </Panel>
        </>
      );
    }
    if (actor.role === 'teacher')
      return (
        <>
          <Hero
            title="开始今天的教学。"
            description="查看我的课堂、提交点名，向家长发布课后反馈。"
          />
          {scheduleNotice}
          <Panel title="我的课程">
            {scheduleTable(sortSessions(list('session')))}
          </Panel>
        </>
      );

    const leads = list('lead');
    const settled = list('attendance');
    const cards = [
      {
        label: '近期排课',
        value: upcoming.length,
        unit: '节',
        caption: '待上课及进行中',
        icon: CalendarDays,
        color: 'violet',
      },
      {
        label: '在读学员',
        value: list('student').length,
        unit: '人',
        caption: '当前机构学员',
        icon: Users,
        color: 'green',
      },
      {
        label: '招生线索',
        value: leads.length,
        unit: '条',
        caption: '全部招生渠道',
        icon: ClipboardCheck,
        color: 'orange',
      },
      {
        label: '累计课消',
        value: settled.reduce(
          (sum, entry) => sum + (entry.present?.length ?? 0),
          0,
        ),
        unit: '课时',
        caption: '已结算出勤',
        icon: GraduationCap,
        color: 'blue',
      },
    ];
    return (
      <>
        <Hero
          title="把每一堂课，教得更好。"
          description="从招生跟进到家校反馈，让每一次学习都有记录。"
        />
        <div className="metrics">
          {cards.map((metric) => (
            <div className="metric" key={metric.label}>
              <span className={`metric-icon ${metric.color}`}>
                <metric.icon size={23} strokeWidth={1.8} />
              </span>
              <div className="metric-content">
                <div>{metric.label}</div>
                <p>
                  {metric.value.toLocaleString('zh-CN')}{' '}
                  <small>{metric.unit}</small>
                </p>
              </div>
              <span className="metric-caption">{metric.caption}</span>
            </div>
          ))}
        </div>
        <div className="dashboard-grid">
          <Panel
            title="近期排课"
            subtitle="按上课时间排序"
            action={
              <LinkButton onClick={() => navigate('schedule')}>
                查看完整课表
              </LinkButton>
            }
          >
            {scheduleTable(upcoming.slice(0, 6))}
          </Panel>
          <Panel
            title="招生转化漏斗"
            subtitle="全部渠道"
            action={
              <LinkButton onClick={() => navigate('leads')}>
                查看线索
              </LinkButton>
            }
          >
            <div className="funnel">
              {['新增线索', '已跟进', '已试听', '已签约'].map(
                (stage, index) => (
                  <div className="funnel-row" key={stage}>
                    <span>{stage}</span>
                    <div className="bar">
                      <i
                        style={{
                          width: `${leads.length ? (100 * leads.filter((lead) => (lead.stage ?? 0) >= index).length) / leads.length : 0}%`,
                        }}
                      />
                    </div>
                    <strong>
                      {
                        leads.filter((lead) => (lead.stage ?? 0) >= index)
                          .length
                      }
                    </strong>
                  </div>
                ),
              )}
              <div className="conversion">
                <span>线索签约率</span>
                <strong>
                  {leads.length
                    ? Math.round(
                        (100 *
                          leads.filter((lead) => lead.stage === 3).length) /
                          leads.length,
                      )
                    : 0}
                  %
                </strong>
              </div>
            </div>
          </Panel>
        </div>
      </>
    );
  }

  function content() {
    switch (page) {
      case 'modules':
        return shownModules.length ? (
          <div className="module-grid" aria-label="可用功能">
            {shownModules.map((item) => (
              <button
                type="button"
                className="module-card"
                data-module={item.id}
                key={item.id}
                onClick={() => navigate(item.id)}
              >
                <span className="module-label">{item.label}</span>
                <span className="module-icon" aria-hidden="true">
                  <item.icon size={26} strokeWidth={2} />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="panel empty">
            {query.trim() ? '未找到匹配的功能' : '当前身份可从首页查看机构目录'}
          </div>
        );
      case 'overview':
        return dashboard();
      case 'scheduleChanges':
        return (
          <Panel
            title="课务变更记录"
            subtitle={`未读 ${unreadScheduleChanges} 条`}
          >
            <ScheduleNotices
              changes={search(scheduleChanges)}
              onRead={markScheduleRead}
              busy={running}
            />
          </Panel>
        );
      case 'schedule': {
        const all = sortSessions(search(list('session')));
        const now = Date.now();
        const byFilter = {
          all,
          upcoming: all.filter(
            (entry) =>
              !entry.cancelledAt && Date.parse(entry.start ?? '') > now,
          ),
          ended: all
            .filter(
              (entry) =>
                !entry.cancelledAt && Date.parse(entry.end ?? '') <= now,
            )
            .reverse(),
          cancelled: all.filter((entry) => entry.cancelledAt),
        };
        return (
          <Panel title="课程列表">
            <div
              className="schedule-filters"
              role="group"
              aria-label="课次时间筛选"
            >
              {scheduleFilters.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={scheduleFilter === id}
                  onClick={() => setScheduleFilter(id)}
                >
                  {label}
                  <span aria-hidden="true">{byFilter[id].length}</span>
                </button>
              ))}
            </div>
            {scheduleTable(byFilter[scheduleFilter])}
          </Panel>
        );
      }
      case 'leads':
        return (
          <Panel title="全部线索">
            <Table
              headers={['学员昵称', '来源', '意向课程', '跟进进度', '下一步']}
              rows={search(list('lead'))
                .reverse()
                .map((entry) => [
                  <strong key="name">{entry.name}</strong>,
                  entry.source,
                  entry.course,
                  <Pill key="stage" tone={entry.stage === 3 ? 'green' : 'blue'}>
                    {stages[entry.stage ?? 0]}
                  </Pill>,
                  entry.stage === 2 ? (
                    <button
                      key="enroll"
                      className="text-button"
                      onClick={() => open('enroll', entry)}
                    >
                      办理报名 <ChevronRight size={14} />
                    </button>
                  ) : (entry.stage ?? 0) < 2 ? (
                    <button
                      key="next"
                      className="text-button"
                      disabled={running}
                      onClick={() => void run('advance', { id: entry.id })}
                    >
                      标记{stages[(entry.stage ?? 0) + 1]}{' '}
                      <ChevronRight size={14} />
                    </button>
                  ) : (
                    '已完成'
                  ),
                ])}
            />
          </Panel>
        );
      case 'students':
        return (
          <Panel title="学员名单">
            <Table
              headers={['学员昵称', '年龄段', '所在班级', '剩余课时']}
              rows={search(list('student')).map((entry) => [
                <strong key="name">{entry.name}</strong>,
                entry.level,
                entity(entry.classId)?.name,
                <Pill
                  key="balance"
                  tone={(balances[entry.id] ?? 0) <= 2 ? 'orange' : 'green'}
                >
                  {balances[entry.id] ?? 0} 课时
                </Pill>,
              ])}
            />
          </Panel>
        );
      case 'classes':
        return (
          <Panel title="全部班级">
            <Table
              headers={[
                '班级名称',
                '课程',
                '校区',
                '教室',
                '授课老师',
                '学员数',
              ]}
              rows={search(list('class')).map((entry) => [
                <strong key="name">{entry.name}</strong>,
                entity(entry.courseId)?.name,
                entry.campus,
                entry.room,
                entry.teacher,
                list('student').filter(
                  (student) => student.classId === entry.id,
                ).length,
              ])}
            />
          </Panel>
        );
      case 'courses':
        return (
          <Panel title="课程目录">
            <Table
              headers={['课程名称', '学习方向', '课程介绍']}
              rows={search(list('course')).map((entry) => [
                <strong key="name">{entry.name}</strong>,
                <Pill key="track">{entry.track}</Pill>,
                entry.description,
              ])}
            />
          </Panel>
        );
      case 'billing':
        return (
          <>
            <div className="portal-grid billing-summary">
              <div className="portal-card">
                <Wallet size={24} />
                <div>
                  <span>累计登记收款</span>
                  <p>
                    <strong>
                      {money(
                        list('order').reduce(
                          (sum, entry) => sum + (entry.cents ?? 0),
                          0,
                        ),
                      )}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="portal-card">
                <CalendarDays size={24} />
                <div>
                  <span>当前可用课时</span>
                  <p>
                    <strong>
                      {Object.values(balances).reduce(
                        (sum, value) => sum + value,
                        0,
                      )}{' '}
                      课时
                    </strong>
                  </p>
                </div>
              </div>
            </div>
            <Panel title="收款记录">
              <Table
                headers={['学员', '购买课时', '实收金额', '登记时间']}
                rows={search(list('order'))
                  .reverse()
                  .map((entry) => [
                    entity(entry.studentId)?.name,
                    entry.hours,
                    money(entry.cents),
                    formatTime(entry.createdAt),
                  ])}
              />
            </Panel>
          </>
        );
      case 'leave':
        return (
          <Panel title="请假申请">
            <Table
              headers={['学员', '课程', '原因', '状态', '处理']}
              rows={search(list('leave')).map((entry) => [
                entity(entry.studentId)?.name,
                entity(entry.sessionId)?.topic,
                entry.reason,
                <Pill
                  key="status"
                  tone={entry.status === '已批准' ? 'green' : 'orange'}
                >
                  {entry.status}
                </Pill>,
                ...(actor.role === 'admin'
                  ? [
                      entry.status === '待审批' ? (
                        <div key="review" className="row-actions">
                          <button
                            disabled={running}
                            onClick={() =>
                              void run('reviewLeave', {
                                id: entry.id,
                                approved: true,
                              })
                            }
                          >
                            批准
                          </button>
                          <button
                            disabled={running}
                            onClick={() =>
                              void run('reviewLeave', {
                                id: entry.id,
                                approved: false,
                              })
                            }
                          >
                            驳回
                          </button>
                        </div>
                      ) : (
                        '—'
                      ),
                    ]
                  : [
                      entry.status === '待审批' &&
                      Date.parse(entity(entry.sessionId)?.start ?? '') >
                        Date.now() ? (
                        <div className="row-actions" key="withdraw">
                          <button
                            disabled={running}
                            onClick={() =>
                              void run('withdrawLeave', { id: entry.id })
                            }
                          >
                            撤回申请
                          </button>
                        </div>
                      ) : (
                        '—'
                      ),
                    ]),
              ])}
            />
          </Panel>
        );
      case 'feedback':
        return (
          <Panel title="课后反馈">
            <Table
              headers={['学员', '课程', '老师反馈', '发布时间']}
              rows={search(list('feedback')).map((entry) => [
                entity(entry.studentId)?.name,
                entity(entry.sessionId)?.topic,
                entry.body,
                formatTime(entry.createdAt),
              ])}
            />
          </Panel>
        );
      case 'familyAssignments':
        return (
          <FamilyAssignments
            entries={familyAssignmentProgress(records).filter(
              ({ assignment }) => search([assignment]).length > 0,
            )}
          />
        );
      case 'assignments':
        return (
          <Assignments
            assignments={search(list('assignment'))}
            records={records}
            student={actor.role === 'student'}
            review={(entry) => open('reviewSubmission', entry)}
            running={running}
            submit={(assignmentId, answer) =>
              run('submission', { assignmentId, answer })
            }
          />
        );
      case 'exercise': {
        const last = list('exercise').at(-1);
        return (
          <Panel title="第 1 关 · 循环的输出">
            <form
              className="exercise"
              onSubmit={(event) => {
                event.preventDefault();
                const student = list('student')[0];
                if (student)
                  void run('exercise', {
                    studentId: student.id,
                    answer: new FormData(event.currentTarget).get('answer'),
                  });
              }}
            >
              <p>读一读这段代码，把输出结果用逗号连接。</p>
              <pre>{'for i in range(3):\n    print(i)'}</pre>
              <label>
                你的答案
                <input
                  name="answer"
                  maxLength={500}
                  required
                  placeholder="例如 1,2,3"
                />
              </label>
              <button className="button primary" disabled={running}>
                {running ? '提交中…' : '提交答案'}
              </button>
              {last && (
                <p role="status" className={last.correct ? 'success' : 'hint'}>
                  {last.correct
                    ? '回答正确！'
                    : '再想一想，range 从哪个数字开始？'}
                </p>
              )}
            </form>
          </Panel>
        );
      }
      default:
        return null;
    }
  }

  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="scrim"
          aria-label="关闭导航"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        className={`sidebar ${mobile ? 'expanded' : ''}`}
        id="workspace-sidebar"
      >
        <button className="brand-button" onClick={() => navigate('overview')}>
          <Brand />
        </button>
        <div className="tenant-wrap">
          <button
            className="tenant-button"
            aria-expanded={menu === 'tenant'}
            onClick={() => setMenu(menu === 'tenant' ? null : 'tenant')}
          >
            <Building2 size={17} />
            <span>{tenantName}</span>
            <ChevronDown size={15} />
          </button>
          {menu === 'tenant' && (
            <div className="drop tenant-menu">
              {Object.entries(tenants).map(([id, name]) => (
                <button
                  key={id}
                  disabled={switching || !loaded}
                  onClick={() => void switchActor(actor.role, id as Tenant)}
                >
                  {name}
                  {actor.tenant === id && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <nav aria-label="工作台导航">
          <button
            className={
              page === 'modules' ? 'active module-shortcut' : 'module-shortcut'
            }
            aria-current={page === 'modules' ? 'page' : undefined}
            onClick={() => navigate('modules')}
          >
            <LayoutGrid size={19} />
            <span>功能台</span>
          </button>
          {nav.map((group) => (
            <div className="nav-group" key={group.title}>
              <p>{group.title}</p>
              {group.items.map((item) => (
                <button
                  className={page === item.id ? 'active' : ''}
                  aria-current={page === item.id ? 'page' : undefined}
                  key={item.id}
                  onClick={() => navigate(item.id)}
                >
                  <item.icon size={19} strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.id === 'scheduleChanges' &&
                    unreadScheduleChanges > 0 && (
                      <span className="nav-unread" aria-hidden="true">
                        {unreadScheduleChanges}
                      </span>
                    )}
                  {page === item.id && (
                    <ChevronRight size={14} className="nav-arrow" />
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="demo-dot" />
          演示环境
          <Link href="/product" aria-label="查看产品介绍" title="产品介绍">
            <LogOut size={16} />
          </Link>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-toggle"
              aria-label="打开导航"
              aria-expanded={mobile}
              aria-controls="workspace-sidebar"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <Home size={17} />
            <ChevronRight size={14} />
            <span>工作台</span>
            <ChevronRight size={14} />
            <strong>{label}</strong>
          </div>
          <div className="top-tools">
            <AppearanceControl />
            <button
              aria-label="帮助"
              className="help-button"
              onClick={() => setHelp(!help)}
              aria-expanded={help}
            >
              <CircleHelp size={17} />
              <span>帮助</span>
            </button>
            <div className="top-divider" />
            <div className="account-wrap">
              <button
                aria-label={roleNames[actor.role]}
                className="account"
                aria-expanded={menu === 'role'}
                onClick={() => setMenu(menu === 'role' ? null : 'role')}
              >
                <span className="avatar" aria-hidden="true">
                  {roleNames[actor.role][0]}
                </span>
                <span>{roleNames[actor.role]}</span>
                <ChevronDown size={15} />
                <Settings2
                  className="mobile-account-icon"
                  size={22}
                  aria-hidden="true"
                />
              </button>
              {menu === 'role' && (
                <div className="drop role-menu">
                  <p>切换演示身份</p>
                  {Object.entries(roleNames).map(([id, name]) => (
                    <button
                      disabled={switching || !loaded}
                      onClick={() => void switchActor(id as Role, actor.tenant)}
                      key={id}
                    >
                      {name}
                      {actor.role === id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>
        {help && (
          <aside className="help-popover">
            <strong>体验童码云</strong>
            <p>
              从右上角切换身份，从左侧切换机构。工作台使用合成数据，演示操作会保存。
            </p>
            <button className="text-button" onClick={() => setHelp(false)}>
              关闭 <X size={13} />
            </button>
          </aside>
        )}
        <main
          className={
            page === 'modules'
              ? 'main-content module-main'
              : 'main-content ios-business'
          }
        >
          <div className="page-heading">
            <div>
              <h1>{label}</h1>
              {page !== 'modules' && (
                <p>
                  {page === 'overview' && actor.role !== 'admin'
                    ? tenantName
                    : descriptions[page]}
                </p>
              )}
            </div>
            <div className="heading-actions">
              {actor.role === 'admin' && page === 'overview' && (
                <>
                  <button
                    className="button primary"
                    disabled={!loaded}
                    onClick={() => open('session')}
                  >
                    <Plus size={18} />
                    新增排课
                  </button>
                  <button
                    className="button"
                    disabled={!loaded}
                    onClick={() => open('lead')}
                  >
                    <Plus size={18} />
                    新建线索
                  </button>
                </>
              )}
              {activeCreate && (
                <button
                  className="button primary"
                  onClick={() => open(activeCreate[0])}
                >
                  <Plus size={18} />
                  {activeCreate[1]}
                </button>
              )}
            </div>
          </div>
          {status.text && (
            <div
              className={`notice ${status.error ? 'error' : 'success'}`}
              role={status.error ? 'alert' : 'status'}
            >
              {status.text}
              <button
                className="icon-button"
                aria-label="关闭提示"
                onClick={() => setStatus({ text: '', error: false })}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {page !== 'overview' && page !== 'exercise' && (
            <div
              className={page === 'modules' ? 'search module-search' : 'search'}
            >
              <Search size={17} />
              <input
                ref={searchField}
                aria-label={page === 'modules' ? '搜索功能' : '搜索记录'}
                placeholder={page === 'modules' ? '搜索功能' : '搜索当前页面…'}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <button
                  className="icon-button"
                  aria-label="清空搜索"
                  onClick={() => setQuery('')}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          )}
          {!loaded ? (
            <Panel title="正在载入工作台">
              <div className="empty">请稍候…</div>
            </Panel>
          ) : (
            content()
          )}
          <footer className="main-foot">
            <span>
              <Command size={13} /> 童码云 KidCode Cloud
            </span>
            <span>{today} · 北京时间</span>
          </footer>
        </main>
      </div>
      <nav className="mobile-dock" aria-label="快捷导航">
        <button
          type="button"
          aria-current={page === 'overview' ? 'page' : undefined}
          onClick={() => navigate('overview')}
        >
          <Home size={22} />
          <span>首页</span>
        </button>
        <button type="button" onClick={openModuleSearch}>
          <Search size={22} />
          <span>查找</span>
        </button>
        <button
          type="button"
          aria-current={page === 'modules' ? 'page' : undefined}
          onClick={() => navigate('modules')}
        >
          <LayoutGrid size={22} />
          <span>功能</span>
        </button>
      </nav>
      {dialog && (
        <CommandDialog
          key={`${dialog.action}/${dialog.entry?.id ?? ''}`}
          state={dialog}
          data={data}
          close={() => setDialog(null)}
          save={save}
        />
      )}
    </div>
  );
}

function Pill({
  tone = 'blue',
  children,
}: {
  tone?: string;
  children: React.ReactNode;
}) {
  return <span className={`pill ${tone}`}>{children}</span>;
}
function LinkButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="text-button" onClick={onClick}>
      {children}
      <ChevronRight size={15} />
    </button>
  );
}
function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="panel">
      <header className="panel-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
function Table({
  headers,
  rows,
  empty = '暂无记录',
  variant = 'standard',
}: {
  headers: string[];
  rows: React.ReactNode[][];
  empty?: string;
  variant?: 'standard' | 'schedule';
}) {
  return (
    <div className="table-scroll">
      <table className="responsive-records" data-variant={variant} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {headers.map((header, index) => (
              <th key={header} scope="col" role="columnheader">
                {header}
                {index === 0 && <ArrowDown size={12} />}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={index} role="row" className="record-row">
                {row.map((cell, i) => (
                  <td key={i} role="cell">
                    <span className="record-label" aria-hidden="true">
                      {headers[i]}
                    </span>
                    <div className="record-value">{cell ?? '—'}</div>
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr role="row">
              <td role="cell" colSpan={headers.length} className="empty">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
