/** 设备像素比：写在根元素上，--hairline 用它换算出 1 个设备像素。 */
export function trackDevicePixelRatio(): void {
  const apply = (): void => {
    document.documentElement.style.setProperty('--dpr', String(window.devicePixelRatio))
  }
  const watch = (): void => {
    window
      .matchMedia('(resolution: ' + window.devicePixelRatio + 'dppx)')
      .addEventListener('change', watch, { once: true })
    apply()
  }
  apply()
  watch()
}
