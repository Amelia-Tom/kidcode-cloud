const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const base = process.env.TEST_URL || 'http://127.0.0.1:3011';
const button = (page, name) => page.getByRole('button', { name, exact: true });
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
    });
    page.setDefaultTimeout(8000);
    const pageErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(base);
    await page.getByRole('heading', { name: '招生转化漏斗' }).waitFor();
    if (process.env.QA_SCREENSHOTS)
      await page.screenshot({
        path: `${process.env.QA_SCREENSHOTS}/kidcode-dashboard.png`,
        fullPage: true,
      });
    await button(page, '新建线索').click();
    const unique = '端到端学员 ' + Date.now();
    await page.getByLabel('学员昵称').fill(unique);
    await page.getByLabel('线索来源').selectOption('官网预约');
    await page
      .getByLabel('意向课程')
      .selectOption({ label: 'Python 创意编程' });
    await button(page, '确认提交').click();
    await page.getByRole('status').getByText('操作已保存').waitFor();
    await button(page, '招生线索').click();
    const lead = page.getByRole('row').filter({ hasText: unique });
    await button(lead, '标记已联系').click();
    await button(lead, '标记已试听').click();
    await button(lead, '办理报名').click();
    await page.getByLabel('年龄段').selectOption('小学高年级');
    await page
      .getByLabel('所属班级')
      .selectOption({ label: 'Python 进阶 A 班' });
    await button(page, '确认提交').click();
    await lead.getByText('已签约').waitFor();
    await button(page, '订单与课时').click();
    await button(page, '登记订单').click();
    await page.getByLabel('购买学员').selectOption({ label: unique });
    await page.getByLabel('课时数量').fill('3');
    await page.getByLabel('实收金额（元）').fill('29.90');
    await button(page, '确认提交').click();
    await page
      .getByRole('row')
      .filter({ hasText: unique })
      .getByText('¥29.90')
      .waitFor();
    await button(page, '课程排课').click();
    await button(page, '新增排课').click();
    await page
      .getByLabel('授课班级')
      .selectOption({ label: 'Python 进阶 A 班' });
    const lessonTitle = '端到端课次 ' + Date.now();
    await page.getByLabel('课堂主题').fill(lessonTitle);
    const past = new Date(Date.now() - 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await page.getByLabel('开始时间（北京时间）').fill(past + 'T10:00');
    await page.getByLabel('结束时间（北京时间）').fill(past + 'T11:00');
    await button(page, '确认提交').click();
    await page.getByRole('row').filter({ hasText: lessonTitle }).waitFor();
    await button(page, '机构管理员').click();
    await button(page, '授课老师').click();
    await page.getByRole('heading', { name: '教学工作台' }).waitFor();
    const lesson = page.getByRole('row').filter({ hasText: lessonTitle });
    await button(lesson, '点名').click();
    await page.getByLabel(unique).check();
    await button(page, '确认提交').click();
    await lesson.getByText('已结算').waitFor();
    await button(lesson, '反馈').click();
    await page
      .getByLabel('学员', { exact: true })
      .selectOption({ label: '小满' });
    await page.getByLabel('反馈内容').fill('能独立完成变量练习。');
    await button(page, '确认提交').click();
    await page.getByRole('status').getByText('操作已保存').waitFor();
    await button(page, '授课老师').click();
    await button(page, '家长').click();
    await page.getByRole('heading', { name: '家长首页' }).waitFor();
    await button(page, '课后反馈').click();
    await page.getByText('能独立完成变量练习。').waitFor();
    await button(page, '孩子的课表').click();
    const upcoming = page.getByRole('row').filter({ hasText: '循环与图形' });
    await button(upcoming, '请假').click();
    await page
      .getByLabel('学员', { exact: true })
      .selectOption({ label: '小满' });
    await page.getByLabel('请假原因').fill('家中有事。');
    await button(page, '确认提交').click();
    await page.getByRole('status').getByText('操作已保存').waitFor();
    await button(page, '请假记录').click();
    await button(page, '撤回申请').click();
    await page.getByText('已撤回', { exact: true }).waitFor();
    await button(page, '孩子的课表').click();
    await button(upcoming, '请假').click();
    await page.getByLabel('学员', { exact: true }).selectOption({ label: '小满' });
    await page.getByLabel('请假原因').fill('调整后的请假原因。');
    await button(page, '确认提交').click();
    await page.getByRole('status').getByText('操作已保存').waitFor();
    await button(page, '家长').click();
    await button(page, '机构管理员').click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    await button(page, '请假审批').click();
    await button(page, '批准').click();
    await page.getByText('已批准').waitFor();
    await button(page, '课程排课').click();
    await button(upcoming, '改期').click();
    const rescheduledDate = new Date(Date.now() + 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await page
      .getByLabel('开始时间（北京时间）')
      .fill(rescheduledDate + 'T16:15');
    await page
      .getByLabel('结束时间（北京时间）')
      .fill(rescheduledDate + 'T17:15');
    await button(page, '确认提交').click();
    await upcoming.getByText(/16:15/).waitFor();
    await button(page, '机构管理员').click();
    await button(page, '家长').click();
    await page.getByRole('heading', { name: '最近课务变更' }).waitFor();
    await button(page, '查看变更记录').click();
    await page.getByText('原时间', { exact: true }).waitFor();
    await page.getByText(/16:15.*17:15/).waitFor();
    await page.getByText('未读 1 条', { exact: true }).waitFor();
    await button(page, '标记已读').click();
    await page.getByText('已读', { exact: true }).waitFor();
    await page.reload();
    await page.getByRole('heading', { name: '最近课务变更' }).waitFor();
    await page.getByText('未读 0 条', { exact: true }).waitFor();

    await button(page, '孩子的课表').click();
    await upcoming.getByText(/16:15/).waitFor();
    await button(page, '即将上课').click();
    await upcoming.getByText(/16:15/).waitFor();
    await page.getByLabel('搜索记录').fill('林老师');
    await upcoming.getByText(/16:15/).waitFor();
    await button(page, '已结束').click();
    await page
      .getByRole('row')
      .filter({ hasText: '变量与表达式回顾' })
      .waitFor();
    assert.equal(await upcoming.count(), 0);
    await page.getByLabel('搜索记录').fill('没有匹配的课次');
    await page.getByText('暂无符合条件的课次', { exact: true }).waitFor();
    await button(page, '清空搜索').click();
    await button(page, '全部').click();
    await upcoming.getByText(/16:15/).waitFor();

    await button(page, '请假记录').click();
    await upcoming.getByText('已批准').waitFor();
    await button(page, '家长').click();
    await button(page, '授课老师').click();
    await button(page, '课务提醒').click();
    await page.getByText('未读 1 条', { exact: true }).waitFor();
    await button(page, '标记已读').click();
    await page.getByText('已读', { exact: true }).waitFor();

    await page.getByText(/16:15.*17:15/).waitFor();
    await button(page, '我的课表').click();
    await upcoming.getByText(/16:15/).waitFor();
    await button(page, '授课老师').click();
    await button(page, '机构管理员').click();

    await button(page, '学员档案').click();
    await page
      .getByRole('row')
      .filter({ hasText: unique })
      .getByText('2 课时')
      .waitFor();
    await button(page, '机构管理员').click();
    await button(page, '授课老师').click();
    await button(page, '班级作业').click();
    await button(page, '布置作业').click();
    await page
      .getByLabel('布置班级')
      .selectOption({ label: 'Python 进阶 A 班' });
    await page.getByLabel('作业标题').fill('循环检查');
    await page.getByLabel('题目说明').fill('用逗号连接输出。');
    await page.getByLabel('Python 代码').fill('for i in range(3): print(i)');
    await page.getByLabel('标准输出').fill('0,1,2');
    const tomorrow = new Date(Date.now() + 2 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    await page.getByLabel('截止时间（北京时间）').fill(tomorrow + 'T17:00');
    await button(page, '确认提交').click();
    await page.getByRole('heading', { name: '循环检查' }).waitFor();
    await button(page, '授课老师').click();
    await button(page, '家长').click();
    await page.getByText('待提交 1 份').waitFor();
    await button(page, '查看作业进度').click();
    await page.getByText('待提交', { exact: true }).waitFor();
    await page.getByLabel('搜索记录').fill('无匹配的标题');
    await page.getByText('暂无符合条件的作业').waitFor();
    await button(page, '家长').click();
    await button(page, '学生').click();
    await button(page, '我的作业').click();
    assert.equal(
      await page.getByText('标准输出：0,1,2', { exact: true }).count(),
      0,
    );
    await page.getByLabel('你的答案').fill('0，1，2');
    await button(page, '提交作业').click();
    await page.getByText('回答正确！', { exact: true }).waitFor();
    await button(page, '学生').click();
    await button(page, '授课老师').click();
    await button(page, '班级作业').click();
    await page.getByText(/^提交情况（1\//).click();
    await page.getByText('正确 · 0，1，2').waitFor();
    await button(page, '写评语').click();
    await page.getByLabel('老师评语').fill('继续练习带步长的循环。');
    await button(page, '确认提交').click();
    await button(page, '编辑评语').waitFor();
    await button(page, '授课老师').click();
    await button(page, '学生').click();
    await button(page, '我的作业').click();
    await page.getByText('继续练习带步长的循环。', { exact: true }).waitFor();
    await button(page, '学生').click();
    await button(page, '家长').click();
    await button(page, '作业进度').click();
    await page.getByText('已提交', { exact: true }).waitFor();
    await page.getByText('继续练习带步长的循环。', { exact: true }).waitFor();
    assert.equal(await page.locator('code').count(), 0);
    assert.equal(await button(page, '提交作业').count(), 0);
    assert.equal(await page.getByText('0，1，2', { exact: false }).count(), 0);
    await button(page, '家长').click();
    await button(page, '机构管理员').click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    await button(page, '课程排课').click();
    await button(upcoming, '取消课程').click();
    await page.getByLabel('取消原因').fill('教室临时维护。');
    await button(page, '确认取消课程').click();
    await upcoming.getByText('已取消', { exact: true }).waitFor();
    await button(page, '即将上课').click();
    assert.equal(await upcoming.count(), 0);
    await button(page, '已取消').click();
    await upcoming.getByText('取消原因：教室临时维护。').waitFor();
    await button(page, '机构管理员').click();
    await button(page, '家长').click();
    await button(page, '课务提醒').click();
    await page.getByText('教室临时维护。', { exact: true }).waitFor();
    await button(page, '家长').click();
    await button(page, '机构管理员').click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    await button(page, '星河编程学院').click();
    await button(page, '启明创客中心').click();
    await button(page, '启明创客中心').waitFor();
    await button(page, '学员档案').click();
    await page.getByText('小禾', { exact: true }).waitFor();
    assert.equal(await page.getByText(unique, { exact: true }).count(), 0);
    await button(page, '教务总览').click();
    await page.setViewportSize({ width: 390, height: 844 });
    const dock = page.getByRole('navigation', { name: '快捷导航' });
    await button(dock, '功能').click();
    await page.getByRole('heading', { name: '功能台' }).waitFor();
    const cards = page.locator('.module-grid > button');
    await cards.first().waitFor();
    assert.ok((await cards.count()) >= 6);

    if (process.env.QA_SCREENSHOTS)
      await page.screenshot({
        path: `${process.env.QA_SCREENSHOTS}/kidcode-mobile.png`,
        fullPage: true,
      });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    const moduleSearch = page.getByRole('textbox', { name: '搜索功能' });
    await moduleSearch.fill('不存在');
    await page.getByText('未找到匹配的功能').waitFor();
    await moduleSearch.fill('排课');
    assert.equal(await cards.count(), 1);
    await cards.click();
    await page.getByRole('heading', { name: '课程排课' }).waitFor();
    await button(dock, '首页').click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    await button(page, '打开导航').click();
    await button(page, '课程排课').click();
    await page.getByRole('heading', { name: '课程排课' }).waitFor();
    const mobileTable = page.getByRole('table');
    const row = mobileTable.locator('.record-row').first();
    await row.waitFor();
    assert.equal(
      await row.evaluate((element) => getComputedStyle(element).display),
      'grid',
    );
    const mobileLabels = row.locator('.record-label');
    assert.ok(await mobileLabels.nth(2).isVisible());
    assert.equal(await mobileLabels.nth(4).isVisible(), false);
    const mobileChange = mobileTable
      .getByRole('button', { name: '改期' })
      .first();
    await mobileChange.click();
    const changeSheet = page.getByRole('dialog', { name: '调整上课时间' });
    await changeSheet.waitFor();
    await page.keyboard.press('Escape');
    await changeSheet.waitFor({ state: 'hidden' });
    assert.equal(
      await mobileTable.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
      true,
    );
    await page.setViewportSize({ width: 320, height: 844 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      320,
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await button(page, '新增排课').click();
    const mobileSheet = page.getByRole('dialog', { name: '新增排课' });
    await mobileSheet.waitFor();
    const sheetBounds = await mobileSheet.boundingBox();
    assert.ok(
      sheetBounds && Math.abs(sheetBounds.y + sheetBounds.height - 844) <= 2,
    );
    await page.keyboard.press('Escape');
    await mobileSheet.waitFor({ state: 'hidden' });

    await page.goto(new URL('/product', base).href);
    await page
      .getByRole('heading', { name: '把每一堂课，教得更好。' })
      .waitFor();
    await page.getByRole('link', { name: '进入演示工作台' }).click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    const appearance = page.getByRole('combobox', { name: '外观' });
    const scheme = () =>
      page.evaluate(
        () => getComputedStyle(document.documentElement).colorScheme,
      );
    await appearance.selectOption('dark');
    await page.reload();
    assert.equal(await appearance.inputValue(), 'dark');
    assert.equal(await scheme(), 'dark');
    await appearance.selectOption('light');
    assert.equal(await scheme(), 'light');
    await page.goto(new URL('/product', base).href);
    assert.equal(await appearance.inputValue(), 'light');
    await appearance.selectOption('system');
    assert.deepEqual(pageErrors, []);
    console.log(
      'Chromium: lead → enrollment → order → attendance → feedback → leave approval → rescheduling and notice read status; assignment review, family progress, tenant isolation and mobile navigation passed.',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
