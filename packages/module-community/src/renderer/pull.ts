/**
 * 拉取：进度推送、拉取对话框与结束后的重读都在这里。
 * 视图只读进度；「结束后要刷新谁」由创建时传入的 onSettled 决定。
 */
import { computed, ref, shallowRef, type ComputedRef, type Ref, type ShallowRef } from 'vue'
import { service } from '@workbench/shell/data/service'
import { navigate } from '@workbench/shell/shell/navigate'
import { toast } from '@workbench/shell/shell/state'
import { createPullState } from '@workbench/contracts/types'
import type { PullMode, PullRequest, PullState } from '@workbench/contracts/types'
import { formatCount } from './format'

const MODE_TEXT: Record<PullMode, string> = {
  quick: '快捷拉取',
  range: '区间拉取',
  full: '全量拉取',
}

export interface PullRun {
  state: ShallowRef<PullState>
  /** 进度文案：工具栏与状态栏共用。 */
  text: ComputedRef<string>
  /** 打开的是哪个拉取对话框；null 表示都关着。 */
  dialog: Ref<'range' | 'full' | null>
  pulling: ComputedRef<boolean>
  start(request: PullRequest): Promise<void>
  /** 快捷拉取：上次拉取时间那一天到今天。 */
  quick(): void
  cancel(): void
  /** 接进度推送并读一次当前状态；首次调用返回 true。 */
  init(): Promise<boolean>
}

export function createPullRun(options: { onSettled: () => void }): PullRun {
  const state = shallowRef<PullState>(createPullState())
  const dialog = ref<'range' | 'full' | null>(null)
  const pulling = computed(() => state.value.status === 'running')
  let inited = false

  const text = computed(() => {
    const current = state.value
    if (current.phase === 'comments')
      return (
        '补全评论 · 已补 ' +
        formatCount(current.completed) +
        ' 条动态 · ' +
        formatCount(current.comments) +
        ' 条评论'
      )
    return (
      '拉取中 · 第 ' +
      formatCount(current.pages) +
      ' 页 · ' +
      formatCount(current.posts) +
      ' 条动态'
    )
  })

  function onState(next: PullState): void {
    const before = state.value.status
    state.value = next
    if (next.status === 'running') return
    if (before !== 'running') return
    // 跑完、取消、失败：已经写进归档的页要显示出来，统计也要重读
    options.onSettled()
    if (next.status === 'done')
      toast(
        MODE_TEXT[next.mode ?? 'quick'] +
          '完成：列表 ' +
          formatCount(next.pages) +
          ' 页，动态 ' +
          formatCount(next.posts) +
          ' 条，补全评论 ' +
          formatCount(next.completed) +
          ' 条动态',
        'success',
      )
    else if (next.status === 'failed') toast(next.message ?? '拉取失败', 'danger')
    else if (next.status === 'cancelled') toast('已取消拉取，已取回的部分已保存', 'info')
  }

  async function start(request: PullRequest): Promise<void> {
    if (pulling.value) return
    dialog.value = null
    const result = await service.community.pull(request)
    if (result.ok) return
    toast(result.message ?? '拉取失败', 'danger')
    // 没配置或 Cookie 失效：直接送到设置分区
    if (result.needsSetup || result.unauthenticated) navigate('/settings/community')
  }

  function quick(): void {
    void start({ mode: 'quick' })
  }

  function cancel(): void {
    void service.community.cancelPull()
  }

  async function init(): Promise<boolean> {
    if (inited) return false
    inited = true
    service.community.onPull(onState)
    state.value = await service.community.pullState()
    return true
  }

  return { state, text, dialog, pulling, start, quick, cancel, init }
}
