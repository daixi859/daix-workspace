# 弹层与对话框用平台原生能力，不引入组件库

弹层、下拉、提示、对话框这类部件需要焦点管理与键盘导航。我们决定直接用 Chromium 提供的平台能力：对话框用 `<dialog>` + `showModal()`；菜单与选择用 `popover="auto"` + `commandfor` / `command="toggle-popover"` + 锚点定位（`anchor-name` / `position-anchor` / `position-area` / `position-try-fallbacks`），方向键导航由自己维护；工具提示用 `popover="manual"` + 锚点定位。

备选是 Reka UI 2.12（原名 radix-vue），它活跃、覆盖全，但对话框是用 `div` 加 `role="dialog"` / `aria-modal` 重新实现的，并且浮层 Teleport 到 `body`：在原生模态 `<dialog>` 里打开 Reka 的下拉会被模态的 inert 挡住。整套组件库则会把外观和它自己的变量体系一起带进来，与 ADR 0002 冲突。

后果：浮层全部在 top layer，不会被滚动容器裁剪，也不存在 z-index 管理；显示隐藏、方向键、Esc 与焦点归还由我们维护；`interestfor` 在 Electron 45 的 Chromium 156 上还不可用，工具提示因此是手写的 popover，等升级 Electron 后可以简化。
