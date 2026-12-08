const isMac = navigator.platform.toLowerCase().includes('mac')

/** 快捷键写法：Mod 在 macOS 上是 ⌘，其余平台是 Ctrl。 */
export function formatShortcut(shortcut: string): string {
  return shortcut
    .replace('Mod', isMac ? '⌘' : 'Ctrl')
    .replace('Shift', isMac ? '⇧' : 'Shift')
    .replace('Alt', isMac ? '⌥' : 'Alt')
    .replace('Backspace', '⌫')
}

export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parts = shortcut.split('+')
  const key = (parts[parts.length - 1] ?? '').toLowerCase()
  const needMod = parts.includes('Mod')
  const needShift = parts.includes('Shift')
  const needAlt = parts.includes('Alt')
  const mod = isMac ? event.metaKey : event.ctrlKey
  if (needMod !== mod) return false
  if (needShift !== event.shiftKey) return false
  if (needAlt !== event.altKey) return false
  return event.key.toLowerCase() === key
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  )
}

export function isTypingInField(event: KeyboardEvent): boolean {
  return isEditableTarget(event.target)
}
