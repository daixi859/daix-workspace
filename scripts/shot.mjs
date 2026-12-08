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

await page.click('.rail__item[aria-label="任务"]')
await page.waitForSelector('.task-table', { timeout: 10000 })
await page.click('.task-row')
await page.waitForTimeout(300)
await shot('02-tasks-list.png')

// 新建任务对话框
await page.click('button:has-text("新建任务")')
await page.waitForSelector('.ui-dialog[open]', { timeout: 5000 })
await shot('11-task-dialog.png')
await page.keyboard.press('Escape')
await page.waitForTimeout(300)

// 检查器里的状态下拉（原生 popover + 锚点定位）
await page.click('.inspector-field .ui-select')
await page.waitForSelector('.ui-menu__content:popover-open', { timeout: 5000 })
await shot('12-select-menu.png')
await page.keyboard.press('Escape')
await page.waitForTimeout(200)

await page.click('.ui-segmented__item:has-text("看板")')
await page.waitForSelector('.board__column', { timeout: 10000 })
await shot('03-tasks-board.png')

await page.click('.rail__item[aria-label="文档"]')
await page.waitForSelector('.markdown', { timeout: 10000 })
await page.waitForTimeout(400)
await shot('04-docs.png')

await page.click('.rail__item[aria-label="项目"]')
await page.waitForSelector('.project-table', { timeout: 10000 })
await page.click('.project-row')
await page.waitForTimeout(300)
await shot('05-projects.png')

await page.click('.rail__item[aria-label="设置"]')
await page.waitForSelector('.settings', { timeout: 10000 })
await shot('06-settings-appearance.png')

await page.keyboard.press('Control+k')
await page.waitForSelector('.palette[open]', { timeout: 5000 })
await page.keyboard.type('文档')
await page.waitForTimeout(250)
await shot('07-command-palette.png')
await page.keyboard.press('Escape')
await page.waitForTimeout(200)

await page.keyboard.press('Control+1')
await page.waitForSelector('.overview', { timeout: 5000 })
await page.click('.titlebar__right .ui-icon-button[aria-label="切换到亮色主题"]')
await page.waitForTimeout(500)
await shot('08-overview-light.png')

await page.keyboard.press('Control+2')
await page.waitForSelector('.module', { timeout: 5000 })
await page.click('.ui-segmented__item:has-text("列表")')
await page.waitForSelector('.task-table', { timeout: 5000 })
await page.waitForTimeout(300)
await shot('09-tasks-light.png')

await page.keyboard.press('Control+5')
await page.waitForSelector('.settings', { timeout: 5000 })
await page.click('.settings-nav__item:has-text("模块")')
await page.waitForTimeout(300)
await shot('10-settings-modules.png')

console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no page errors')
await app.close()
