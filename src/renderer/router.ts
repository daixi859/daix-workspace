import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { manifests } from '@renderer/shell/registry'
import { setNavigator } from '@renderer/shell/navigate'
import { modules } from '@renderer/shell/state'

const moduleRoutes: RouteRecordRaw[] = manifests.flatMap((manifest) => manifest.routes)

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/overview' },
    ...moduleRoutes,
    { path: '/:pathMatch(.*)*', redirect: '/overview' },
  ],
})

setNavigator((path) => {
  void router.push(path)
})

// 被禁用的模块不可访问，导航栏、命令面板里也不会出现
router.beforeEach((to) => {
  const id = to.path.split('/')[1]
  if (id && (modules.value.disabled as string[]).includes(id)) return { path: '/overview' }
  return true
})
