import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
const root = 'docs/screenshots'
mkdirSync(root, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4283, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.OSLAB_BROWSER || 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: root + '/' + name + '.png', fullPage: true, animations: 'disabled' })
  }
  console.log('Chrome', browser.version())
  await page.goto('http://127.0.0.1:4283/')
  await page.locator('.chapter img').last().waitFor()
  await shot('home')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.locator('.favorites').getByText('页面置换').click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: '下一步', exact: true }).click()
  await page.getByRole('button', { name: '点图作答 · 1 号书' }).click()
  await page.locator('.predict-why').waitFor()
  await shot('guide')
  await page.getByRole('button', { name: '并排对照', exact: true }).click()
  await page.getByRole('button', { name: '同时走一步' }).click()
  await page.locator('.contrast-view').screenshot({ path: root + '/contrast.png', animations: 'disabled' })
  await page.getByRole('button', { name: '关闭对照' }).click()
  await page.getByRole('button', { name: '自由实验' }).click()
  await page.getByRole('button', { name: 'Belady 异常' }).click()
  await page.getByRole('button', { name: '跳到结果' }).click()
  await page.locator('.summary').waitFor()
  await shot('page-replacement')
  await page.getByRole('button', { name: '用当前参数出题' }).click()
  await page.getByLabel('填写数值').fill('5')
  await page.getByRole('button', { name: '提交答案' }).click()
  await page.locator('.feedback').waitFor()
  await shot('challenge')
  await page.locator('header').getByText('算法实验室').click()
  await page.locator('.lab-card').last().waitFor()
  await shot('labs')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.lab-card').filter({ hasText: '银行家算法' }).click()
  await page.locator('.animation-board').waitFor()
  await shot('phone-guide')
} finally {
  await browser?.close()
  await server.close()
}
