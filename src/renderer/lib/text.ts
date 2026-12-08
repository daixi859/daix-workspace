const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/u

/** 头像上显示的字符：中文取名最后一个字，拉丁取首字母。 */
export function avatarText(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '?'
  const chars = Array.from(trimmed)
  const last = chars[chars.length - 1] ?? '?'
  return CJK.test(last) ? last : last.toUpperCase()
}
