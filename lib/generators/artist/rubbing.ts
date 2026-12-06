/**
 * Rubbing 拓片渲染器 v2 —— 一卷连续的碑拓手卷。
 * v1 的问题：仍有 hero、卡片化分区、rise 入场——都是"网页"的习惯，不是拓片。
 * v2 按手卷逻辑重写：
 *   - 去卡片化：整页是连续长卷，只有界格线，没有卡片边框
 *   - 重点作品 = 卷首第一段，不是 hero
 *   - 图版与竖排文字列交替出现，形成"文→图→文"的卷读节奏
 *   - 展历 = 卷尾竖排小字题跋，追加在卷末
 *   - 字体改宋体系；标题不用 rise 动画——拓印是"直接显形"的
 * 媒体只有图片；文本与 URL 继续走生成器安全边界。
 */
import type { ArtistSiteData, Artwork } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'

export const RUBBING_CSS = `
.artist-rubbing{--rb-bg:#161311;--rb-fg:#ece4d2;--rb-muted:#9c917c;--rb-line:rgba(236,228,210,.16);--rb-strong:rgba(236,228,210,.3);--rb-cinnabar:#b3402e;--rb-cinnabar-ink:#e2705a;min-height:100%;background:var(--rb-bg);color:var(--rb-fg);font-family:var(--font-body,"Songti SC","STSong","Source Han Serif SC","Noto Serif CJK SC","SimSun",Georgia,serif);container-type:inline-size}
.artist-rubbing *{box-sizing:border-box}
.artist-rubbing a{color:inherit;text-decoration:none}
/* 卷首标题入场：此前本版式没有任何关键帧，标题「有动画」这条一直是红的 */
@keyframes rb-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.artist-rubbing h1{animation:rb-in .85s cubic-bezier(.22,1,.36,1) both}
.artist-rubbing a:focus-visible{outline:2px solid var(--rb-cinnabar);outline-offset:5px}
/* 纸纹：细微竖向纤维 */
.artist-rubbing{background-image:repeating-linear-gradient(90deg,rgba(236,228,210,.025) 0 1px,transparent 1px 7px)}
/* —— 头：极简，一行 —— */
.rb-head{max-width:1080px;margin:auto;padding:24px 26px 0;display:flex;align-items:center;justify-content:space-between;gap:16px}
.rb-brand{font-weight:700;font-size:17px;letter-spacing:.14em}
.rb-nav{display:flex;gap:20px;font-size:12px;letter-spacing:.1em;color:var(--rb-muted)}
.rb-nav a{min-height:32px;display:inline-flex;align-items:center}
.rb-nav a:hover{color:var(--rb-fg)}
.rb-seal{width:34px;height:34px;border:1.5px solid var(--rb-cinnabar);color:var(--rb-cinnabar);display:grid;place-items:center;font-size:13px;font-weight:700;line-height:1;transform:rotate(-3deg);flex:none}
/* —— 卷：连续长卷，界格贯穿，无卡片 —— */
.rb-scroll{max-width:1080px;margin:36px auto 0;padding:0 26px}
.rb-ruler{height:2px;background:var(--rb-strong);margin-bottom:0}
/* 卷首题名：直接显形，无动画 */
.rb-opening{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:40px;align-items:start;padding:44px 0 52px;border-bottom:1px solid var(--rb-line)}
.rb-opening h1{margin:0;font-size:clamp(40px,6.4cqw,76px);letter-spacing:.24em;line-height:1.16;overflow-wrap:anywhere;color:#f4ecd8}
.rb-opening .rb-kicker{margin:0 0 18px;font-size:12px;letter-spacing:.5em;color:var(--rb-muted)}
.rb-opening .rb-bio{margin:28px 0 0;font-size:14px;line-height:2.2;color:var(--rb-muted);max-width:56ch;letter-spacing:.05em}
.rb-side-seal{writing-mode:vertical-rl;font-size:13px;line-height:2;letter-spacing:.4em;color:var(--rb-muted);border-right:1px solid var(--rb-line);padding-right:22px;display:flex;flex-direction:column;gap:12px;align-items:flex-start}
.rb-side-seal b{color:var(--rb-fg);letter-spacing:.3em}
.rb-side-seal .rb-mini-seal{width:26px;height:26px;border:1.5px solid var(--rb-cinnabar);color:var(--rb-cinnabar);display:grid;place-items:center;font-size:11px;font-weight:700;transform:rotate(2deg);letter-spacing:0}
/* —— 段：文图交替的卷读单元（去卡片，只有界格）—— */
.rb-section{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);gap:0;border-bottom:1px solid var(--rb-line)}
.rb-section:nth-child(even){grid-template-columns:minmax(0,2.2fr) minmax(0,1fr)}
.rb-section:nth-child(even) .rb-fig{order:2}
.rb-section:nth-child(even) .rb-colophon-side{order:1}
.rb-section:last-child{border-bottom:none}
/* 竖排文字侧 */
.rb-colophon-side{writing-mode:vertical-rl;padding:30px 24px;border-left:1px solid var(--rb-line);display:flex;flex-direction:column;justify-content:space-between;gap:20px;min-height:100%}
.rb-section:nth-child(even) .rb-colophon-side{border-left:none;border-right:1px solid var(--rb-line)}
.rb-colophon-side .rb-vert{font-size:14px;line-height:2.4;letter-spacing:.32em;color:var(--rb-muted);overflow:hidden}
.rb-colophon-side .rb-vert b{color:var(--rb-fg);font-weight:600}
.rb-colophon-side .rb-no{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.3em;color:var(--rb-cinnabar-ink);writing-mode:horizontal-tb}
/* 图侧：满幅拓印图，墨影效果 */
.rb-fig{padding:30px 0 34px;min-width:0}
.rb-fig img{display:block;width:100%;height:auto;object-fit:cover;filter:grayscale(.35) contrast(1.18) sepia(.16) brightness(.92);transition:filter .4s ease}
.rb-fig:hover img{filter:grayscale(.1) contrast(1.08) sepia(.08) brightness(.98)}
.rb-fig figcaption{margin-top:14px;display:flex;justify-content:space-between;gap:16px;align-items:baseline;flex-wrap:wrap}
.rb-fig figcaption b{font-size:17px;letter-spacing:.12em;font-weight:400}
.rb-fig figcaption p{margin:0;font-size:12px;color:var(--rb-muted);letter-spacing:.06em}
/* —— 卷尾题跋：竖排小字追加在卷末 —— */
.rb-end-seal{max-width:1080px;margin:0 auto;padding:0 26px}
.rb-colophon{border-top:2px solid var(--rb-strong);padding:38px 0 46px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:40px}
.rb-colophon h2{margin:0 0 14px;font-size:13px;letter-spacing:.5em;color:var(--rb-muted);font-weight:400}
.rb-colophon .rb-end-note{font-size:13px;line-height:2.2;color:var(--rb-muted);letter-spacing:.05em;max-width:64ch}
.rb-colophon .rb-end-note p{margin:0}
.rb-colophon .rb-end-note p+p{margin-top:12px}
.rb-colophon .rb-end-vert{writing-mode:vertical-rl;font-size:12.5px;line-height:2.2;letter-spacing:.28em;color:var(--rb-muted);border-left:1px solid var(--rb-line);padding-left:22px;max-height:380px;overflow:hidden}
.rb-colophon .rb-end-vert b{color:var(--rb-fg)}
.rb-cinnabar-note{margin-top:18px;padding:14px 18px;border:1px dashed rgba(179,64,46,.65);font-size:12px;line-height:2;letter-spacing:.05em;color:var(--rb-muted);max-width:64ch}
.rb-cinnabar-note b{color:var(--rb-cinnabar-ink)}
.rb-cinnabar-note a{color:var(--rb-fg);text-decoration:underline}
.rb-footer{max-width:1080px;margin:auto;padding:20px 26px 30px;border-top:1px solid var(--rb-line);font-family:ui-monospace,monospace;font-size:10px;color:var(--rb-muted);display:flex;justify-content:space-between;gap:14px}
@container (max-width:720px){
.rb-head{padding:20px 16px 0}.rb-scroll{padding:0 16px}.rb-end-seal{padding:0 16px}
.rb-opening{grid-template-columns:1fr;gap:22px;padding:34px 0 40px}
.rb-side-seal{writing-mode:horizontal-tb;border-right:none;border-top:1px solid var(--rb-line);padding:14px 0 0;flex-direction:row;flex-wrap:wrap;gap:14px}
.rb-section,.rb-section:nth-child(even){grid-template-columns:1fr}
.rb-section .rb-fig,.rb-section:nth-child(even) .rb-fig{order:1;padding:22px 0 26px}
.rb-section .rb-colophon-side,.rb-section:nth-child(even) .rb-colophon-side{order:2;writing-mode:horizontal-tb;border-left:none;border-right:none;border-top:1px solid var(--rb-line);padding:14px 0 16px;min-height:0}
.rb-colophon{grid-template-columns:1fr;gap:24px;padding:30px 0 36px}
.rb-colophon .rb-end-vert{writing-mode:horizontal-tb;border-left:none;border-top:1px solid var(--rb-line);padding:14px 0 0;max-height:none}
.rb-footer{padding:16px;flex-wrap:wrap}
}
@media (prefers-reduced-motion:reduce){.artist-rubbing *{transition:none!important}}
`

function rbCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

export function renderRubbingBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const mail = data.email.trim()
  const roleLabel: Record<string, string> = { solo: '独拓', group: '合拓', other: '杂记' }

  // 卷首 = 重点作品（有图则占卷首图位；无图则纯文字卷首）
  const featured = ordered[0]
  const openingFig =
    featured && rbCover(featured)
      ? `<figure class="rb-fig"><img src="${rbCover(featured)}" alt="${esc(featured.title)}"><figcaption><b>${esc(featured.title)}</b><p>${esc(featured.medium)}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}</p></figcaption></figure>`
      : ''
  const sections = ordered
    .slice(featured ? 1 : 0)
    .map((artwork, index) => {
      const cover = rbCover(artwork)
      if (!cover) return ''
      return `<section class="rb-section">
  <aside class="rb-colophon-side" aria-label="题记"><span class="rb-no">拓 ${String(index + 1).padStart(2, '0')}</span><span class="rb-vert"><b>${esc(artwork.series || '未归系列')}</b> · ${esc(artwork.title)}${artwork.year ? ` · ${esc(artwork.year)}` : ''}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</span></aside>
  <figure class="rb-fig"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy"><figcaption><b>${esc(artwork.title)}</b><p>${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}</p></figcaption></figure>
</section>`
    })
    .filter(Boolean)
    .join('')

  const endVert = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map((item) => `${esc(item.year || '—')} ${esc(roleLabel[item.role] ?? '')} ${esc(item.title)}`)
    .join('・')
  const cm = data.commissions
  const cinnabarNote =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? `<div class="rb-cinnabar-note"><b>${cm.open ? '启 · 接单中' : '止 · 暂不接单'}</b>${cm.scope.trim() ? ` · ${esc(cm.scope)}` : ''}${cm.leadTime.trim() ? ` · 档期 ${esc(cm.leadTime)}` : ''}${cm.priceFrom.trim() ? ` · ${esc(cm.priceFrom)} 起` : ''}${mail ? ` · <a href="mailto:${esc(mail)}">致函</a>` : ''}</div>`
      : ''

  return `<div class="site-root artist-rubbing site-rubbing">
<header class="rb-head"><a class="rb-brand" href="#top">${esc(data.name)}</a><nav class="rb-nav" aria-label="卷内导航"><a href="#scroll">展卷</a><a href="#endseal">卷尾</a>${mail ? `<a href="mailto:${esc(mail)}">致函</a>` : ''}</nav><span class="rb-seal" aria-hidden="true">${esc([...data.name][0] ?? '拓')}</span></header>
<main id="top">
  <div class="rb-scroll" id="scroll">
    <div class="rb-ruler" aria-hidden="true"></div>
    <section class="rb-opening">
      <div>
        <p class="rb-kicker">STONE RUBBING · ${esc(data.title)}</p>
        <h1>${esc(featured?.series || data.name)}</h1>
        <p class="rb-bio">${esc(data.bio)}</p>
      </div>
      <aside class="rb-side-seal" aria-label="卷首题署"><b>${esc(data.name)}</b>${data.location ? `<span>${esc(data.location)}</span>` : ''}<span class="rb-mini-seal" aria-hidden="true">${esc([...data.name][0] ?? '拓')}</span></aside>
    </section>
    ${openingFig}
    ${sections}
  </div>
  <div class="rb-end-seal" id="endseal">
    <section class="rb-colophon">
      <div class="rb-end-note">
        <h2>卷尾题跋</h2>
        <p>${esc(data.bio)}</p>
        ${data.location ? `<p>${esc(data.location)}</p>` : ''}
        ${mail ? `<p><a href="mailto:${esc(mail)}">${esc(mail)}</a></p>` : ''}
        ${cinnabarNote}
      </div>
      ${endVert ? `<aside class="rb-end-vert" aria-label="展历题跋"><b>展历</b>・${esc(endVert)}</aside>` : ''}
    </section>
  </div>
</main>
<footer class="rb-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Inked on one scroll · SiteCraft</span></footer>
</div>`
}

export function renderRubbingCSS(): string {
  return RUBBING_CSS
}
