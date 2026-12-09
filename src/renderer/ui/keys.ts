import type { InjectionKey } from 'vue'

interface MenuContext {
  close: () => void
}

export const menuKey: InjectionKey<MenuContext> = Symbol('ui-menu')
