import { BookOpen } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { currentPath, navigate } from '@renderer/shell/navigate'
import type { ModuleManifest } from '@renderer/shell/types'
import { createDoc, createFolder } from './actions'
import DocInspector from './components/DocInspector.vue'
import DocsSidebar from './components/DocsSidebar.vue'
import DocsView from './views/DocsView.vue'
import {
  docCount,
  ensureExpanded,
  folderCount,
  mode,
  myDocCount,
  selectedDoc,
  selectedDocId,
} from './state'

export const docsManifest: ModuleManifest = {
  id: 'docs',
  title: '文档',
  icon: BookOpen,
  sidebar: DocsSidebar,
  inspector: DocInspector,
  inspectorTitle: () => '文档信息',
  hasInspector: () => selectedDoc.value !== null,
  status: () => [
    { text: docCount.value + ' 篇文档' },
    { text: folderCount.value + ' 个文件夹', tone: 'muted' },
    { text: '我写的 ' + myDocCount.value, tone: 'muted' },
  ],
  commands: () => [
    {
      id: 'docs:new',
      title: '新建文档',
      keywords: 'new doc 新建 文档',
      shortcut: 'Mod+N',
      run: () => {
        if (currentPath() !== '/docs') navigate('/docs')
        void createDoc(selectedDoc.value?.kind === 'folder' ? selectedDoc.value.id : null)
      },
    },
    {
      id: 'docs:new-folder',
      title: '新建文件夹',
      keywords: 'new folder 新建 文件夹',
      run: () => {
        if (currentPath() !== '/docs') navigate('/docs')
        void createFolder(null)
      },
    },
    {
      id: 'docs:mode-split',
      title: '文档：分栏（编辑 + 预览）',
      keywords: 'split 分栏',
      run: () => (mode.value = 'split'),
    },
    {
      id: 'docs:mode-preview',
      title: '文档：只看预览',
      keywords: 'preview 预览',
      run: () => (mode.value = 'preview'),
    },
  ],
  shortcuts: () => [
    {
      key: 'Mod+N',
      run: () => {
        void createDoc(selectedDoc.value?.kind === 'folder' ? selectedDoc.value.id : null)
      },
    },
  ],
  reveal: (kind, id) => {
    if (kind !== 'doc') return
    if (!entities.documents.value.some((doc) => doc.id === id)) return
    ensureExpanded(id)
    selectedDocId.value = id
    navigate('/docs')
  },
  routes: [{ path: '/docs', name: 'docs', component: DocsView }],
}
