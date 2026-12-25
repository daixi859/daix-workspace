<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ExternalLink } from '@lucide/vue'
import { service } from '@workbench/shell/data/service'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import type { CrmSessionInfo } from '@workbench/contracts/types'
import { loadSessionInfo, refreshAll, sessionInfo } from '../state'

// 钉钉考勤 MCP 实例详情页：打开后把个人网关地址粘贴进来
const DINGTALK_MCP_GUIDE =
  'https://aihub.dingtalk.com/#/detail?instanceId=4873139&detailType=instanceMcpDetail&mcpId=9668'

const account = ref('')
const password = ref('')
const mcpUrl = ref('')
const saving = ref(false)
const testing = ref(false)

/** 回填已保存的账号与地址：否则再次点保存会被当成空输入。 */
function applySession(info: CrmSessionInfo | null): void {
  if (!info) return
  if (info.crmAccount) account.value = info.crmAccount
  if (info.dingtalkMcpUrl) mcpUrl.value = info.dingtalkMcpUrl
}

// 登录态与 CRM 页共用同一份模块状态（ADR 0005）
watch(sessionInfo, applySession)
onMounted(() => {
  applySession(sessionInfo.value)
  void loadSessionInfo()
})

async function save(): Promise<void> {
  // 已保存过账号时，留空表示沿用原账号（与密码留空同理）
  if (!account.value.trim() && !sessionInfo.value?.hasCredentials) {
    toast('请填写 CRM 账号', 'danger')
    return
  }
  saving.value = true
  const result = await service.crm.setCredentials({
    crmAccount: account.value.trim(),
    crmPassword: password.value,
    dingtalkMcpUrl: mcpUrl.value.trim(),
  })
  saving.value = false
  if (result.ok) {
    await loadSessionInfo()
    applySession(sessionInfo.value)
    password.value = ''
    // 凭证刚就位（或换号），后台补拉一轮业务数据，回 CRM 页就有缓存可看
    void refreshAll()
    toast(
      result.message ? '已保存；' + result.message : '已保存',
      result.message ? 'info' : 'success',
    )
  } else {
    toast(result.message ?? '保存失败', 'danger')
  }
}

async function testLogin(): Promise<void> {
  testing.value = true
  const result = await service.crm.login()
  testing.value = false
  if (result.ok) {
    await loadSessionInfo()
    void refreshAll()
    const name = result.data?.userFullName || result.data?.userName
    toast(name ? '登录成功：' + name : '登录成功', 'success')
  } else {
    toast(result.message ?? '登录失败', 'danger')
  }
}

function openGuide(): void {
  void service.app.openExternal(DINGTALK_MCP_GUIDE)
}
</script>

<template>
  <SettingsSection title="CRM" hint="CRM 与钉钉考勤的集成配置；密码经系统加密后只保存在本机。">
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">CRM 账号</span>
        <span class="settings__row-hint">
          {{
            sessionInfo?.crmAccountMasked ? '已保存：' + sessionInfo.crmAccountMasked : '尚未保存'
          }}
        </span>
      </div>
      <div class="settings__row-control">
        <UiInput v-model="account" label="CRM 账号" placeholder="CRM 用户名" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">CRM 密码</span>
        <span class="settings__row-hint">留空表示保留已保存的密码</span>
      </div>
      <div class="settings__row-control">
        <UiInput
          v-model="password"
          type="password"
          label="CRM 密码"
          placeholder="留空保留已有密码"
        />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">钉钉考勤 MCP 地址</span>
        <span class="settings__row-hint">
          {{
            sessionInfo?.hasDingtalkMcpUrl
              ? '已配置'
              : '加班统计的数据源；从钉钉 MCP 实例详情页获取'
          }}
        </span>
      </div>
      <div class="settings__row-control">
        <UiInput v-model="mcpUrl" label="钉钉考勤 MCP 地址" placeholder="粘贴 MCP 网关地址" />
        <UiButton :icon="ExternalLink" size="sm" label="打开获取地址" @click="openGuide">
          获取地址
        </UiButton>
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">登录</span>
        <span class="settings__row-hint">
          {{
            sessionInfo?.loggedIn
              ? '已登录：' + (sessionInfo.userFullName || sessionInfo.userName)
              : '未登录'
          }}
        </span>
      </div>
      <div class="settings__row-control">
        <UiButton :disabled="saving" @click="save">保存配置</UiButton>
        <UiButton :disabled="testing || saving" @click="testLogin">测试登录</UiButton>
      </div>
    </div>
  </SettingsSection>
</template>
