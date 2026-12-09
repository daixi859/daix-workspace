/** 文档树共享逻辑：主进程存储与渲染端实体缓存共用。 */

/** 收集一棵子树（含自身）的全部 id；parentId 形成树。 */
export function collectSubtree(
  items: { id: string; parentId: string | null }[],
  rootId: string,
): string[] {
  const removed: string[] = [rootId]
  let grew = true
  while (grew) {
    grew = false
    for (const item of items) {
      if (item.parentId && removed.includes(item.parentId) && !removed.includes(item.id)) {
        removed.push(item.id)
        grew = true
      }
    }
  }
  return removed
}
