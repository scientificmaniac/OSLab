import { test, expect, type Page } from '@playwright/test'
import { labIds, labs } from '../../src/engine'
import { lessons } from '../../src/guide/lessons'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const starts: Record<string, string> = {
  process: '共获得 CPU 3 次，阻塞 1 次',
  buffer: '缓冲区剩 1 件产品',
  mail: '成功交付 2 条消息',
  cpu: '平均周转 7，平均等待 4.25',
  banker: 'P2 → P3 → P1 → P4',
  fit: '分配成功 3 次，失败 1 次',
  address: '15577 B',
  page: '缺页 8 次，置换 5 次',
  disk: '总移动量 328',
  file: '共占用 6 块',
}
test('十类实验从第 0 步前进、回退、跳到结果，检查数值和对比模式', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/#/labs')
  await expect(page.locator('.lab-card')).toHaveCount(10)
  for (const id of labIds) {
    const lab = labs[id]
    await page.locator('.lab-grid').getByText(lab.name, { exact: true }).click()
    await expect(page.locator('.theatre svg[role=img]')).toBeVisible()
    await button(page, '自由实验').click()
    await expect(button(page, '上一步')).toBeDisabled()
    const start = await page.locator('.frame-explain').innerText()
    await button(page, '下一步').click()
    await expect(page.locator('.player .tag')).toContainText('第 1')
    await button(page, '上一步').click()
    expect(await page.locator('.frame-explain').innerText()).toEqual(start)
    await button(page, '跳到结果').click()
    await expect(page.locator('.summary')).toContainText(starts[id])
    if (lab.fields[0].key === 'algo') {
      await page.getByText('展开对比').click()
      await expect(page.locator('.compare-row')).toHaveCount(lab.fields[0].options!.length)
    }
    await page.locator('header').getByText('算法实验室').click()
  }
  expect(errors).toEqual([])
})
test('自定义输入、动画播放暂停、时间片错误可恢复、独立例题验算', async ({ page }) => {
  await page.goto('/#/labs/cpu')
  await button(page, '自由实验').click()
  await page.getByLabel('时间片').fill('0')
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('调度算法').selectOption('FCFS')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.locator('textarea').fill('0 6;1 2;2 1')
  await page.getByLabel('调度算法').selectOption('SRTF')
  await button(page, '跳到结果').click()
  await expect(page.locator('.matrix tr').nth(1).locator('td').nth(6)).toHaveText('9')
  await expect(page.locator('.summary')).toContainText('平均等待 1.33')
  await button(page, '回到起点').click()
  await page.getByLabel('播放速度').selectOption('3')
  await button(page, '播放').click()
  await expect(page.locator('.player .tag')).toContainText('第 1 /')
  await button(page, '暂停').click()
  await expect(button(page, '播放')).toBeVisible()
  await page.goto('/#/labs/page')
  await button(page, '自由实验').click()
  await button(page, 'Belady 异常').click()
  await button(page, '跳到结果').click()
  await expect(page.locator('.summary')).toContainText('缺页 9 次')
  await page.getByLabel('页框数').fill('4')
  await button(page, '跳到结果').click()
  await expect(page.locator('.summary')).toContainText('缺页 10 次')
  await page.goto('/#/labs/banker')
  await button(page, '自由实验').click()
  await button(page, '拒绝试分配').click()
  await button(page, '跳到结果').click()
  await expect(page.locator('.summary')).toContainText('撤销试分配')
  await button(page, '可以分配').click()
  await button(page, '跳到结果').click()
  await expect(page.locator('.summary')).toContainText('批准请求')
})
for (const width of [320, 390, 768, 1024, 1440])
  test('页面宽度 ' + width + ' px，正文无横向溢出', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    for (const path of [
      '',
      'learn/6.2',
      'recall',
      'practice',
      'mistakes',
      'bank',
      'labs',
      ...labIds.map((k) => 'labs/' + k),
    ]) {
      await page.goto('/#/' + path)
      await page.locator('main').waitFor()
      await expect.poll(() => page.evaluate(() => location.hash)).toBe('#/' + path)
      if (path.startsWith('labs/')) {
        const id = path.slice(5) as (typeof labIds)[number]
        await expect(page.locator('h1')).toHaveText(lessons[id].question)
        expect
          .soft(await page.evaluate(() => document.documentElement.scrollWidth), '动画 ' + path)
          .toBe(width)
        await button(page, '自由实验').click()
        await expect(page.locator('h1')).toHaveText(labs[path.slice(5) as (typeof labIds)[number]].name)
        await button(page, '跳到结果').click()
        await expect(page.locator('.summary')).toBeVisible()
      } else await page.locator('main h1,.crumbs').first().waitFor()
      const total = await page.evaluate(() => document.documentElement.scrollWidth)
      expect.soft(total, path).toBe(width)
    }
  })
