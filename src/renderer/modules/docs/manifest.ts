import { BookOpen } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { navigate } from '@renderer/shell/navigate'
import type { ModuleManifest } from '@renderer/shell/types'
import { createDoc } from './actions'
import DocInspector from './components/DocInspector.vue'
import DocsSidebar from './components/DocsSidebar.vue'
import DocsView from './views/DocsView.vue'
import {
  docCount,
  ensureExpanded,
  folderCount,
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
