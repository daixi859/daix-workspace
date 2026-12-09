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

// 1. 把窗口改成 1300×800，等防抖（500ms）把窗口状态落库
await app.evaluate(({ BrowserWindow }) => {
  BrowserWindow.getAllWindows()[0].setSize(1300, 800)
})
await page.waitForTimeout(900)

// 1.5 F12 切换 DevTools（主进程 before-input-event 拦截）。
// Playwright 的 keyboard.press 走 CDP 注入渲染进程、绕过主进程输入管线，
// 所以用 sendInputEvent 走与真实键盘相同的分发路径。
const pressF12 = () =>
  app.evaluate(({ BrowserWindow }) => {
    const wc = BrowserWindow.getAllWindows()[0].webContents
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'F12' })
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'F12' })
  })
await pressF12()
await page.waitForTimeout(800)
const devtoolsOpened = await app.evaluate(({ BrowserWindow }) =>
  BrowserWindow.getAllWindows()[0].webContents.isDevToolsOpened(),
)
check('F12 打开开发者工具', devtoolsOpened === true)
await pressF12()
await page.waitForTimeout(400)
const devtoolsClosed = await app.evaluate(({ BrowserWindow }) =>
  BrowserWindow.getAllWindows()[0].webContents.isDevToolsOpened(),
)
check('F12 关闭开发者工具', devtoolsClosed === false)

// 2. 新建文档
await page.click('.rail__item[aria-label="文档"]')
await page.waitForSelector('.docs-sidebar')
const rowsBefore = await page.locator('.doc-row').count()
await page.click('button[aria-label="新建文档"]')
await page.waitForTimeout(600)
const rowsAfter = await page.locator('.doc-row').count()
check('新建文档后树里多一行', rowsAfter === rowsBefore + 1, rowsBefore + ' -> ' + rowsAfter)
const selected = page.locator('.doc-row.is-active', { hasText: '未命名文档' })
check('新建后被选中', (await selected.count()) === 1)

// 3. 切换主题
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

// 4. 禁用「文档」模块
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

// 4.5 外观:填入自定义字体,失焦提交
await page.click('.settings-nav__item:has-text("外观")')
await page.waitForTimeout(300)
await page.fill('input[aria-label="界面字体"]', 'Verdana')
await page.keyboard.press('Tab')
await page.waitForTimeout(400)
await page.evaluate(() => (window.location.hash = '#/docs'))
await page.waitForTimeout(500)
const path = await page.evaluate(() => window.location.hash)
check('禁用后路由回到概览', path === '#/overview', path)

// 5. 重启：窗口尺寸、文档数据、模块开关都要还在
await app.close()
;({ app, page } = await launch())

const size = await app.evaluate(({ BrowserWindow }) => {
  const win = BrowserWindow.getAllWindows()[0]
  const [width, height] = win.getSize()
  return { width, height }
})
check(
  '重启后窗口尺寸恢复',
  size.width === 1300 && size.height === 800,
  size.width + 'x' + size.height,
)

const fontApplied = await page.evaluate(() =>
  document.documentElement.style.getPropertyValue('--font-sans'),
)
check('重启后自定义字体仍在', fontApplied.includes('Verdana'), fontApplied || '(空)')

await page.click('.rail__item[aria-label="设置"]')
await page.waitForSelector('.settings')
await page.click('.settings-nav__item:has-text("模块")')
await page.waitForTimeout(300)
const docsStillOff = await page
  .locator('.module-row', { hasText: 'docs' })
  .locator('.ui-switch')
  .isChecked()
check('重启后文档仍是禁用状态', docsStillOff === false, String(docsStillOff))

// 6. 重新启用文档模块，验证新建的文档还在（树的展开状态是会话内的，重启后收起）
await page.locator('.module-row', { hasText: 'docs' }).locator('.ui-switch').click()
await page.waitForTimeout(400)
await page.click('.rail__item[aria-label="文档"]')
await page.waitForSelector('.docs-sidebar')
const unnamed = page.locator('.doc-row', { hasText: '未命名文档' })
check('重启后新建的文档还在', (await unnamed.count()) >= 1, (await unnamed.count()) + ' 行')

await app.close()
const failed = checks.filter((c) => !c.ok)
console.log(failed.length ? 'SMOKE FAILED: ' + failed.length : 'SMOKE PASSED')
process.exit(failed.length ? 1 : 0)
