<script setup lang="ts">
import { ref } from 'vue'
import type { PostMedia } from '@workbench/contracts/types'

defineProps<{ items: PostMedia[] }>()

const emit = defineEmits<{ preview: [url: string] }>()

const failed = ref(new Set<string>())

/** 图片被内容安全策略拦下或地址失效时给出提示，不留一个破图标。 */
function markFailed(url: string): void {
  failed.value = new Set([...failed.value, url])
}
</script>

<template>
  <div
    v-if="items.length"
    class="post-images"
    :data-count="items.length >= 3 ? 'many' : String(items.length)"
  >
    <button
      v-for="item in items.slice(0, 9)"
      :key="item.url"
      type="button"
      class="post-images__item"
      aria-label="查看大图"
      @click.stop="emit('preview', item.url)"
    >
      <img
        v-if="!failed.has(item.url)"
        :src="item.url"
        alt=""
        loading="lazy"
        @error="markFailed(item.url)"
      />
      <span v-else class="post-images__broken">图片无法显示</span>
    </button>
  </div>
</template>

<style>
.post-images {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--post-grid-gap);
  max-width: calc(var(--post-grid-thumb) * 3 + var(--post-grid-gap) * 2);
}

.post-images[data-count='1'],
.post-images[data-count='2'] {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-width: 100%;
}

.post-images[data-count='1'] {
  grid-template-columns: minmax(0, 1fr);
}

.post-images__item {
  padding: 0;
  border: 0;
  background: var(--color-bg-sunken);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: zoom-in;
  aspect-ratio: 1;
}

/* 一两张图保留原始比例，截图才看得清 */
.post-images[data-count='1'] .post-images__item,
.post-images[data-count='2'] .post-images__item {
  aspect-ratio: auto;
  max-height: var(--post-thumb-max);
  justify-self: start;
}

.post-images__item img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.post-images[data-count='1'] .post-images__item img,
.post-images[data-count='2'] .post-images__item img {
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: var(--post-thumb-max);
  object-fit: contain;
}

.post-images__broken {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.post-images[data-count='1'] .post-images__broken,
.post-images[data-count='2'] .post-images__broken {
  width: var(--post-grid-thumb);
  height: var(--post-grid-thumb);
}
</style>
