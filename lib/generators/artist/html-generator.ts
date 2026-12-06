/** 艺术版式 HTML 门面：艺术编辑器预览与导出共用，保证所见即所得（七套版式） */
import type { ArtistSiteData } from '@/types/artist'
import { esc } from '../escape'
import type { ArtistTemplateName } from '@/types/artist'
import { ARTIST_BASE_CSS } from './base'
import { themeFontVars } from '@/lib/design/fonts'
import { renderGalleryBody, renderGalleryCSS } from './gallery'
import { renderExhibitionBody, renderExhibitionCSS } from './exhibition'
import { CONTACT_CSS, renderContactBody } from './contact-sheet'
import { INDEX_CSS, renderIndexBody } from './index-sheet'
import { STUDIO_CSS, renderStudioBody } from './studio'
import { SCROLL_CSS, renderScrollBody } from './scroll'
import { POSTER_CSS, renderPosterBody } from './poster'
import { renderAlbumBody, renderAlbumCSS } from './album'
import { renderDarkroomBody, renderDarkroomCSS } from './darkroom'
import { renderAtelierBody, renderAtelierCSS } from './atelier'
import { renderVitrineBody, renderVitrineCSS } from './vitrine'
import { renderCardBody, renderCardCSS } from './card'
import { renderRubbingBody, renderRubbingCSS } from './rubbing'
import { ARTIST_TOKENS, artistDesignTokens, artistTokenBridge, withDesignTokens } from '../tokens'

/** 按模板取片段：十三套版式共用同一份数据契约与同一份无障碍底座 */
export function renderArtistFragment(
  data: ArtistSiteData,
  template: ArtistTemplateName = 'gallery'
): { css: string; body: string } {
  const fragment = renderTemplateFragment(data, template)
  // 标题字体覆盖放在片段内：预览与导出都要吃到，否则「所见即所得」不成立
  const fontVars = themeFontVars(data.theme)
  const fontRule = fontVars ? `\n.artist-${template}{${fontVars}}` : ''
  return { css: `${ARTIST_BASE_CSS}\n${fragment.css}${fontRule}`, body: fragment.body }
}

function renderTemplateFragment(
  data: ArtistSiteData,
  template: ArtistTemplateName
): { css: string; body: string } {
  switch (template) {
    case 'exhibition':
      return { css: renderExhibitionCSS(), body: renderExhibitionBody(data) }
    case 'contact':
      return { css: CONTACT_CSS, body: renderContactBody(data) }
    case 'index':
      return { css: INDEX_CSS, body: renderIndexBody(data) }
    case 'studio':
      return { css: STUDIO_CSS, body: renderStudioBody(data) }
    case 'scroll':
      return { css: SCROLL_CSS, body: renderScrollBody(data) }
    case 'poster':
      return { css: POSTER_CSS, body: renderPosterBody(data) }
    case 'album':
      return { css: renderAlbumCSS(), body: renderAlbumBody(data) }
    case 'darkroom':
      return { css: renderDarkroomCSS(), body: renderDarkroomBody(data) }
    case 'atelier':
      return { css: renderAtelierCSS(), body: renderAtelierBody(data) }
    case 'vitrine':
      return { css: renderVitrineCSS(data), body: renderVitrineBody(data) }
    case 'card':
      return { css: renderCardCSS(), body: renderCardBody(data) }
    case 'rubbing':
      return { css: renderRubbingCSS(), body: renderRubbingBody(data) }
    default:
      return { css: renderGalleryCSS(data), body: renderGalleryBody(data) }
  }
}

export function generateArtistSiteHTML(
  data: ArtistSiteData,
  template: ArtistTemplateName = 'gallery'
): string {
  const { css, body } = renderArtistFragment(data, template)
  // 强调色 = 该版式自己的观点（不随用户主题色漂移），与版式里的字面量保持一致
  const accent = ARTIST_TOKENS[template].accent
  // token 段在前、bridge 段在后：bridge 必须压过版式里的字面量声明
  const styled = withDesignTokens(
    css,
    artistDesignTokens(template, accent),
    artistTokenBridge(template)
  )
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(data.name)} · ${esc(data.title)}</title>
<meta name="description" content="${esc(data.bio.trim() || `${data.name} 的艺术作品集`)}">
<meta name="generator" content="SiteCraft 个人官网生成器">
<style>${styled}</style>
</head>
<body style="margin:0;background:${ARTIST_TOKENS[template].bg}">
${body}
</body>
</html>`
}
