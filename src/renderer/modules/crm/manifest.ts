import { CalendarClock, KeyRound } from '@lucide/vue'
import type { ModuleManifest } from '@renderer/shell/types'
import OverviewCrmCard from './components/OverviewCrmCard.vue'
import CrmSettingsSection from './views/CrmSettingsSection.vue'
import CrmView from './views/CrmView.vue'
import { overtimeTotalHour, unfinishedTaskCount } from './state'

export const crmManifest: ModuleManifest = {
  id: 'crm',
  title: 'CRM',
  icon: CalendarClock,
  status: () => [
    { text: unfinishedTaskCount.value + ' 个未完成任务' },
    {
      text:
        overtimeTotalHour.value !== null ? '加班 ' + overtimeTotalHour.value + ' h' : '加班待同步',
      tone: 'muted',
    },
  ],
  // 集成配置跟着模块走：模块被禁用后这个设置分区也不再出现
  settingsSections: [{ id: 'crm', label: 'CRM', icon: KeyRound, component: CrmSettingsSection }],
  overviewCards: [{ id: 'crm', label: 'CRM', component: OverviewCrmCard }],
  routes: [{ path: '/crm', name: 'crm', component: CrmView }],
}
