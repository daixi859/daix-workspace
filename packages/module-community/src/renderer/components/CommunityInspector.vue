<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UiSkeleton from '@workbench/shell/ui/UiSkeleton.vue'
import { postList } from '../state'
import { formatCount } from '../format'
import CommentItem from './CommentItem.vue'
import PostAvatar from './PostAvatar.vue'

const { detail, selectedId } = postList

const post = computed(() => detail.value?.post ?? null)
const comments = computed(() => detail.value?.comments ?? [])

/** 顶层评论带着各自的楼中楼回复；父评论不在归档里的回复按顶层显示。 */
const threads = computed(() => {
  const known = new Set(comments.value.map((comment) => comment.id))
  return comments.value
    .filter((comment) => comment.data.parentId === null || !known.has(comment.data.parentId))
    .map((root) => ({
      root,
      replies: comments.value.filter((comment) => comment.data.parentId === root.id),
    }))
})

/** 动态自己的评论数比归档多出来的部分；下次拉取会补全。 */
const missing = computed(() =>
  Math.max(0, (post.value?.data.commentCount ?? 0) - comments.value.length),
)

// 点赞名单默认只露前 30 个
const LIKE_PREVIEW = 30
const showAllLikes = ref(false)
watch(selectedId, () => {
  showAllLikes.value = false
})
const likeNames = computed(() => {
  const names = post.value?.data.likeNames ?? []
  return showAllLikes.value ? names : names.slice(0, LIKE_PREVIEW)
})
</script>

<template>
  <div class="community-detail">
    <!-- 选中了但详情还没回来：骨架贴着真实版式占位 -->
    <div v-if="!post" class="community-detail__skeleton" aria-busy="true">
      <div class="community-detail__sk-head">
        <UiSkeleton round width="var(--post-avatar-sm)" height="var(--post-avatar-sm)" />
        <div class="community-detail__sk-lines">
          <UiSkeleton width="96px" height="0.95em" />
          <UiSkeleton width="150px" height="0.8em" />
        </div>
      </div>
      <div class="community-detail__sk-body">
        <UiSkeleton height="0.9em" />
        <UiSkeleton width="86%" height="0.9em" />
        <UiSkeleton width="60%" height="0.9em" />
      </div>
      <div class="community-detail__sk-section">
        <UiSkeleton width="64px" height="0.85em" />
        <UiSkeleton width="78%" height="0.8em" />
        <UiSkeleton width="66%" height="0.8em" />
      </div>
    </div>
    <template v-else>
      <header class="community-detail__head">
        <div class="community-detail__author">
          <PostAvatar size="sm" :name="post.data.author.name" :avatar="post.data.author.avatar" />
          <b>{{ post.data.author.name }}</b>
        </div>
        <p class="community-detail__excerpt">{{ post.data.title || post.data.text }}</p>
        <p class="community-detail__meta">
          {{ post.createdAt.slice(0, 16) }} · 浏览 {{ formatCount(post.data.views) }} · 分享
          {{ formatCount(post.data.shares) }}
        </p>
      </header>

      <section class="community-detail__section">
        <h3 class="community-detail__heading">
          点赞 <span class="community-detail__count">{{ formatCount(post.data.likes) }}</span>
        </h3>
        <p v-if="likeNames.length" class="community-detail__names">
          {{ likeNames.join('、') }}
          <button
            v-if="!showAllLikes && post.data.likeNames.length > LIKE_PREVIEW"
            type="button"
            class="community-detail__more"
            @click="showAllLikes = true"
          >
            等 {{ formatCount(post.data.likeNames.length) }} 人，展开全部
          </button>
        </p>
        <p v-else class="community-detail__hint">还没有人点赞</p>
      </section>

      <section class="community-detail__section">
        <h3 class="community-detail__heading">
          评论
          <span class="community-detail__count">
            {{ formatCount(comments.length) }}
            <template v-if="missing"> / {{ formatCount(post.data.commentCount) }}</template>
          </span>
        </h3>
        <p v-if="missing" class="community-detail__hint">
          还有 {{ formatCount(missing) }} 条评论没取回，下次拉取时会补全。
        </p>
        <p v-else-if="!threads.length" class="community-detail__hint">还没有评论</p>
        <ul v-else class="community-detail__list">
          <li v-for="thread in threads" :key="thread.root.id">
            <CommentItem :comment="thread.root" />
            <ul v-if="thread.replies.length" class="community-detail__replies">
              <li v-for="reply in thread.replies" :key="reply.id">
                <CommentItem :comment="reply" />
              </li>
            </ul>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style>
.community-detail {
  padding: var(--panel-pad);
  font-size: var(--text-sm);
}

/* 详情骨架：头像行、正文三行、分区各一段，节奏对照真实内容 */
.community-detail__skeleton {
  display: flex;
  flex-direction: column;
}

.community-detail__sk-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-block-end: var(--space-4);
}

.community-detail__sk-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.community-detail__sk-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-block-end: var(--space-7);
}

.community-detail__sk-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.community-detail__head {
  padding-block-end: var(--space-6);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.community-detail__author {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.community-detail__excerpt {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  margin-block-start: var(--space-4);
  overflow: hidden;
  color: var(--color-text-secondary);
}

.community-detail__meta {
  margin-block-start: var(--space-2);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.community-detail__section {
  margin-block-start: var(--space-7);
}

.community-detail__heading {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-primary);
}

.community-detail__count {
  color: var(--color-text-tertiary);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
}

.community-detail__names {
  margin-block-start: var(--space-4);
  color: var(--color-text-secondary);
  line-height: var(--leading-relaxed);
  overflow-wrap: anywhere;
}

.community-detail__more {
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent-text);
  font: inherit;
  cursor: pointer;
}

.community-detail__hint {
  margin-block-start: var(--space-4);
  color: var(--color-text-tertiary);
}

.community-detail__list,
.community-detail__replies {
  margin: 0;
  padding: 0;
  list-style: none;
}

.community-detail__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-block-start: var(--space-6);
}

.community-detail__replies {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  margin-block-start: var(--space-4);
  margin-inline-start: var(--post-thread-indent);
  padding-inline-start: var(--space-5);
  border-inline-start: var(--hairline) solid var(--color-border-subtle);
}
</style>
