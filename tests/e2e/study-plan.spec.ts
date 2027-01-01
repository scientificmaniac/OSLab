import { test, expect } from '@playwright/test'
import { initial, record, session, day } from '../../src/course/study'
import { original } from '../../src/course/original'
import { exportBackup } from '../../src/course/backup'

test('教材包选章、多空草稿、错题与重练，题图不主动联网', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('example.invalid')) requests.push(r.url())
  })
  await page.setViewportSize({ width: 320, height: 750 })
  await page.goto('/#/bank')
  await page.getByLabel('上传题库').setInputFiles('tests/fixtures/textbook.json')
  await expect(page.getByRole('dialog')).toContainText('填空题 1')
  await page.getByText('确认有权使用并导入').click()
  await page.getByRole('link', { name: '练习', exact: true }).click()
  await page.getByLabel('教材章节').selectOption('2')
  await page.getByRole('combobox', { name: '题型' }).selectOption('fill')
  await expect(page.locator('.paper-info')).toContainText('共 1 题')
  await page.getByRole('button', { name: '开始练习' }).click()
  await page.getByLabel('第 1 空').fill('pcb')
  const submit = page.getByRole('button', { name: '提交答案' })
  await expect(submit).toBeDisabled()
  await page.reload()
  await expect(page.getByLabel('第 1 空')).toHaveValue('pcb')
  await page.getByLabel('第 2 空').fill('no')
  await submit.click()
  await expect(page.locator('.feedback')).toContainText('PID')
  await page.goto('/#/mistakes')
  await expect(page.locator('.mistake')).toContainText('进程练习')
  await page.getByRole('button', { name: '重练', exact: true }).click()
  await page.getByText('替换并开始').click()
  await page.getByLabel('第 1 空').fill('ＰＣＢ')
  await page.getByLabel('第 2 空').fill(' pid ')
  await submit.click()
  await expect(page.locator('.feedback')).toContainText('回答正确')
  await page.goto('/#/practice?pack=demo-book')
  await page.getByLabel('教材章节').selectOption('13')
  await page.getByRole('combobox', { name: '题型' }).selectOption('single')
  await page.getByRole('button', { name: '开始练习' }).click()
  await page.getByText('替换并开始').click()
  await expect(page.locator('.meta')).toContainText('综合练习甲')
  await expect(page.getByText(/打开题图/)).toHaveAttribute('href', 'https://example.invalid/demo.png')
  expect(requests).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('旧版题干修订预览，生成跨年计划，按到期错题开练，刷新与跨日重排', async ({ page }) => {
  const now = new Date(2026, 11, 31, 12)
  await page.clock.install({ time: now })
  await page.setViewportSize({ width: 320, height: 750 })
  const q = original[0]
  const p = record(initial(), q, [0], now)
  p.current = session([q], 'practice', '旧版练习', 5, +now)
  const old = JSON.parse(exportBackup(p, +now))
  old.version = 1
  old.profile.wrong[q.id].q.stem = '初版文字'
  await page.goto('/#/bank')
  await page.getByText('学习备份与恢复').click()
  await page.getByLabel('选择学习备份').setInputFiles({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  })
  await expect(page.getByRole('region', { name: '恢复预览' })).toContainText('已匹配 1 道修订题')
  await page.getByText('确认覆盖并恢复').click()
  await expect(page.locator('.stem')).toHaveText(q.stem)
  await page.goto('/#/revision')
  await page.getByLabel('考试日期').fill(day(now, 1))
  await page.getByLabel('每日目标（题）').fill('1')
  await page.getByRole('button', { name: '生成计划' }).click()
  await expect(page.locator('.study-schedule')).toContainText('订正错题')
  await page.getByText('接下来 1 天的安排').click()
  await expect(page.locator('.schedule-next')).toContainText('2027-01-01')
  await page.getByRole('button', { name: /开始今日任务/ }).click()
  await page.getByText('替换并开始').click()
  await expect(page.locator('.stem')).toHaveText(q.stem)
  await page.locator('.answers button').nth(1).click()
  await page.getByRole('button', { name: '提交答案' }).click()
  await page.getByText('交卷评分').click()
  await page.getByRole('button', { name: '确认交卷' }).click()
  await page.getByText('返回每日任务').click()
  await page.reload()
  await expect(page.locator('.study-schedule')).toContainText('今天的计划已完成')
  await page.clock.fastForward(86400000)
  await expect(page.locator('.study-schedule')).toContainText('考试当天 · 已完成 0 / 1 题')
  await expect(page.locator('.study-schedule')).toContainText('订正错题')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
