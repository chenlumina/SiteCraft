/**
 * 艺术版式清单的「单一来源」：类型、校验、服务层、编辑器与首页陈列共用。
 * 此前 7 套模板分散在 schema / service / 编辑器 / 试衣间四处硬编码，
 * 曾导致 contact / index / studio / scroll / poster 五套无法通过保存校验——
 * 新增或删除版式只改这里，其余位置自动同步。
 */
import { z } from 'zod'
import type { ArtistTemplateName } from '@/types/artist'

export interface ArtistTemplateMeta {
  name: ArtistTemplateName
  label: string
  note: string
}

export const ARTIST_TEMPLATES: ArtistTemplateMeta[] = [
  { name: 'gallery', label: '画廊', note: '竖排画册' },
  { name: 'exhibition', label: '展览', note: '横向动线' },
  { name: 'contact', label: '印样', note: '密排选片' },
  { name: 'index', label: '索引', note: '藏品目录' },
  { name: 'studio', label: '工作室', note: '墙卡 + 作品流' },
  { name: 'scroll', label: '长卷', note: '竖向叙事' },
  { name: 'poster', label: '海报墙', note: '块面强' },
  { name: 'album', label: '相册', note: '摊开的照片书' },
  { name: 'darkroom', label: '暗房', note: '红光与底片条' },
  { name: 'atelier', label: '蓝图', note: '制图桌图版' },
  { name: 'vitrine', label: '橱窗', note: '街角商店陈列' },
  { name: 'card', label: '名片', note: '一屏讲完' },
  { name: 'rubbing', label: '拓片', note: '碑帖黑底白字' },
]

export const ARTIST_TEMPLATE_NAMES = ARTIST_TEMPLATES.map((item) => item.name)

export const artistTemplateNameSchema = z.enum(
  ARTIST_TEMPLATE_NAMES as [ArtistTemplateName, ...ArtistTemplateName[]]
)

export function isArtistTemplateName(value: string): value is ArtistTemplateName {
  return ARTIST_TEMPLATE_NAMES.includes(value as ArtistTemplateName)
}

export function getArtistTemplateLabel(name: ArtistTemplateName): string {
  return ARTIST_TEMPLATES.find((item) => item.name === name)?.label ?? name
}
