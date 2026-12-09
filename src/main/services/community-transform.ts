/**
 * 接口对象 → 归档结构。只整理字段，不碰存储与网络；
 * 一次性迁入脚本也用它，保证迁入与拉取写出的行是同一个形状。
 */
import type { CommentData, PostAuthor, PostData, PostKind } from '../../shared/types'
import { bag, count, list, text } from './community-json'
import type { Raw } from './community-json'

const countOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null
const flag = (value: unknown): boolean => value === 1 || value === true

/** 归档里的媒体地址一律 https：接口有四分之一给的是 http，而这些 CDN 都支持 https。 */
const secure = (value: unknown): string => text(value).replace(/^http:\/\//i, 'https://')

/** tags_content 是 JSON 字符串（{ text, mix_records, audio_records }），正文偶尔只存在这里。 */
function tagsText(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  try {
    return text(bag(JSON.parse(value)).text)
  } catch {
    return ''
  }
}

function authorOf(item: Raw): PostAuthor {
  return {
    id: text(item.user_id),
    name: text(item.nick_name),
    avatar: secure(item.wx_avatar),
    role: text(item.role_name),
  }
}

function mediaOf(item: Raw): PostData['images'][number] {
  return { url: secure(item.url), cover: secure(item.cover) }
}

export function toPostData(post: Raw): PostData {
  const content = bag(post.content)
  // feeds_type：0 是纯文本动态，10 是问答；1（带标题的图文）与 20（文章）都归文章
  const kind: PostKind =
    post.feeds_type === 10 ? 'question' : post.feeds_type === 0 ? 'text' : 'article'
  const mix = list(content.mix_records).filter((item) => text(item.url))
  const files: PostData['files'] = list(post.file_json)
    .filter((item) => text(item.url))
    .map((item) => ({
      url: secure(item.url),
      name: text(item.name),
      size: countOrNull(item.size),
      downloads: countOrNull(item.down_num),
    }))
  // 极少数动态只有顶层的 file_url，没有 file_json
  if (!files.length && text(post.file_url))
    files.push({
      url: secure(post.file_url),
      name: text(post.file_name),
      size: countOrNull(post.file_size),
      downloads: null,
    })
  const question: PostData['question'] =
    kind === 'question' && (text(content.question_title) || text(content.question_text))
      ? {
          asker: text(bag(content.questioner_info).nick_name),
          askerAvatar: secure(bag(content.questioner_info).wx_avatar),
          title: text(content.question_title),
          text: text(content.question_text),
          images: list(content.question_mix_records)
            .map((item) => secure(item.url))
            .filter(Boolean),
        }
      : null
  // 点赞名单按用户去重：同一用户重复出现时只留一次
  const likeNames: string[] = []
  const seenLikes = new Set<string>()
  for (const item of list(post.praise_list)) {
    const name = text(item.nick_name)
    const id = text(item.user_id) || name
    if (!name || seenLikes.has(id)) continue
    seenLikes.add(id)
    likeNames.push(name)
  }
  return {
    kind,
    title: text(post.title),
    text: text(content.text) || tagsText(post.tags_content),
    rich: text(post.org_content),
    author: authorOf(post),
    ipPlace: text(post.ip_place),
    question,
    images: mix.filter((item) => item.type !== 'VIDEO').map(mediaOf),
    videos: mix.filter((item) => item.type === 'VIDEO').map(mediaOf),
    audios: list(content.audio_records)
      .filter((item) => text(item.url))
      .map((item) => ({
        url: secure(item.url),
        name: text(item.name),
        duration: countOrNull(item.duration),
      })),
    files,
    likes: count(post.zan_num),
    likeNames,
    commentCount: count(post.comment_count),
    shares: count(post.share_num),
    views: count(post.record_num),
    chosen: flag(post.is_chosen),
    notice: flag(post.is_notice),
  }
}

/**
 * parent 是楼中楼回复所属的顶层评论；详情接口把回复嵌在顶层评论下面，由调用方给出。
 * 列表接口把回复摊平，靠 type 与 main_comment_id 自己认。
 */
export function toCommentData(item: Raw, parent: number | null = null): CommentData {
  const own = countOrNull(item.id)
  const main = countOrNull(item.main_comment_id)
  const nested = item.type === 1 || (main !== null && main !== own)
  return {
    author: authorOf(item),
    text: text(item.comment),
    replyTo: text(item.reply_nick_name),
    parentId: parent ?? (nested ? main : null),
    likes: count(item.praise_cnt),
    teacher: flag(item.is_teacher_comment),
    images: list(bag(item.comment_resource).image)
      .map((image) => secure(bag(image).url))
      .filter(Boolean),
  }
}
