/** 服务日志的 ANSI SGR 着色：把颜色与文本样式拆成段，交给 Vue 插值渲染（不走 v-html）。 */

export interface AnsiSegment {
  text: string
  /** 16 色与文本样式映射到的设计变量类名；空串表示继承外层。 */
  className: string
  /** 256 色与真彩色：终端输出者指定的原始颜色，不随主题改。 */
  style?: Record<string, string>
}

interface AnsiState {
  /** 0~15：走语义层按亮暗给出的 ANSI 调色板；null 表示默认前景。 */
  fg: number | null
  /** 256 色与真彩色：内联色值。 */
  fgColor: string | null
  bold: boolean
  dim: boolean
  underline: boolean
  inverse: boolean
}

function freshState(): AnsiState {
  return { fg: null, fgColor: null, bold: false, dim: false, underline: false, inverse: false }
}

function setForeground(state: AnsiState, fg: number | null, color: string | null): void {
  state.fg = fg
  state.fgColor = color
}

/** xterm 256 色：0~15 是标准色（这里不走内联，保持主题一致），16~231 是 6×6×6 色立方，其余灰阶。 */
function cubeColor(n: number): string {
  if (n >= 232) {
    const level = 8 + (n - 232) * 10
    return 'rgb(' + level + ' ' + level + ' ' + level + ')'
  }
  const index = n - 16
  const steps = [0, 95, 135, 175, 215, 255]
  const r = steps[Math.floor(index / 36)]
  const g = steps[Math.floor((index % 36) / 6)]
  const b = steps[index % 6]
  return 'rgb(' + r + ' ' + g + ' ' + b + ')'
}

function applySgr(state: AnsiState, raw: string): void {
  const params = raw === '' ? [0] : raw.split(';').map((part) => Number(part) || 0)
  for (let i = 0; i < params.length; i++) {
    const p = params[i]
    if (p === 0) Object.assign(state, freshState())
    else if (p === 1) state.bold = true
    else if (p === 2) state.dim = true
    else if (p === 4) state.underline = true
    else if (p === 7) state.inverse = true
    else if (p === 22) {
      state.bold = false
      state.dim = false
    } else if (p === 24) state.underline = false
    else if (p === 27) state.inverse = false
    else if (p >= 30 && p <= 37) setForeground(state, p - 30, null)
    else if (p === 39) setForeground(state, null, null)
    else if (p >= 90 && p <= 97) setForeground(state, p - 90 + 8, null)
    else if (p === 38) {
      const mode = params[i + 1]
      if (mode === 5 && params[i + 2] !== undefined) {
        const n = params[i + 2]
        if (n < 16) setForeground(state, n, null)
        else setForeground(state, null, cubeColor(n))
        i += 2
      } else if (mode === 2) {
        const r = params[i + 2] ?? 0
        const g = params[i + 3] ?? 0
        const b = params[i + 4] ?? 0
        setForeground(state, null, 'rgb(' + r + ' ' + g + ' ' + b + ')')
        i += 4
      } else i += 1
    }
    // 48：背景色扩展（日志里极少见，忽略但要把参数跳完，避免误读成前景色）
    else if (p === 48) {
      const mode = params[i + 1]
      i += mode === 5 ? 2 : mode === 2 ? 4 : 1
    }
  }
}

function classNameOf(state: AnsiState): string {
  const classes: string[] = []
  if (state.fg !== null) classes.push('ansi-fg-' + state.fg)
  if (state.bold) classes.push('ansi-bold')
  if (state.dim) classes.push('ansi-dim')
  if (state.underline) classes.push('ansi-underline')
  if (state.inverse) classes.push('ansi-inverse')
  return classes.join(' ')
}

function styleOf(state: AnsiState): Record<string, string> | undefined {
  if (state.fgColor === null) return undefined
  return { color: state.fgColor }
}

export function parseAnsi(input: string): AnsiSegment[] {
  const segments: AnsiSegment[] = []
  const state = freshState()
  let buffer = ''
  const flush = (): void => {
    if (!buffer) return
    segments.push({ text: buffer, className: classNameOf(state), style: styleOf(state) })
    buffer = ''
  }
  let i = 0
  while (i < input.length) {
    if (input[i] !== '\u001b') {
      buffer += input[i]
      i += 1
      continue
    }
    if (input[i + 1] === '[') {
      let end = i + 2
      while (end < input.length && !/[A-Za-z]/.test(input[end])) end += 1
      if (input[end] === 'm') {
        flush()
        applySgr(state, input.slice(i + 2, end))
      }
      i = end + 1
      continue
    }
    // 其他转义序列：主进程已经剥掉，这里兜底跳过
    i += 2
  }
  flush()
  return segments
}
