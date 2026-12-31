import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Page } from '@playwright/test'

// 默认从磁盘双击入口启动。若测试环境禁用 file:，仅由 Playwright 提供同一份 HTML 字节。
// 两种入口均关闭网络，并记录所有额外 HTTP 请求（含失败的请求）。
export async function standalone(page: Page) {
  const path = resolve('dist/OSLab.html')
  const fixture = process.env.OSLAB_STANDALONE_FIXTURE === '1'
  const url = fixture ? 'https://oslab.invalid/OSLab.html' : pathToFileURL(path).href
  await page.context().setOffline(true)
  if (fixture)
    await page.route(url, (route) => route.fulfill({ path, contentType: 'text/html; charset=utf-8' }))
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame() && r.url() === url) return
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  return { url, requests }
}
