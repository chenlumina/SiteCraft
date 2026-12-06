/**
 * Card 名片渲染器：整站是一张放在桌面上的名片，一屏讲完。
 * 姓名大字、头衔一行、重点作品一张、联系方式竖排——
 * 极简单屏气质，与其余多区块版式形成"少即是多"的对照。
 */
import type { ArtistSiteData } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'

export const CARD_CSS = `
.artist-card{--cd-bg:#f4f2ec;--cd-fg:#1c1e22;--cd-muted:#5f6368;--cd-line:rgba(28,30,34,.16);--cd-accent:#1c1e22;min-height:100%;background:var(--cd-bg);color:var(--cd-fg);font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size;display:flex;flex-direction:column}
.artist-card *{box-sizing:border-box}
.artist-card a{color:inherit;text-decoration:none}
.artist-card a:focus-visible{outline:2px solid var(--cd-accent);outline-offset:5px}
.cd-head{max-width:980px;width:100%;margin:auto;min-height:64px;padding:0 24px;display:flex;align-items:center;justify-content:space-between;gap:14px}
.cd-brand{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:17px}
.cd-nav{display:flex;gap:18px;font-size:11.5px;color:var(--cd-muted)}
.cd-nav a{min-height:32px;display:inline-flex;align-items:center;transition:color .2s}
.cd-nav a:hover{color:var(--cd-fg)}
.cd-stage{flex:1;display:grid;place-items:center;padding:36px 20px}
/* 名片本体：一张横版名片 */
.cd-card{width:min(880px,100%);background:#fffdf8;border:1px solid var(--cd-line);box-shadow:0 24px 60px rgba(28,30,34,.14);display:grid;grid-template-columns:minmax(0,1fr) 300px;min-height:430px}
.cd-side{padding:44px 42px;display:flex;flex-direction:column;min-width:0}
.cd-kicker{font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.3em;text-transform:uppercase;color:var(--cd-muted)}
@keyframes cd-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.cd-name{margin:18px 0 0;font-family:var(--font-display,Georgia,serif);font-size:clamp(44px,7cqw,84px);line-height:1.04;letter-spacing:-.02em;overflow-wrap:anywhere;animation:cd-rise .7s cubic-bezier(.3,1.1,.64,1) both}
.cd-title{margin:14px 0 0;font-size:15px;letter-spacing:.06em;color:var(--cd-muted)}
.cd-rule{margin:26px 0 0;height:1px;background:var(--cd-line)}
.cd-bio{margin:22px 0 0;font-size:13px;line-height:2;color:var(--cd-muted);max-width:52ch}
/* 名片右栏：重点作品 + 联系竖栏 */
.cd-visual{border-left:1px solid var(--cd-line);display:flex;flex-direction:column;min-width:0}
.cd-visual img{display:block;width:100%;flex:1;min-height:0;object-fit:contain;object-position:center 20%;background:#eae6db}
.cd-visual-cap{padding:16px 20px;border-top:1px solid var(--cd-line)}
.cd-visual-cap b{display:block;font-family:var(--font-display,Georgia,serif);font-size:16px;font-weight:400}
.cd-visual-cap p{margin:5px 0 0;font-size:11px;color:var(--cd-muted);letter-spacing:.04em}
.cd-contact{margin-top:auto;padding-top:26px;display:grid;gap:8px;font-family:ui-monospace,monospace;font-size:11.5px;color:var(--cd-muted)}
.cd-contact b{color:var(--cd-fg);font-weight:600}
.cd-contact a{border-bottom:1px solid var(--cd-line)}
/* 名片背面：作品与展历的折叠页（details，零脚本展开） */
.cd-back{width:min(880px,100%);margin:18px auto 0;background:#fffdf8;border:1px solid var(--cd-line);box-shadow:0 16px 40px rgba(28,30,34,.1)}
.cd-back details{border-bottom:1px solid var(--cd-line)}
.cd-back details:last-child{border-bottom:none}
.cd-back summary{list-style:none;cursor:pointer;padding:18px 42px;font-family:var(--font-display,Georgia,serif);font-size:16px;display:flex;justify-content:space-between;align-items:center;min-height:24px}
.cd-back summary::-webkit-details-marker{display:none}
.cd-back summary::after{content:"+";font-family:ui-monospace,monospace;color:var(--cd-muted);font-size:15px}
.cd-back details[open] summary::after{content:"–"}
.cd-back summary:hover{background:rgba(28,30,34,.03)}
.cd-fold{padding:6px 42px 26px}
.cd-works{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.cd-work{margin:0;min-width:0}
.cd-work img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center 20%;background:#eae6db}
.cd-work b{display:block;margin-top:8px;font-family:var(--font-display,Georgia,serif);font-size:13.5px;font-weight:400;overflow-wrap:anywhere}
.cd-work p{margin:4px 0 0;font-size:10.5px;line-height:1.7;color:var(--cd-muted)}
.cd-ex-list{list-style:none;margin:0;padding:0}
.cd-ex-list li{display:grid;grid-template-columns:54px 48px 1fr;gap:10px;align-items:baseline;padding:9px 0;border-bottom:1px dashed var(--cd-line)}
.cd-ex-year{font-variant-numeric:tabular-nums;color:var(--cd-muted);font-size:12px}
.cd-ex-role{font-size:10px;letter-spacing:.08em;color:var(--cd-muted)}
.cd-ex-title{font-size:13px;line-height:1.65}
.cd-footer{max-width:980px;width:100%;margin:auto;padding:22px 24px 26px;display:flex;justify-content:space-between;gap:12px;font-family:ui-monospace,monospace;font-size:10px;color:var(--cd-muted)}
@container (max-width:720px){
.cd-card{grid-template-columns:1fr;min-height:0}
.cd-side{padding:30px 24px}.cd-visual{border-left:none;border-top:1px solid var(--cd-line)}
.cd-visual img{max-height:230px}
.cd-back summary{padding:16px 24px}.cd-fold{padding:4px 24px 22px}
.cd-works{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (prefers-reduced-motion:reduce){.artist-card *{animation:none!important;transition:none!important}}
`

export function renderCardBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const rest = featured ? ordered.slice(1) : ordered
  const mail = data.email.trim()
  const cover = featured
    ? safeImageSource(featured.cover) || safeImageSource(featured.media[0]?.url ?? '')
    : ''
  const works = rest
    .map((artwork) => {
      const img = safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
      return `<figure class="cd-work">${img ? `<img src="${img}" alt="${esc(artwork.title)}" loading="lazy">` : ''}<b>${esc(artwork.title)}</b>${artwork.medium ? `<p>${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</p>` : ''}</figure>`
    })
    .join('')
  const roleLabel: Record<string, string> = { solo: 'SOLO', group: 'GROUP', other: 'MISC' }
  const exhibitions = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<li><span class="cd-ex-year">${esc(item.year || '—')}</span><span class="cd-ex-role">${esc(roleLabel[item.role] ?? '')}</span><span class="cd-ex-title">${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</span></li>`
    )
    .join('')
  const cm = data.commissions
  const commissionLine =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? `<span><b>${cm.open ? 'OPEN' : 'CLOSED'}</b> ${esc(cm.scope || '合作')} ${cm.priceFrom.trim() ? `· ${esc(cm.priceFrom)} 起` : ''}</span>`
      : ''

  return `<div class="site-root artist-card site-card">
<header class="cd-head"><a class="cd-brand" href="#top">${esc(data.name)}</a><nav class="cd-nav" aria-label="作品导航">${works ? '<a href="#back">更多</a>' : ''}${mail ? `<a href="mailto:${esc(mail)}">联系</a>` : ''}</nav></header>
<main id="top" class="cd-stage">
  <div class="cd-card">
    <div class="cd-side">
      <p class="cd-kicker">Card · ${esc(data.title)}</p>
      <h1 class="cd-name">${esc(data.name)}</h1>
      <p class="cd-title">${esc(data.title)}</p>
      <div class="cd-rule" aria-hidden="true"></div>
      ${data.bio ? `<p class="cd-bio">${esc(data.bio)}</p>` : ''}
      <div class="cd-contact">
        ${data.location ? `<span><b>BASE</b> · ${esc(data.location)}</span>` : ''}
        ${mail ? `<span><b>MAIL</b> · <a href="mailto:${esc(mail)}">${esc(mail)}</a></span>` : ''}
        ${commissionLine}
      </div>
    </div>
    <div class="cd-visual">
      ${cover ? `<img src="${cover}" alt="${esc(featured?.title ?? '')}">` : ''}
      ${featured ? `<div class="cd-visual-cap"><b>${esc(featured.title)}</b><p>${esc(featured.medium)}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}</p></div>` : ''}
    </div>
  </div>
  ${
    works || exhibitions
      ? `<section id="back" class="cd-back">
    ${works ? `<details open><summary>作品 ${rest.length}</summary><div class="cd-fold"><div class="cd-works">${works}</div></div></details>` : ''}
    ${exhibitions ? `<details><summary>展历</summary><div class="cd-fold"><ul class="cd-ex-list">${exhibitions}</ul></div></details>` : ''}
  </section>`
      : ''
  }
</main>
<footer class="cd-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Card · SiteCraft</span></footer>
</div>`
}

export function renderCardCSS(): string {
  return CARD_CSS
}
