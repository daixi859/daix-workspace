<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiTextarea from '@workbench/shell/ui/UiTextarea.vue'
import { parsePathList } from '@workbench/contracts/plm-paths'
import { PLM_VERSIONS } from '@workbench/contracts/types'
import type { PlmPaths, PlmVersion } from '@workbench/contracts/types'

/** 三个版本的项目路径字段；标题与提示只在表里写一次，保存逻辑同构。 */
const FIELDS: { version: PlmVersion; title: string; hint: string }[] = [
  { version: 'v20', title: 'PLM v20 项目路径', hint: '每行一个目录，也可用逗号分隔' },
  { version: 'v11', title: 'PLM v11 项目路径', hint: 'v11 服务固定用 nvm 里的 node 18 启动' },
  {
    version: 'v20-backend',
    title: 'v20 后端项目路径',
    hint: '每行一个目录，填各后端仓库的上一级目录（如 D:\\workspace\\plmv21java）',
  },
]

const text = reactive<Record<PlmVersion, string>>({ v20: '', v11: '', 'v20-backend': '' })
const saving = ref(false)

onMounted(async () => {
  const paths = await service.services.paths()
  for (const version of PLM_VERSIONS) text[version] = paths[version].join('\n')
})

async function save(): Promise<void> {
  saving.value = true
  // 清洗规则单处定义在 contracts 的 plm-paths，这里只负责把原文交上去
  const input = Object.fromEntries(
    PLM_VERSIONS.map((version) => [version, parsePathList(text[version])]),
  ) as PlmPaths
  const saved = await service.services.setPaths(input)
  saving.value = false
  for (const version of PLM_VERSIONS) text[version] = saved[version].join('\n')
  toast('已保存，回到服务管理点刷新即可重新扫描', 'success')
}
</script>

<template>
  <SettingsSection
    title="服务管理"
    hint="PLM 项目根目录按版本配置；前端服务扫 package.json 的 serve 脚本，v20 后端按内置清单识别各后端仓库，代理同步写到 v20 项目。"
  >
    <div v-for="field in FIELDS" :key="field.version" class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">{{ field.title }}</span>
        <span class="settings__row-hint">{{ field.hint }}</span>
      </div>
      <div class="settings__row-control">
        <UiTextarea v-model="text[field.version]" monospace :label="field.title" />
      </div>
    </div>
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">保存</span>
        <span class="settings__row-hint">保存后回服务管理模块点刷新</span>
      </div>
      <div class="settings__row-control">
        <UiButton :disabled="saving" @click="save">保存路径</UiButton>
      </div>
    </div>
  </SettingsSection>
</template>
