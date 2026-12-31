import { test, expect } from '@playwright/test'
test('考前速查遮答、按节还原和打印样式', async ({ page }) => {
  await page.goto('/')
  await page.getByText('考前速查').click()
  const answers = page.locator('.recall-grid p:visible')
  await expect(answers).toHaveCount(18)
  await page.getByRole('button', { name: '遮住答案' }).click()
  await expect(answers).toHaveCount(0)
  await page.getByText('银行家安全序列怎么找？').click()
  await expect(answers).toHaveCount(1)
  await page.setViewportSize({ width: 710, height: 1039 })
  await page.emulateMedia({ media: 'print' })
  await expect(answers).toHaveCount(18)
  expect(await page.locator('.recall').evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(
    1039,
  )
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('link', { name: '4.4' }).click()
  await expect(page.locator('.lesson h1')).toHaveText('死锁预防与银行家算法')
})
