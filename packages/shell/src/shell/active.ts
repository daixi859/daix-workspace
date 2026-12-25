import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'
import { useRoute } from 'vue-router'
import { manifestById, moduleIdFromPath } from './registry'
import type { ModuleManifest } from './types'

const activeKey: InjectionKey<ComputedRef<ModuleManifest | null>> = Symbol('active-module')

/** 在外壳根组件里调用一次：当前模块由路由决定。 */
export function provideActiveModule(): ComputedRef<ModuleManifest | null> {
  const route = useRoute()
  const active = computed(() => manifestById.value.get(moduleIdFromPath(route.path)) ?? null)
  provide(activeKey, active)
  return active
}

export function useActiveModule(): ComputedRef<ModuleManifest | null> {
  return inject(activeKey, null) ?? computed(() => null)
}
