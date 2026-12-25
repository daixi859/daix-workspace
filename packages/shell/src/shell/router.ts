/** 路由：由已登记的模块清单现拼。组合根先 registerModules，再调 createRouter。 */
import { createRouter, createWebHashHistory, type Router, type RouteRecordRaw } from 'vue-router'
import { manifests } from './registry'
import { setNavigator } from './navigate'
import { modules } from './state'

/** 建路由。清单必须是已经登记过的那份，所以调用点必须在 registerModules 之后。 */
export function createAppRouter(): Router {
  const moduleRoutes: RouteRecordRaw[] = manifests().flatMap((manifest) => manifest.routes)

  const router = createRouter({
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

  // 被禁用的模块不可访问，导航栏里也不会出现
  router.beforeEach((to) => {
    const id = to.path.split('/')[1]
    if (id && modules.value.disabled.includes(id)) return { path: '/overview' }
    return true
  })

  return router
}
