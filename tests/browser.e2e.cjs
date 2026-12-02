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
    await button(page, '家长').click();
    await button(page, '机构管理员').click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    await button(page, '请假审批').click();
    await button(page, '批准').click();
    await page.getByText('已批准').waitFor();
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
    await button(page, '星河编程学院').click();
    await button(page, '启明创客中心').click();
    await button(page, '启明创客中心').waitFor();
    await button(page, '学员档案').click();
    await page.getByText('小禾', { exact: true }).waitFor();
    assert.equal(await page.getByText(unique, { exact: true }).count(), 0);
    await button(page, '教务总览').click();
    await page.setViewportSize({ width: 390, height: 844 });
    if (process.env.QA_SCREENSHOTS)
      await page.screenshot({
        path: `${process.env.QA_SCREENSHOTS}/kidcode-mobile.png`,
        fullPage: true,
      });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    await button(page, '打开导航').click();
    await button(page, '课程排课').click();
    await page.getByRole('heading', { name: '课程排课' }).waitFor();
    await page.goto(new URL('/product', base).href);
    await page
      .getByRole('heading', { name: '把每一堂课，教得更好。' })
      .waitFor();
    await page.getByRole('link', { name: '进入演示工作台' }).click();
    await page.getByRole('heading', { name: '教务总览' }).waitFor();
    assert.deepEqual(pageErrors, []);
    console.log(
      'Chromium: lead → enrollment → order → attendance → feedback → leave approval; assignment review, family progress, tenant isolation and mobile navigation passed.',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
