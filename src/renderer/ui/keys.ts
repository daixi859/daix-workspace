import type { InjectionKey } from 'vue'

export interface MenuContext {
  close: () => void
}

export const menuKey: InjectionKey<MenuContext> = Symbol('ui-menu')
