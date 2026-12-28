/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Gamepad2 } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import GameDevView from './views/GameDevView.vue'
import LabView from './views/LabView.vue'

export const gameDevManifest: ModuleManifest = {
  id: '2dgd',
  title: '2D 游戏开发',
  icon: Gamepad2,
  routes: [
    { path: '/2dgd/lab/:slug?', name: '2dgd-lab', component: LabView },
    { path: '/2dgd/:slug?', name: '2dgd', component: GameDevView },
  ],
}
