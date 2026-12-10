import { _electron as electron } from 'playwright'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// 这台机器的环境里 ELECTRON_RUN_AS_NODE=1，会让 Electron 以纯 Node 运行
delete process.env.ELECTRON_RUN_AS_NODE

const outDir = join(process.cwd(), 'docs', 'screenshots')
mkdirSync(outDir, { recursive: true })
const userData = mkdtempSync(join(tmpdir(), 'wsv-user-'))

const app = await electron.launch({
  args: ['.', '--user-data-dir=' + userData],
  env: { ...process.env },
})
const page = await app.firstWindow()
const errors = []
page.on('pageerror', (error) => errors.push('PAGEERROR ' + error.message))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push('CONSOLE ' + message.text())
})

async function shot(name) {
  // 把鼠标挪开，避免截图里留下刚点过的按钮的提示
  await page.mouse.move(760, 890)
  await page.waitForTimeout(300)
  await page.screenshot({ path: join(outDir, name) })
  console.log('shot', name)
}

await page.waitForSelector('.app-shell', { timeout: 30000 })
await page.waitForTimeout(600)
await shot('01-overview-dark.png')

await page.click('.rail__item[aria-label="文档"]')
await page.waitForSelector('.markdown', { timeout: 10000 })
await page.waitForTimeout(400)
await shot('02-docs.png')

// 选中一篇文档，截检查器（标签与元信息）。树默认折叠，先展开「设计」文件夹
await page.locator('.doc-row', { hasText: '设计' }).first().click()
await page.waitForTimeout(300)
await page.locator('.doc-row', { hasText: '设计规范' }).first().click()
await page.waitForTimeout(400)
await shot('03-docs-inspector.png')

// 服务管理模块：日志页签与代理配置页签（空状态，项目路径未配置时的引导文案也在里面）
await page.click('.rail__item[aria-label="服务管理"]')
await page.waitForTimeout(400)
await shot('06-services.png')

await page.locator('.ui-segmented__item', { hasText: '代理配置' }).click()
await page.waitForTimeout(300)
await shot('07-proxy.png')

await page.click('.rail__item[aria-label="设置"]')
await page.waitForSelector('.settings', { timeout: 10000 })
await shot('04-settings-appearance.png')

await page.click('.rail__item[aria-label="概览"]')
await page.waitForSelector('.overview', { timeout: 5000 })
await page.click('.titlebar__right .ui-icon-button[aria-label="切换到亮色主题"]')
await page.waitForTimeout(500)
await shot('05-overview-light.png')

console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no page errors')
await app.close()
