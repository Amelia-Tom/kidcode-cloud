export const demoStudent = '00000000-0000-4000-8000-000000000101';
export const demoClass = '00000000-0000-4000-8000-000000000201';
export const tenantNames = { xinghe: '星河编程学院', qiming: '启明创客中心' };
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

export async function seed(db) {
  for (const [tenant, name] of Object.entries(tenantNames)) {
    await db.transaction(async (tx) => {
      await tx.query("SELECT set_config('app.tenant_id',$1,true)", [tenant]);
      const result = await tx.query(
        'INSERT INTO tenant(id,name) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id',
        [tenant, name],
      );
      if (!result.rows.length) return;
      const entry = (n, kind, data) =>
        tx.query(
          'INSERT INTO entity(tenant_id,id,kind,data) VALUES($1,$2,$3,$4)',
          [tenant, id(n), kind, JSON.stringify(data)],
        );
      await entry(301, 'course', {
        name: 'Python 创意编程',
        track: 'Python',
        description: '从变量与循环出发，动手完成自己的编程作品。',
      });
      await entry(302, 'course', {
        name: '图形化编程启蒙',
        track: '积木',
        description: '用指令积木理解顺序、条件和循环。',
      });
      await entry(201, 'class', {
        name: 'Python 进阶 A 班',
        courseId: id(301),
        campus: '滨江校区',
        teacher: '林老师',
        room: '创客教室 01',
      });
      await entry(202, 'class', {
        name: '图形化启蒙 B 班',
        courseId: id(302),
        campus: '城西校区',
        teacher: '周老师',
        room: '创客教室 02',
      });
      const names =
        tenant === 'xinghe'
          ? ['小满', '星星', '可乐', '豆豆', '米粒', '小辰']
          : ['小禾', '果果'];
      for (const [i, nickname] of names.entries()) {
        await entry(101 + i, 'student', {
          name: nickname,
          level: '小学高年级',
          classId: id(i < 3 ? 201 : 202),
        });
        await entry(501 + i, 'order', {
          studentId: id(101 + i),
          hours: i === 0 ? 8 : 2,
          cents: i === 0 ? 96000 : 24000,
        });
        await tx.query(
          'INSERT INTO ledger(tenant_id,id,student_id,reference_id,units) VALUES($1,$2,$3,$4,$5)',
          [tenant, id(601 + i), id(101 + i), id(501 + i), i === 0 ? 8 : 2],
        );
      }
      const base = new Date();
      base.setUTCMinutes(0, 0, 0);
      const tomorrow = new Date(base.getTime() + 8 * 3_600_000);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(1, 0, 0, 0);
      for (const [i, topic] of [
        '循环与图形',
        '用积木讲故事',
        '变量与计分',
        '创意动画挑战',
      ].entries()) {
        const start = new Date(tomorrow.getTime() + i * 5_400_000);
        const end = new Date(start.getTime() + 3_600_000);
        await entry(401 + i, 'session', {
          classId: id(i % 2 === 0 ? 201 : 202),
          topic,
          start: start.toISOString(),
          end: end.toISOString(),
        });
      }
      await entry(409, 'session', {
        classId: id(201),
        topic: '变量与表达式回顾',
        start: new Date(base.getTime() - 7_200_000).toISOString(),
        end: new Date(base.getTime() - 3_600_000).toISOString(),
      });
      for (const [i, leadName] of [
        '宋同学',
        '陈同学',
        '许同学',
        '陆同学',
        '程同学',
        '李同学',
        '韩同学',
        '王同学',
      ].entries()) {
        await entry(701 + i, 'lead', {
          name: leadName,
          source: i % 2 === 0 ? '官网预约' : '家长转介绍',
          course: 'Python 创意编程',
          stage: Math.max(0, i - 4),
        });
      }
    });
  }
}
