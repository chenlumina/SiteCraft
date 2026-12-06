/**
 * Album 册页渲染器：整站是一本摊开的影集。
 * 与 Gallery 的杂志感、Contact 的密排感拉开距离：
 * 左右双页布局、白边相框贴纸、微微倾斜、胶带角、手写感注记。
 * 媒体只有图片；所有文本与 URL 继续走生成器安全边界。
 */
import type { ArtistSiteData, Artwork } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'
import { groupBySeries } from './series'

export const ALBUM_CSS = `
.artist-album{--al-bg:#f6f1e7;--al-fg:#2a2620;--al-muted:#6d675e;--al-line:rgba(42,38,32,.16);--al-tape:rgba(240,232,214,.78);min-height:100%;background:var(--al-bg);color:var(--al-fg);font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size}
.artist-album *{box-sizing:border-box}
.artist-album a{color:inherit;text-decoration:none}
.artist-album a:focus-visible{outline:2px solid var(--al-accent);outline-offset:5px}
/* 纸面细颗粒：比 Gallery 的底更暖，像相册内衬纸 */
.artist-album{background-image:radial-gradient(rgba(42,38,32,.05) 1px,transparent 1.4px);background-size:22px 22px}
.al-head{max-width:1180px;margin:auto;min-height:68px;padding:0 26px;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid var(--al-line)}
.al-brand{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:18px}
.al-nav{display:flex;align-items:center;gap:20px;font-size:12px;color:var(--al-muted)}
.al-nav a{min-height:32px;display:inline-flex;align-items:center;transition:color .2s}
.al-nav a:hover{color:var(--al-fg)}
.al-main{max-width:1180px;margin:auto;padding:44px 26px 64px}
.al-kicker{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:var(--al-muted)}
.al-title{max-width:860px;margin:14px 0 0;font-family:var(--font-display,Georgia,serif);font-size:clamp(36px,5.4cqw,68px);line-height:1.1;letter-spacing:-.02em;overflow-wrap:anywhere}
@keyframes al-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.al-title{animation:al-rise .7s cubic-bezier(.3,1.1,.64,1) both}
/* 摊开的书脊：页面中缝的压痕 */
.al-spread{position:relative;margin:38px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:0;background:#fffdf7;border:1px solid var(--al-line);box-shadow:0 18px 44px rgba(42,38,32,.13)}
.al-spread::before{content:"";position:absolute;top:0;bottom:0;left:50%;width:34px;transform:translateX(-50%);background:linear-gradient(90deg,rgba(42,38,32,.08),rgba(42,38,32,.015) 45%,rgba(42,38,32,.015) 55%,rgba(42,38,32,.08));pointer-events:none}
.al-page{padding:34px 30px;min-width:0}
/* 重点作品占左页：一张大照片带白边相框 */
.al-feature{background:#fff;border:1px solid rgba(42,38,32,.14);padding:14px 14px 12px;box-shadow:0 8px 22px rgba(42,38,32,.15);transform:rotate(-1.1deg)}
.al-feature img{display:block;width:100%;height:auto;object-fit:contain;object-position:center 20%;background:#e8e2d4}
.al-feature-cap{margin:12px 4px 2px;font-size:12px;line-height:1.75;color:var(--al-muted)}
.al-feature-cap b{display:block;font-family:var(--font-display,Georgia,serif);font-size:16px;font-weight:400;color:var(--al-fg);letter-spacing:.01em}
/* 右页：扉页说明 + 胶带贴的小照片索引 */
.al-flyleaf{padding-top:6px}
.al-flyleaf h2{margin:0;font-family:var(--font-display,Georgia,serif);font-size:24px;line-height:1.4;overflow-wrap:anywhere}
.al-flyleaf p{margin:14px 0 0;font-size:13px;line-height:2;color:var(--al-muted)}
.al-flyleaf-meta{margin:22px 0 0;padding-top:14px;border-top:1px solid var(--al-line);font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--al-muted);display:grid;gap:8px}
.al-stick-row{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:24px}
.al-stick{position:relative;background:#fff;border:1px solid rgba(42,38,32,.14);padding:6px 6px 4px;box-shadow:0 5px 14px rgba(42,38,32,.16);transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.al-stick:nth-child(odd){transform:rotate(1.4deg)}
.al-stick:nth-child(even){transform:rotate(-1.2deg)}
.al-stick:hover{transform:rotate(0deg) translateY(-3px)}
.al-stick::before{content:"";position:absolute;top:-7px;left:50%;transform:translateX(-50%) rotate(-2deg);width:44px;height:15px;background:var(--al-tape);border-left:1px dashed rgba(42,38,32,.18);border-right:1px dashed rgba(42,38,32,.18)}
.al-stick img{display:block;width:100%;aspect-ratio:1;object-fit:cover;object-position:center 20%;background:#e8e2d4}
/* 系列章节：每个系列一页"册页对" */
.al-chapters{margin-top:52px;display:grid;gap:56px}
.al-chapter-head{display:flex;align-items:baseline;justify-content:space-between;gap:14px;border-bottom:1px solid var(--al-line);padding-bottom:10px;margin-bottom:20px}
.al-chapter-head h3{margin:0;font-family:var(--font-display,Georgia,serif);font-size:21px;font-weight:400;letter-spacing:.02em}
.al-chapter-head span{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--al-muted)}
.al-chapter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 26px}
.al-photo{margin:0;min-width:0}
.al-photo-frame{background:#fff;border:1px solid rgba(42,38,32,.14);padding:10px 10px 8px;box-shadow:0 7px 18px rgba(42,38,32,.14);transform:rotate(-.5deg);transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.al-photo:nth-child(even) .al-photo-frame{transform:rotate(.6deg)}
.al-photo:hover .al-photo-frame{transform:rotate(0deg) translateY(-2px)}
.al-photo-frame img{display:block;width:100%;height:auto;object-fit:contain;object-position:center 20%;background:#e8e2d4}
.al-photo-cap{margin:10px 2px 0}
.al-photo-cap b{display:block;font-family:var(--font-display,Georgia,serif);font-size:16.5px;font-weight:400;line-height:1.35;overflow-wrap:anywhere}
.al-photo-cap p{margin:6px 0 0;font-size:12px;line-height:1.8;color:var(--al-muted)}
.al-photo-cap .al-meta{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--al-muted)}
/* 展览与关于：手写注记区 */
.al-notes{margin-top:56px;border-top:1px solid var(--al-line);padding-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:34px}
.al-notes h2{margin:0 0 16px;font-family:var(--font-display,Georgia,serif);font-size:22px;font-weight:400}
.al-ex-list{list-style:none;margin:0;padding:0;display:grid;gap:0}
.al-ex-list li{display:grid;grid-template-columns:56px 44px 1fr;gap:10px;align-items:baseline;padding:10px 0;border-bottom:1px dashed rgba(42,38,32,.22)}
.al-ex-year{font-variant-numeric:tabular-nums;color:var(--al-muted);font-size:12.5px}
.al-ex-role{font-size:10.5px;letter-spacing:.08em;color:var(--al-muted)}
.al-ex-title{font-size:14px;line-height:1.7}
.al-about p{margin:0;font-size:13.5px;line-height:2;color:var(--al-muted)}
.al-about p + p{margin-top:14px}
.al-footer{max-width:1180px;margin:auto;padding:18px 26px;border-top:1px solid var(--al-line);font-family:ui-monospace,monospace;font-size:10px;color:var(--al-muted);display:flex;justify-content:space-between;gap:14px}
.al-commission-note{margin-top:20px;padding:14px 16px;border:1px dashed rgba(42,38,32,.3);background:rgba(255,253,247,.6);font-size:12.5px;line-height:1.9;color:var(--al-muted)}
.al-commission-note b{color:var(--al-fg)}
@media (prefers-reduced-motion:reduce){.artist-album *{animation:none!important;transition:none!important}}
@container (max-width:720px){
.al-head{padding:0 16px}.al-main{padding:30px 16px 48px}.al-nav{gap:12px}
.al-spread{grid-template-columns:1fr}.al-spread::before{content:none}
.al-page{padding:22px 18px}.al-stick-row{grid-template-columns:repeat(3,1fr);gap:8px}
.al-chapter-grid{grid-template-columns:1fr}.al-notes{grid-template-columns:1fr}.al-footer{padding:16px;flex-wrap:wrap}
}
`

function albumCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

function renderPhoto(artwork: Artwork): string {
  const cover = albumCover(artwork)
  const meta = [artwork.series, artwork.year]
    .filter((v) => v.trim())
    .map(esc)
    .join(' · ')
  return `<figure class="al-photo">
    ${cover ? `<div class="al-photo-frame"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy"></div>` : ''}
    <figcaption class="al-photo-cap">${meta ? `<p class="al-meta">${meta}</p>` : ''}<b>${esc(artwork.title)}</b>${artwork.medium ? `<p>${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</p>` : ''}${artwork.description ? `<p>${esc(artwork.description)}</p>` : ''}</figcaption>
  </figure>`
}

export function renderAlbumBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const rest = featured ? ordered.slice(1) : []
  const groups = groupBySeries(rest)
  const mail = data.email.trim()
  const roleLabel: Record<string, string> = { solo: '个展', group: '群展', other: '其他' }
  const exhibitions = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<li><span class="al-ex-year">${esc(item.year || '—')}</span><span class="al-ex-role">${esc(roleLabel[item.role] ?? '')}</span><span class="al-ex-title">${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</span></li>`
    )
    .join('')
  const featuredCover = featured ? albumCover(featured) : ''
  const cm = data.commissions
  const commissionNote =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? `<div class="al-commission-note"><b>${cm.open ? '接单中' : '暂不接单'}</b>${cm.scope.trim() ? ` · ${esc(cm.scope)}` : ''}${cm.leadTime.trim() ? ` · 档期 ${esc(cm.leadTime)}` : ''}${cm.priceFrom.trim() ? ` · ${esc(cm.priceFrom)} 起` : ''}${mail ? ` · <a href="mailto:${esc(mail)}">来信</a>` : ''}</div>`
      : ''
  const sticks = rest
    .slice(0, 3)
    .map((artwork) => {
      const cover = albumCover(artwork)
      return cover
        ? `<div class="al-stick"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy"></div>`
        : ''
    })
    .filter(Boolean)
    .join('')

  return `<div class="site-root artist-album site-album">
<header class="al-head"><a class="al-brand" href="#top">${esc(data.name)}</a><nav class="al-nav" aria-label="作品导航">${featured ? '<a href="#works">册页</a>' : ''}${exhibitions ? '<a href="#exhibitions">展览</a>' : ''}<a href="#about">关于</a>${mail ? `<a href="mailto:${esc(mail)}">联系</a>` : ''}</nav></header>
<main id="top" class="al-main">
  <p class="al-kicker">Photo album · ${esc(data.title)}</p>
  <h1 class="al-title">${esc(featured?.series || data.name)}</h1>
  ${
    featured
      ? `<div class="al-spread">
    <div class="al-page">
      <figure class="al-feature">
        ${featuredCover ? `<img src="${featuredCover}" alt="${esc(featured.title)}">` : ''}
        <figcaption class="al-feature-cap"><b>${esc(featured.title)}</b>${featured.medium || featured.dimensions ? `${esc(featured.medium)}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}` : ''}${featured.description ? `<span style="margin-top:8px;display:block">${esc(featured.description)}</span>` : ''}</figcaption>
      </figure>
    </div>
    <div class="al-page al-flyleaf">
      <h2>${esc(featured.series || data.title)}</h2>
      <p>${esc(data.bio || '翻开这本影集，看看这段时间收集的光。')}</p>
      <div class="al-flyleaf-meta"><span>${esc(data.name)}</span>${data.location ? `<span>${esc(data.location)}</span>` : ''}${mail ? `<span>${esc(mail)}</span>` : ''}</div>
      ${sticks ? `<div class="al-stick-row">${sticks}</div>` : ''}
    </div>
  </div>`
      : ''
  }
  ${groups.length ? `<section id="works" class="al-chapters">${groups.map((group: { series: string; works: Artwork[] }) => `<section class="al-chapter"><div class="al-chapter-head"><h3>${esc(group.series)}</h3><span>${group.works.length} photos</span></div><div class="al-chapter-grid">${group.works.map((artwork) => renderPhoto(artwork)).join('')}</div></section>`).join('')}</section>` : ''}
  <section id="exhibitions" class="al-notes">
    <div class="al-ex">
      <p class="al-kicker">Recorded shows</p>
      <h2>看过的展</h2>
      ${exhibitions ? `<ul class="al-ex-list">${exhibitions}</ul>` : `<p style="font-size:13px;color:var(--al-muted)">展历待补。</p>`}
    </div>
    <div class="al-about" id="about">
      <p class="al-kicker">About</p>
      <h2>${esc(data.name)}</h2>
      <p>${esc(data.bio)}</p>
      ${data.location ? `<p>${esc(data.location)}</p>` : ''}
      ${mail ? `<p><a href="mailto:${esc(mail)}">${esc(mail)}</a></p>` : ''}
      ${commissionNote}
    </div>
  </section>
</main>
<footer class="al-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Photo Album · SiteCraft</span></footer>
</div>`
}

export function renderAlbumCSS(): string {
  return ALBUM_CSS
}
