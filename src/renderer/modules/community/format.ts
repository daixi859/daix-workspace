/** 里海的朋友们模块的显示格式：时间、数量、文件大小。 */

/** 接口的时间是「YYYY-MM-DD HH:mm:ss」，按本地时间解析。 */
export function parseTime(value: string): Date {
  return new Date(value.replace(' ', 'T'))
}

const pad = (value: number): string => String(value).padStart(2, '0')

function dayAndTime(date: Date): string {
  return (
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  )
}

/** 卡片上的时间：越近越粗。 */
export function relativeTime(value: string, now = Date.now()): string {
  const date = parseTime(value)
  if (Number.isNaN(date.getTime())) return value
  const diff = (now - date.getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前'
  if (diff < 7200) return '1 小时前'
  if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前'
  if (diff < 172800) return '昨天 ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
  if (date.getFullYear() === new Date(now).getFullYear()) return dayAndTime(date)
  return pad(date.getFullYear()) + '-' + dayAndTime(date)
}

/** 上次拉取时间：ISO 字符串 → 「YYYY-MM-DD HH:mm」。 */
export function fullTime(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  )
}

export function formatCount(value: number): string {
  return value.toLocaleString('zh-CN')
}

export function fileSize(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

export function fileExt(name: string): string {
  const ext = name.split('.').pop() ?? ''
  return ext === name ? '' : ext.toLowerCase()
}

/** 附件类型对应的短标记：图、PDF、DOC、XLS、PPT、ZIP；其余取扩展名前三个字母。 */
export function fileType(name: string): string {
  const ext = fileExt(name)
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return '图'
  if (['doc', 'docx'].includes(ext)) return 'DOC'
  if (['xls', 'xlsx'].includes(ext)) return 'XLS'
  if (['ppt', 'pptx'].includes(ext)) return 'PPT'
  return (ext || '文件').slice(0, 3).toUpperCase()
}
