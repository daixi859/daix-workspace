<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiTextarea from '@workbench/shell/ui/UiTextarea.vue'
import type { CommunityConfigInfo } from '@workbench/contracts/types'
import { config } from '../state'

const cookie = ref('')
const appId = ref('')
const communityId = ref('')
const saving = ref(false)

/** 回填已保存的 APP_ID 与社群 ID；Cookie 只知道有没有，不回显。 */
function applyConfig(info: CommunityConfigInfo): void {
  appId.value = info.appId
  communityId.value = info.communityId
}

onMounted(async () => {
  applyConfig(await service.community.config())
})

async function save(): Promise<void> {
  if (!appId.value.trim() || !communityId.value.trim()) {
    toast('APP_ID 与社群 ID 不能为空', 'danger')
    return
  }
  saving.value = true
  const result = await service.community.saveConfig({
    appId: appId.value.trim(),
    communityId: communityId.value.trim(),
    cookie: cookie.value.trim(),
  })
  saving.value = false
  if (!result.ok || !result.data) {
    toast(result.message ?? '保存失败', 'danger')
    return
  }
  applyConfig(result.data)
  cookie.value = ''
  config.value = result.data
  toast('已保存，回到里海的朋友们即可拉取', 'success')
}
</script>

<template>
  <SettingsSection
    title="里海的朋友们"
    hint="社群拉取用的登录信息；Cookie 经系统加密后只保存在本机。"
  >
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">Cookie</span>
        <span class="settings__row-hint">
          {{
            config.hasCookie
              ? '已保存；留空表示保留已有的 Cookie'
              : '浏览器打开社群 → F12 → Network → get_feeds_list 请求 → Request Headers 里的 cookie 整串'
          }}
        </span>
      </div>
      <div class="settings__row-control community-settings__wide">
        <UiTextarea
          v-model="cookie"
          monospace
          :rows="5"
          label="Cookie"
          placeholder="粘贴 cookie 整串"
        />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">APP_ID</span>
        <span class="settings__row-hint">社群页面地址栏里 app_id= 后面那一段</span>
      </div>
      <div class="settings__row-control">
        <UiInput v-model="appId" label="APP_ID" placeholder="appXXXXXXXXXX" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">社群 ID</span>
        <span class="settings__row-hint">社群页面地址栏里域名后第一段，c_ 开头</span>
      </div>
      <div class="settings__row-control">
        <UiInput v-model="communityId" label="社群 ID" placeholder="c_xxxxxxxxxxxx" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">保存</span>
        <span class="settings__row-hint">Cookie 是否有效要到拉取时才知道</span>
      </div>
      <div class="settings__row-control">
        <UiButton :disabled="saving" @click="save">保存配置</UiButton>
      </div>
    </div>
  </SettingsSection>
</template>

<style>
.community-settings__wide {
  width: 100%;
}
</style>
