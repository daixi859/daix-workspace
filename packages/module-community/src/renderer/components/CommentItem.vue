<script setup lang="ts">
import { computed } from 'vue'
import type { Comment, PostMedia } from '@workbench/contracts/types'
import { formatCount, relativeTime } from '../format'
import { lightbox } from '../state'
import PostAvatar from './PostAvatar.vue'
import PostImages from './PostImages.vue'
import PostText from './PostText.vue'

const props = defineProps<{ comment: Comment }>()

const images = computed<PostMedia[]>(() =>
  props.comment.data.images.map((url) => ({ url, cover: '' })),
)
</script>

<template>
  <div class="comment">
    <PostAvatar size="sm" :name="comment.data.author.name" :avatar="comment.data.author.avatar" />
    <div class="comment__main">
      <div class="comment__who">
        <b>{{ comment.data.author.name }}</b>
        <span v-if="comment.data.teacher" class="comment__badge">讲师</span>
        <template v-if="comment.data.replyTo">
          回复 <b>{{ comment.data.replyTo }}</b></template
        >
      </div>
      <PostText v-if="comment.data.text" class="comment__text" :text="comment.data.text" />
      <PostImages :items="images" @preview="lightbox = $event" />
      <div class="comment__meta">
        <time :datetime="comment.createdAt" :title="comment.createdAt.slice(0, 16)">
          {{ relativeTime(comment.createdAt) }}
        </time>
        <span v-if="comment.data.likes"> · 赞 {{ formatCount(comment.data.likes) }}</span>
      </div>
    </div>
  </div>
</template>

<style>
.comment {
  display: flex;
  gap: var(--space-4);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.comment__main {
  min-width: 0;
  flex: 1;
}

.comment__who {
  color: var(--color-text-secondary);
}

.comment__who b {
  color: var(--color-text-primary);
  font-weight: var(--weight-medium);
}

.comment__badge {
  margin-inline-start: var(--space-2);
  padding-inline: var(--space-2);
  border-radius: var(--tag-radius);
  background: var(--tag-teal-soft);
  color: var(--tag-teal-text);
  font-size: var(--tag-font);
}

.comment__text {
  color: var(--color-text-primary);
}

.comment .post-images {
  margin-block-start: var(--space-3);
}

.comment__meta {
  margin-block-start: var(--space-1);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
</style>
