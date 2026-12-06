/**
 * Vitrine 橱窗渲染器：整站是街角商店的一扇橱窗。
 * 顶部招牌灯箱、分层搁板陈列作品、价签式注记、玻璃反光条。
 * 浅暖商业气质，与其余版式的"展览感"形成对照。
 */
import type { ArtistSiteData, Artwork } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'
import { groupBySeries } from './series'

export const VITRINE_CSS = `
.artist-vitrine{--vt-bg:#faf6ef;--vt-fg:#20242c;--vt-muted:#6b7078;--vt-line:rgba(32,36,44,.15);--vt-glass:rgba(255,255,255,.5);min-height:100%;background:var(--vt-bg);color:var(--vt-fg);font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size}
.artist-vitrine *{box-sizing:border-box}
.artist-vitrine a{color:inherit;text-decoration:none}
.artist-vitrine a:focus-visible{outline:2px solid var(--vt-accent);outline-offset:5px}
/* 招牌灯箱 */
.vt-signboard{background:var(--vt-accent);color:#fff;padding:26px 30px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
.vt-signboard .vt-name{font-family:var(--font-display,Georgia,serif);font-size:clamp(26px,3.4cqw,40px);font-weight:700;letter-spacing:.01em}
.vt-signboard .vt-title-tag{font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.24em;text-transform:uppercase;opacity:.85}
.vt-head{max-width:1200px;margin:auto;min-height:60px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;gap:16px}
.vt-nav{display:flex;align-items:center;gap:20px;font-size:12px;color:var(--vt-muted)}
.vt-nav a{min-height:32px;display:inline-flex;align-items:center;transition:color .2s}
.vt-nav a:hover{color:var(--vt-fg)}
.vt-hours{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--vt-muted)}
.vt-main{max-width:1200px;margin:auto;padding:44px 28px 72px}
.vt-kicker{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.26em;text-transform:uppercase;color:var(--vt-muted)}
.vt-intro{margin:36px 0 0;display:grid;grid-template-columns:1fr 300px;gap:30px;align-items:start}
.vt-intro h1{margin:12px 0 0;font-family:var(--font-display,Georgia,serif);font-size:clamp(34px,4.8cqw,58px);line-height:1.14;overflow-wrap:anywhere}
@keyframes vt-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.vt-intro h1{animation:vt-rise .7s cubic-bezier(.3,1.1,.64,1) both}
.vt-intro p{margin:16px 0 0;font-size:13.5px;line-height:1.95;color:var(--vt-muted);max-width:56ch}
/* 玻璃反光条：橱窗左侧的高光竖条 */
.vt-glass-col{position:relative;background:var(--vt-glass);border:1px solid var(--vt-line);padding:20px 18px}
.vt-glass-col::before{content:"";position:absolute;top:0;bottom:0;left:14px;width:22px;background:linear-gradient(180deg,rgba(255,255,255,.85),rgba(255,255,255,.06));transform:skewX(-8deg);pointer-events:none}
.vt-glass-col .vt-hours-grid{display:grid;gap:10px;font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.08em;color:var(--vt-muted)}
.vt-glass-col .vt-hours-grid b{color:var(--vt-fg);font-weight:600}
.vt-featured-tag{margin:0 0 14px;display:inline-block;background:var(--vt-accent);color:#fff;font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.22em;text-transform:uppercase;padding:4px 10px}
/* 搁板：每个系列一层货架 */
.vt-shelves{margin-top:52px;display:grid;gap:44px}
.vt-shelf-head{display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin-bottom:0}
.vt-shelf-head h3{margin:0;font-family:var(--font-display,Georgia,serif);font-size:20px;font-weight:400}
.vt-shelf-head span{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--vt-muted)}
.vt-shelf-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px 20px;padding:18px 0 0}
/* 搁板厚板：货架底部横板 */
.vt-shelf{padding-bottom:16px;border-bottom:10px solid rgba(32,36,44,.1);border-bottom-left-radius:2px;border-bottom-right-radius:2px;box-shadow:0 10px 0 -6px rgba(32,36,44,.05)}
.vt-item{margin:0;min-width:0;position:relative}
.vt-item img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center 20%;background:#eae4d8;box-shadow:0 6px 16px rgba(32,36,44,.16);transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.vt-item:hover img{transform:translateY(-4px)}
.vt-tag{position:absolute;top:10px;right:-6px;background:#fffdf6;border:1px solid var(--vt-line);padding:3px 9px;font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.1em;color:var(--vt-muted);transform:rotate(2deg);box-shadow:0 3px 8px rgba(32,36,44,.12)}
.vt-item b{display:block;margin-top:12px;font-family:var(--font-display,Georgia,serif);font-size:15.5px;font-weight:400;overflow-wrap:anywhere}
.vt-item p{margin:6px 0 0;font-size:11.5px;line-height:1.75;color:var(--vt-muted)}
/* 价签注记区 */
.vt-notes{margin-top:56px;display:grid;grid-template-columns:1fr 1fr;gap:34px;border-top:1px solid var(--vt-line);padding-top:34px}
.vt-notes h2{margin:0 0 16px;font-family:var(--font-display,Georgia,serif);font-size:21px;font-weight:400}
.vt-ex-list{list-style:none;margin:0;padding:0}
.vt-ex-list li{display:grid;grid-template-columns:52px 46px 1fr;gap:10px;align-items:baseline;padding:10px 0;border-bottom:1px dashed rgba(32,36,44,.22)}
.vt-ex-year{font-variant-numeric:tabular-nums;color:var(--vt-muted);font-size:12.5px}
.vt-ex-role{font-size:10.5px;letter-spacing:.08em;color:var(--vt-accent)}
.vt-ex-title{font-size:13.5px;line-height:1.7}
.vt-about p{margin:0;font-size:13px;line-height:2;color:var(--vt-muted)}
.vt-about p+p{margin-top:14px}
.vt-commission{margin-top:18px;padding:13px 15px;border:1px dashed rgba(32,36,44,.35);background:#fffdf6;font-size:12px;line-height:1.9;color:var(--vt-muted)}
.vt-commission b{color:var(--vt-fg)}
.vt-footer{max-width:1200px;margin:auto;padding:18px 28px;border-top:1px solid var(--vt-line);font-family:ui-monospace,monospace;font-size:10px;color:var(--vt-muted);display:flex;justify-content:space-between;gap:14px}
@container (max-width:760px){
.vt-head{padding:0 16px}.vt-main{padding:30px 16px 52px}.vt-nav{gap:12px}
.vt-intro{grid-template-columns:1fr}.vt-shelf-items{grid-template-columns:repeat(2,minmax(0,1fr))}
.vt-notes{grid-template-columns:1fr}.vt-footer{padding:16px;flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){.artist-vitrine *{animation:none!important;transition:none!important}}
`

function vtCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

export function renderVitrineBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const rest = featured ? ordered.slice(1) : ordered
  const groups = groupBySeries(rest)
  const mail = data.email.trim()
  const roleLabel: Record<string, string> = { solo: 'SOLO', group: 'GROUP', other: 'MISC' }
  const exhibitions = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<li><span class="vt-ex-year">${esc(item.year || '—')}</span><span class="vt-ex-role">${esc(roleLabel[item.role] ?? '')}</span><span class="vt-ex-title">${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</span></li>`
    )
    .join('')
  const shelves = groups
    .map((group: { series: string; works: Artwork[] }) => {
      const items = group.works
        .map((artwork) => {
          const cover = vtCover(artwork)
          return `<figure class="vt-item">${cover ? `<img src="${cover}" alt="${esc(artwork.title)}" loading="lazy">` : ''}<span class="vt-tag">${esc(artwork.year || '—')}</span><b>${esc(artwork.title)}</b>${artwork.medium ? `<p>${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</p>` : ''}${artwork.description ? `<p>${esc(artwork.description)}</p>` : ''}</figure>`
        })
        .join('')
      return `<section class="vt-shelf"><div class="vt-shelf-head"><h3>${esc(group.series)}</h3><span>${group.works.length} on display</span></div><div class="vt-shelf-items">${items}</div></section>`
    })
    .join('')
  const cm = data.commissions
  const commissionNote =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? `<div class="vt-commission"><b>${cm.open ? 'OPEN · 接单中' : 'CLOSED · 暂不接单'}</b>${cm.scope.trim() ? ` · ${esc(cm.scope)}` : ''}${cm.leadTime.trim() ? ` · 档期 ${esc(cm.leadTime)}` : ''}${cm.priceFrom.trim() ? ` · ${esc(cm.priceFrom)} 起` : ''}${mail ? ` · <a href="mailto:${esc(mail)}">来信</a>` : ''}</div>`
      : ''
  const hours = [
    ['位置', data.location],
    ['邮箱', mail],
    ['档期', cm?.leadTime ?? ''],
  ]
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `<span><b>${esc(String(k))}</b> · ${esc(String(v))}</span>`)
    .join('')

  return `<div class="site-root artist-vitrine site-vitrine">
<header class="vt-signboard"><span class="vt-name">${esc(data.name)}</span><span class="vt-title-tag">Vitrine · ${esc(data.title)}</span></header>
<div class="vt-head"><nav class="vt-nav" aria-label="作品导航">${featured ? '<a href="#shelves">陈列</a>' : ''}${exhibitions ? '<a href="#notes">注记</a>' : ''}<a href="#about">关于</a>${mail ? `<a href="mailto:${esc(mail)}">联系</a>` : ''}</nav><span class="vt-hours">Open by appointment</span></div>
<main id="top" class="vt-main">
  <div class="vt-intro">
    <div>
      <p class="vt-kicker">Shop window · ${esc(featured?.series || data.title)}</p>
      <h1>${esc(featured?.series || data.name)}</h1>
      <p>${esc(data.bio)}</p>
    </div>
    <aside class="vt-glass-col">
      <p class="vt-featured-tag">In the window</p>
      <div class="vt-hours-grid">${hours || `<span><b>${esc(data.name)}</b> · 陈列中</span>`}</div>
    </aside>
  </div>
  ${
    featured
      ? (() => {
          const cover = vtCover(featured)
          return cover
            ? `<div style="margin-top:36px"><img src="${cover}" alt="${esc(featured.title)}" style="display:block;width:100%;height:auto;object-fit:contain;box-shadow:0 14px 34px rgba(32,36,44,.2)"><p style="margin:14px 0 0;font-size:12.5px;color:var(--vt-muted)"><b style="font-family:var(--font-display,Georgia,serif);font-size:18px;color:var(--vt-fg)">${esc(featured.title)}</b> · ${esc(featured.medium)}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}</p></div>`
            : ''
        })()
      : ''
  }
  ${shelves ? `<section id="shelves" class="vt-shelves">${shelves}</section>` : ''}
  <section id="notes" class="vt-notes">
    <div class="vt-ex">
      <p class="vt-kicker">Shop records</p>
      <h2>店史注记</h2>
      ${exhibitions ? `<ul class="vt-ex-list">${exhibitions}</ul>` : `<p style="font-size:12.5px;color:var(--vt-muted)">注记待挂。</p>`}
    </div>
    <div class="vt-about" id="about">
      <p class="vt-kicker">Shopkeeper</p>
      <h2>${esc(data.name)}</h2>
      <p>${esc(data.bio)}</p>
      ${mail ? `<p><a href="mailto:${esc(mail)}">${esc(mail)}</a></p>` : ''}
      ${commissionNote}
    </div>
  </section>
</main>
<footer class="vt-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Vitrine · SiteCraft</span></footer>
</div>`
}

export function renderVitrineCSS(data: ArtistSiteData): string {
  const accent = /^#[0-9a-fA-F]{6}$/.test(data.theme.primaryColor)
    ? data.theme.primaryColor
    : '#b4552d'
  // 橱窗标签压在强调色底上，必须强制白字：强调色可能被用户主题色改成深色（如 #1f4e79），
  // 而 `.vt-main p{color:var(--vt-muted)}` 的特异性会盖掉标签自己的 color:#fff，实测对比度跌到 1.74
  return `${VITRINE_CSS}\n.artist-vitrine{--vt-accent:${accent}}\n.artist-vitrine .vt-featured-tag,.artist-vitrine .vt-featured-tag *{color:#fff}`
}
