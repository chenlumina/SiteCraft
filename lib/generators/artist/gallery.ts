/**
 * Gallery 真实渲染器：艺术作品数据 → 静态展览页。
 * 媒体只有图片一种；所有文本与 URL 继续走生成器安全边界。
 */
import type { ArtistSiteData, Artwork, MediaItem } from '@/types/artist'
import { esc, safeUrl } from '../escape'
import { isValidHexColor } from '@/lib/utils'
import { groupBySeries } from './series'

export const GALLERY_CSS = `
.artist-gallery{--ag-bg:#f3f3f0;--ag-fg:#171917;--ag-muted:#666862;--ag-line:rgba(23,25,23,.14);min-height:100%;background:var(--ag-bg);color:var(--ag-fg);font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size}
.artist-gallery *{box-sizing:border-box}
.artist-gallery a{color:inherit;text-decoration:none}
.artist-gallery a:focus-visible{outline:2px solid var(--ag-accent);outline-offset:5px}
.ag-header{max-width:1440px;margin:auto;min-height:72px;padding:0 32px;display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:1px solid var(--ag-line)}
.ag-brand{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:19px}
.ag-nav{display:flex;align-items:center;gap:24px;font-size:12px;color:var(--ag-muted)}
.ag-nav a{min-height:32px;display:inline-flex;align-items:center;transition:color .2s}
.ag-nav a:hover{color:var(--ag-fg)}
.ag-main{max-width:1440px;margin:auto;padding:52px 32px 72px}
.ag-kicker{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.25em;text-transform:uppercase;color:var(--ag-muted)}
.ag-hero-title{max-width:1000px;margin:16px 0 0;font-family:var(--font-display,Georgia,serif);font-size:clamp(42px,6.2cqw,82px);line-height:1.08;letter-spacing:-.035em;overflow-wrap:anywhere}
.ag-hero{margin:34px 0 0;display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:28px;align-items:end}
.ag-hero-media{margin:0;background:#e4e4df;overflow:hidden}
.ag-hero-media img{display:block;width:100%;height:min(64cqw,720px);object-fit:cover}
.ag-caption{padding:0 0 5px;border-top:1px solid var(--ag-line)}
.ag-caption h2{margin:16px 0 0;font-family:var(--font-display,Georgia,serif);font-size:26px;line-height:1.25;overflow-wrap:anywhere}
.ag-caption p{margin:12px 0 0;font-size:13px;line-height:1.8;color:var(--ag-muted)}
.ag-meta{font-family:ui-monospace,monospace;font-size:10px!important;letter-spacing:.12em;text-transform:uppercase}
.ag-works{margin-top:64px;padding-top:20px;border-top:1px solid var(--ag-line)}
/* 入场：只落在标题上，一次；reduced-motion 由下面的媒体查询关掉 */
@keyframes ag-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.ag-hero-title{animation:ag-rise .7s cubic-bezier(.3,1.1,.64,1) both}
.ag-work-cover,.ag-hero-media img{transition:transform .5s cubic-bezier(.2,.7,.3,1),opacity .3s ease}
.ag-work:hover .ag-work-cover{transform:scale(1.015)}
.ag-nav a,.ag-brand{display:inline-flex;min-height:24px;align-items:center;transition:opacity .2s ease,color .2s ease}
.ag-nav a:hover{opacity:.62}
@media (prefers-reduced-motion:reduce){.ag-hero-title{animation:none}.ag-work-cover,.ag-hero-media img,.ag-nav a,.ag-brand{transition:none}.ag-work:hover .ag-work-cover{transform:none}}
.ag-series-list{display:grid;gap:40px}
.ag-series-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin:0 0 16px;padding-bottom:8px;border-bottom:1px solid rgba(0,0,0,.12)}
.ag-series-head h3{margin:0;font-family:var(--font-display,Georgia,serif);font-size:20px;font-weight:400;letter-spacing:.01em}
.ag-commissions{padding:56px 0 8px}
.ag-commissions-state{display:flex;align-items:center;gap:8px;margin:0 0 16px;font-size:13.5px;color:rgba(0,0,0,.62)}
.ag-dot{width:7px;height:7px;border-radius:50%;background:#2f9e63}
.ag-commission-list{margin:0;display:grid;gap:10px}
.ag-commission-list > div{display:grid;grid-template-columns:64px 1fr;gap:14px;align-items:baseline;padding-bottom:10px;border-bottom:1px solid rgba(0,0,0,.09)}
.ag-commission-list dt{font-size:11px;letter-spacing:.1em;color:rgba(0,0,0,.5);text-transform:uppercase}
.ag-commission-list dd{margin:0;font-size:14px;line-height:1.75}
.ag-commission-cta{margin:18px 0 0;font-size:15px}
.ag-commission-cta a{display:inline-flex;align-items:center;min-height:24px;border-bottom:1px solid rgba(0,0,0,.35)}
.ag-exhibitions{padding:56px 0 8px}
.ag-ex-list{list-style:none;margin:0;padding:0;border-top:1px solid rgba(0,0,0,.14)}
.ag-ex-list li{display:grid;grid-template-columns:64px 52px 1fr;gap:14px;align-items:baseline;padding:11px 0;border-bottom:1px solid rgba(0,0,0,.09)}
.ag-ex-year{font-variant-numeric:tabular-nums;color:rgba(0,0,0,.55);font-size:13px}
.ag-ex-role{font-size:11px;letter-spacing:.08em;color:rgba(0,0,0,.45)}
.ag-ex-title{font-size:14.5px;line-height:1.6}
@container (max-width:560px){.ag-ex-list li{grid-template-columns:52px 1fr;gap:8px}.ag-ex-role{grid-column:2;font-size:10.5px}.ag-ex-title{grid-column:2}}
.ag-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:20px;margin-bottom:22px}
.ag-section-head h2{margin:0;font-family:var(--font-display,Georgia,serif);font-size:24px}
.ag-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:42px 24px}
.ag-work{margin:0;min-width:0}
.ag-work-cover{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center 20%;background:#e4e4df}
.ag-work h3{margin:14px 0 0;font-family:var(--font-display,Georgia,serif);font-size:22px;line-height:1.3;overflow-wrap:anywhere}
.ag-work p{margin:8px 0 0;font-size:12.5px;line-height:1.75;color:var(--ag-muted)}
.ag-media-list{display:grid;gap:12px;margin-top:14px}
.ag-media-list img,.ag-media-list video{display:block;width:100%;height:auto}
.ag-media-list audio{width:100%}
.ag-about{margin-top:72px;padding-top:24px;border-top:1px solid var(--ag-line);display:grid;grid-template-columns:1fr 1fr;gap:32px}
.ag-about h2{margin:0;font-family:var(--font-display,Georgia,serif);font-size:30px}
.ag-about p{margin:0;font-size:14px;line-height:1.9;color:var(--ag-muted)}
.ag-footer{max-width:1440px;margin:auto;padding:20px 32px;border-top:1px solid var(--ag-line);font-family:ui-monospace,monospace;font-size:10px;color:var(--ag-muted);display:flex;justify-content:space-between;gap:16px}
@container (max-width:700px){
.ag-header{padding:0 18px}.ag-main{padding:34px 18px 52px}.ag-nav{gap:14px}
.ag-hero{grid-template-columns:1fr}.ag-hero-media img{height:72cqw}
.ag-grid{grid-template-columns:1fr}.ag-about{grid-template-columns:1fr}.ag-footer{padding:18px;flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){.artist-gallery *{animation:none!important;transition:none!important}}
`

export function safeImageSource(value: string): string {
  const standard = safeUrl(value)
  if (standard) return standard
  // 仅导出流程生成的图片 data URI 放行；用户输入仍受 Zod 的 http(s)/站内路径限制
  return /^data:image\/(?:png|jpeg|gif|webp|svg\+xml);/i.test(value.trim()) ? esc(value.trim()) : ''
}

function artworkCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

/** 媒体只有图片一种：音视频已在产品层放弃，所以这里不再有分支 */
function renderMedia(item: MediaItem, artworkTitle: string): string {
  const url = safeImageSource(item.url)
  if (!url) return ''
  const title = esc(item.title?.trim() || artworkTitle)
  return `<img src="${url}" alt="${title}" loading="lazy">`
}

function renderWork(artwork: Artwork, featured = false): string {
  const cover = artworkCover(artwork)
  const description = artwork.description.trim()
  const extraMedia = artwork.media
    .filter((item) => {
      const source = safeImageSource(item.url)
      return source && source !== cover
    })
    .map((item) => renderMedia(item, artwork.title))
    .filter(Boolean)
    .join('')
  return `<figure class="${featured ? 'ag-hero-media' : 'ag-work'}">
    ${cover ? `<img class="${featured ? '' : 'ag-work-cover'}" src="${cover}" alt="${esc(artwork.title)}"${featured ? '' : ' loading="lazy"'}>` : ''}
    ${!featured ? `<figcaption><p class="ag-meta">${esc(artwork.series)}${artwork.year ? ` · ${esc(artwork.year)}` : ''}</p><h3>${esc(artwork.title)}</h3><p>${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</p>${description ? `<p>${esc(description)}</p>` : ''}</figcaption>${extraMedia ? `<div class="ag-media-list">${extraMedia}</div>` : ''}` : ''}
  </figure>`
}

export function renderGalleryBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const rest = featured ? ordered.slice(1) : []
  // 按系列分组：重点作品已作为首屏，不重复出现在分组里
  const groups = groupBySeries(rest)
  const mail = data.email.trim()
  const cm = data.commissions
  const commissionRows = cm
    ? [
        cm.scope.trim() ? ['范围', cm.scope.trim()] : null,
        cm.process.trim() ? ['流程', cm.process.trim()] : null,
        cm.leadTime.trim() ? ['档期', cm.leadTime.trim()] : null,
        cm.priceFrom.trim() ? ['起价', cm.priceFrom.trim()] : null,
      ].filter((row): row is string[] => row !== null)
    : []
  const commissionBlock =
    commissionRows.length > 0
      ? `<section id="commissions" class="ag-commissions"><div class="ag-section-head"><h2>合作</h2><span class="ag-kicker">${cm?.open ? 'Open for commissions' : 'Closed'}</span></div>
        <p class="ag-commissions-state">${cm?.open ? '<span class="ag-dot" aria-hidden="true"></span>目前接单中' : '暂不接单，仍欢迎来信交流'}</p>
        <dl class="ag-commission-list">${commissionRows.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${esc(val)}</dd></div>`).join('')}</dl>
        ${mail ? `<p class="ag-commission-cta"><a href="mailto:${esc(mail)}?subject=${encodeURIComponent('合作咨询')}">来信谈合作 →</a></p>` : ''}
      </section>`
      : ''
  const roleLabel: Record<string, string> = { solo: '个展', group: '群展', other: '其他' }
  const exhibitions = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<li><span class="ag-ex-year">${esc(item.year || '—')}</span><span class="ag-ex-role">${esc(roleLabel[item.role] ?? '')}</span><span class="ag-ex-title">${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</span></li>`
    )
    .join('')
  return `<div class="site-root artist-gallery site-gallery">
<header class="ag-header"><a class="ag-brand" href="#top">${esc(data.name)}</a><nav class="ag-nav" aria-label="作品导航">${featured ? '<a href="#works">作品</a>' : ''}${exhibitions ? '<a href="#exhibitions">展览</a>' : ''}${commissionBlock ? '<a href="#commissions">合作</a>' : ''}<a href="#about">关于</a>${mail ? `<a href="mailto:${esc(mail)}">联系</a>` : ''}</nav></header>
<main id="top" class="ag-main">
  <p class="ag-kicker">Selected works · ${esc(data.title)}</p>
  <h1 class="ag-hero-title">${esc(featured?.series || data.name)}</h1>
  ${featured ? `<div class="ag-hero">${renderWork(featured, true)}<div class="ag-caption"><p class="ag-meta">${esc(featured.series)}${featured.year ? ` · ${esc(featured.year)}` : ''}</p><h2>${esc(featured.title)}</h2><p>${esc(featured.medium)}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}</p>${featured.description ? `<p>${esc(featured.description)}</p>` : ''}</div></div>` : ''}
  ${rest.length ? `${rest.length ? `<section id="works" class="ag-works"><div class="ag-section-head"><h2>全部作品</h2><span class="ag-kicker">${rest.length} pieces · ${groups.length} 个系列</span></div><div class="ag-series-list">${groups.map((group: { series: string; works: Artwork[] }) => `<section class="ag-series" id="series-${encodeURIComponent(group.series)}"><div class="ag-series-head"><h3>${esc(group.series)}</h3><span class="ag-kicker">${group.works.length} 件</span></div><div class="ag-grid">${group.works.map((artwork) => renderWork(artwork)).join('')}</div></section>`).join('')}</div></section>` : ''}` : ''}
${exhibitions.length ? `<section id="exhibitions" class="ag-exhibitions"><div class="ag-section-head"><h2>展览</h2><span class="ag-kicker">Exhibitions</span></div><ul class="ag-ex-list">${exhibitions}</ul></section>` : ''}
  ${commissionBlock}
  <section id="about" class="ag-about"><div><p class="ag-kicker">About the artist</p><h2>${esc(data.name)}</h2></div><div><p>${esc(data.bio)}</p>${data.location ? `<p style="margin-top:14px">${esc(data.location)}</p>` : ''}${mail ? `<p style="margin-top:14px"><a href="mailto:${esc(mail)}">${esc(mail)}</a></p>` : ''}</div></section>
</main>
<footer class="ag-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Digital Gallery · SiteCraft</span></footer>
</div>`
}

export function renderGalleryCSS(data: ArtistSiteData): string {
  const accent = isValidHexColor(data.theme.primaryColor) ? data.theme.primaryColor : '#171917'
  return `${GALLERY_CSS}\n.artist-gallery{--ag-accent:${accent}}`
}
