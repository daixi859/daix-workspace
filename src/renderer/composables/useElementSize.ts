import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/** 观察元素尺寸，图表用它按真实像素宽度绘制，文字不会被拉伸。 */
export function useElementSize(target: Ref<HTMLElement | null>) {
  const size = ref({ width: 0, height: 0 })
  let observer: ResizeObserver | undefined

  onMounted(() => {
    const element = target.value
    if (!element) return
    size.value = { width: element.clientWidth, height: element.clientHeight }
    observer = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect
      if (box) size.value = { width: box.width, height: box.height }
    })
    observer.observe(element)
  })

  onBeforeUnmount(() => observer?.disconnect())

  return size
}
