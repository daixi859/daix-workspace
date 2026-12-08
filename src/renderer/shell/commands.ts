import type { CommandDescriptor } from './types'
import { resolvedTheme, setAppearance, toggleInspector, toggleSidebar, toggleTheme } from './state'

/** 外壳自己的命令，与模块命令一起出现在命令面板里。 */
export function shellCommands(): CommandDescriptor[] {
  return [
    {
      id: 'shell:theme',
      title: resolvedTheme.value === 'dark' ? '切换到亮色主题' : '切换到暗色主题',
      keywords: 'theme 主题 亮 暗',
      run: () => toggleTheme(),
    },
    {
      id: 'shell:theme-light',
      title: '外观：亮色主题',
      keywords: 'theme light 亮色',
      run: () => void setAppearance({ theme: 'light' }),
    },
    {
      id: 'shell:theme-dark',
      title: '外观：暗色主题',
      keywords: 'theme dark 暗色',
      run: () => void setAppearance({ theme: 'dark' }),
    },
    {
      id: 'shell:theme-system',
      title: '外观：跟随系统',
      keywords: 'theme system 跟随系统',
      run: () => void setAppearance({ theme: 'system' }),
    },
    {
      id: 'shell:sidebar',
      title: '展开 / 收起模块侧边栏',
      keywords: 'sidebar 侧边栏',
      shortcut: 'Mod+B',
      run: () => toggleSidebar(),
    },
    {
      id: 'shell:inspector',
      title: '展开 / 收起检查器',
      keywords: 'inspector 检查器 详情',
      shortcut: 'Mod+\\',
      run: () => toggleInspector(),
    },
  ]
}
