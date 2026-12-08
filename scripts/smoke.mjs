import { _electron as electron } from 'playwright'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

delete process.env.ELECTRON_RUN_AS_NODE
const userData = mkdtempSync(join(tmpdir(), 'wsv-smoke-'))
const checks = []
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail })
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : ''))
}

async function launch() {
  const app = await electron.launch({
    args: ['.', '--user-data-dir=' + userData],
    env: { ...process.env },
  })
  const page = await app.firstWindow()
  await page.waitForSelector('.app-shell', { timeout: 30000 })
  await page.waitForTimeout(500)
  return { app, page }
}

let { app, page } = await launch()

// 1. 新建任务
await page.click('.rail__item[aria-label="任务"]')
await page.waitForSelector('.task-table')
const before = await page.locator('.task-row').count()
await page.click('button:has-text("新建任务")')
await page.waitForSelector('.ui-dialog[open]')
await page.fill('.ui-dialog input[aria-label="任务标题"]', '冒烟测试任务')
await page.click('.ui-dialog button:has-text("创建任务")')
await page.waitForTimeout(600)
const after = await page.locator('.task-row').count()
const selectedTitle = await page.locator('.inspector-title').inputValue()
check('新建任务后列表多一行', after === before + 1, before + ' -> ' + after)
check('新建后被选中', selectedTitle === '冒烟测试任务', selectedTitle)

// 2. 切换主题
const schemeBefore = await page.evaluate(
  () => getComputedStyle(document.documentElement).colorScheme,
)
await page.click('.titlebar__right .ui-icon-button[aria-label="切换到亮色主题"]')
await page.waitForTimeout(400)
const schemeAfter = await page.evaluate(
  () => getComputedStyle(document.documentElement).colorScheme,
)
check(
  '主题切换生效',
  schemeBefore === 'dark' && schemeAfter === 'light',
  schemeBefore + ' -> ' + schemeAfter,
)
await page.click('.titlebar__right .ui-icon-button[aria-label="切换到暗色主题"]')
await page.waitForTimeout(300)

// 3. 禁用「文档」模块
await page.click('.rail__item[aria-label="设置"]')
await page.waitForSelector('.settings')
await page.click('.settings-nav__item:has-text("模块")')
await page.waitForTimeout(300)
const docsRow = page.locator('.module-row', { hasText: 'docs' })
await docsRow.locator('.ui-switch').click()
await page.waitForTimeout(400)
const railLabels = await page
  .locator('.rail__item')
  .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
check('禁用后导航栏没有文档', !railLabels.includes('文档'), railLabels.join('/'))
await page.evaluate(() => (window.location.hash = '#/docs'))
await page.waitForTimeout(500)
const path = await page.evaluate(() => window.location.hash)
check('禁用后路由回到概览', path === '#/overview', path)

// 4. 重启后数据与模块状态仍在
await app.close()
;({ app, page } = await launch())
await page.click('.rail__item[aria-label="任务"]')
await page.waitForSelector('.task-table')
const persisted = await page.locator('.task-row', { hasText: '冒烟测试任务' }).count()
check('重启后新建的任务还在', persisted === 1, String(persisted))
await page.click('.rail__item[aria-label="设置"]')
await page.click('.settings-nav__item:has-text("模块")')
await page.waitForTimeout(300)
const docsStillOff = await page
  .locator('.module-row', { hasText: 'docs' })
  .locator('.ui-switch')
  .isChecked()
check('重启后文档仍是禁用状态', docsStillOff === false, String(docsStillOff))

await app.close()
const failed = checks.filter((c) => !c.ok)
console.log(failed.length ? 'SMOKE FAILED: ' + failed.length : 'SMOKE PASSED')
process.exit(failed.length ? 1 : 0)
