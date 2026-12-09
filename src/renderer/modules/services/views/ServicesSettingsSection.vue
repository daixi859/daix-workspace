<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { service } from '@renderer/data/service'
import SettingsSection from '@renderer/shell/components/SettingsSection.vue'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiTextarea from '@renderer/ui/UiTextarea.vue'
import { parsePathList } from '@shared/plm-paths'
import type { PlmPaths } from '@shared/types'

const v20 = ref('')
const v11 = ref('')
const saving = ref(false)

onMounted(async () => {
  const paths = await service.services.paths()
  v20.value = paths.v20.join('\n')
  v11.value = paths.v11.join('\n')
})

async function save(): Promise<void> {
  saving.value = true
  // 清洗规则单处定义在 @shared/plm-paths，这里只负责把原文交上去
  const input: PlmPaths = { v20: parsePathList(v20.value), v11: parsePathList(v11.value) }
  const saved = await service.services.setPaths(input)
  saving.value = false
  v20.value = saved.v20.join('\n')
  v11.value = saved.v11.join('\n')
  toast('已保存，回到服务管理点刷新即可重新扫描', 'success')
}
</script>

<template>
  <SettingsSection
    title="服务管理"
    hint="PLM 项目根目录按版本配置；服务扫描读各目录 package.json 的 serve 脚本，代理同步写到 v20 项目。"
  >
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">PLM v20 项目路径</span>
        <span class="settings__row-hint">每行一个目录，也可用逗号分隔</span>
      </div>
      <div class="settings__row-control">
        <UiTextarea v-model="v20" monospace label="PLM v20 项目路径" />
      </div>
    </div>
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">PLM v11 项目路径</span>
        <span class="settings__row-hint">v11 服务固定用 nvm 里的 node 18 启动</span>
      </div>
      <div class="settings__row-control">
        <UiTextarea v-model="v11" monospace label="PLM v11 项目路径" />
      </div>
    </div>
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">保存</span>
        <span class="settings__row-hint">保存后回服务管理模块点刷新</span>
      </div>
      <div class="settings__row-control">
        <UiButton size="sm" :disabled="saving" @click="save">保存路径</UiButton>
      </div>
    </div>
  </SettingsSection>
</template>
