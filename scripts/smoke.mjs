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

// 1. 把窗口改成 1300×800，等防抖（500ms）把窗口状态落库。
// 125% 缩放下列无边框窗口的 setSize 与 getSize 本身差几个像素，期望值以设置后实际读到的为准。
await app.evaluate(({ BrowserWindow }) => {
  BrowserWindow.getAllWindows()[0].setSize(1300, 800)
})
const expectedSize = await app.evaluate(({ BrowserWindow }) =>
  BrowserWindow.getAllWindows()[0].getSize(),
)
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

// 4.6 里海的朋友们：空归档给引导，设置里有它的分区
await page.click('.rail__item[aria-label="里海的朋友们"]')
await page.waitForSelector('.community', { timeout: 10000 })
await page.waitForSelector('.community .ui-empty__title', { timeout: 10000 })
const emptyTip = (await page.locator('.community .ui-empty__title').textContent()) ?? ''
check('里海的朋友们显示空归档引导', emptyTip.includes('还没有动态'), emptyTip)

// 清除筛选要把搜索框一起清空：防抖里的旧词不能再写回 keyword
const search = page.locator('input[aria-label="搜索动态"]')
await search.fill('茅台')
await page.waitForTimeout(500)
await page.click('.community-sidebar button:has-text("清除筛选")')
await page.waitForTimeout(100)
const searchValue = await search.inputValue()
check('清除筛选后搜索框为空', searchValue === '', searchValue)

await page.click('.rail__item[aria-label="设置"]')
await page.waitForSelector('.settings')
await page.waitForTimeout(200)
const communitySection = await page
  .locator('.settings-nav__item', { hasText: '里海的朋友们' })
  .count()
check('设置里有里海的朋友们分区', communitySection === 1, String(communitySection))

// 4.7 未配置 Cookie 时按 F5：提示并跳到社群设置分区
await page.click('.rail__item[aria-label="里海的朋友们"]')
await page.waitForSelector('.community')
// 焦点在搜索框里也要能按 F5
await page.click('input[aria-label="搜索动态"]')
await page.keyboard.press('F5')
await page.waitForTimeout(800)
const afterF5 = await page.evaluate(() => window.location.hash)
check('未配置时快捷拉取跳到社群设置', afterF5 === '#/settings/community', afterF5)

// 5. 重启：窗口尺寸、文档数据、模块开关都要还在
await app.close()
;({ app, page } = await launch())

const size = await app.evaluate(({ BrowserWindow }) => {
  const win = BrowserWindow.getAllWindows()[0]
  const [width, height] = win.getSize()
  return { width, height }
})
// 125% 缩放下无边框窗口每次设置尺寸都会多出 1~2 像素（DPI 取整），这里留几像素容差；
// 真正丢了状态会退回默认的 1440×900，差得远，测得出。
const WINDOW_SIZE_TOLERANCE = 12
check(
  '重启后窗口尺寸恢复',
  Math.abs(size.width - expectedSize[0]) <= WINDOW_SIZE_TOLERANCE &&
    Math.abs(size.height - expectedSize[1]) <= WINDOW_SIZE_TOLERANCE,
  size.width + 'x' + size.height + '（设置后 ' + expectedSize.join('x') + '）',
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
