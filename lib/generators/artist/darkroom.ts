/**
 * Darkroom 暗房渲染器 v2 —— 冲印流水线。
 * v1 的问题：骨架与 Gallery 同构（kicker→标题→hero→3列网格→两栏尾段），只是换皮。
 * v2 按暗房工序重写阅读节奏，四段互不重复：
 *   ① 底片段：黑胶条密排逐帧
 *   ② 显影段：单张满宽、四周刻意留空——一段"正在显影"的空
 *   ③ 晾干段：晾衣绳斜挂照片，高低错落（非网格）
 *   ④ 冲洗记录：药水批号手写贴纸散贴（非列表）
 * 媒体只有图片；文本与 URL 继续走生成器安全边界。
 */
import type { ArtistSiteData, Artwork } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'

export const DARKROOM_CSS = `
.artist-darkroom{--dk-bg:#170c0c;--dk-panel:#211312;--dk-fg:#f0e4d8;--dk-muted:#b39a8a;--dk-red:#e8524a;--dk-red-ink:#a03227;--dk-soft:#ff9c96;--dk-line:rgba(240,228,216,.14);min-height:100%;background:var(--dk-bg);color:var(--dk-fg);font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size}
.artist-darkroom *{box-sizing:border-box}
.artist-darkroom a{color:inherit;text-decoration:none}
.artist-darkroom a:focus-visible{outline:2px solid var(--dk-red);outline-offset:5px}
/* —— 头部：最小化，流水线不设大 hero —— */
.dk-head{max-width:1240px;margin:auto;min-height:68px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid var(--dk-line)}
.dk-brand{font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:18px}
.dk-lamp{display:inline-flex;align-items:center;gap:8px;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--dk-muted)}
.dk-lamp i{width:9px;height:9px;border-radius:50%;background:var(--dk-red);box-shadow:0 0 10px 2px rgba(232,82,74,.65);animation:dk-breathe 3.2s ease-in-out infinite}
@keyframes dk-breathe{0%,100%{opacity:.55}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.dk-lamp i{animation:none;opacity:.9}}
.dk-nav{display:flex;align-items:center;gap:20px;font-size:12px;color:var(--dk-muted)}
.dk-nav a{min-height:32px;display:inline-flex;align-items:center;transition:color .2s}
.dk-nav a:hover{color:var(--dk-fg)}
.dk-main{max-width:1240px;margin:auto;padding:0 28px 72px}
/* 暗房门牌：此前本版式没有 h1，主标题度量直接是 0px，语义上也缺一个一级标题 */
.dk-hero{margin:26px 0 0}
.dk-hero-kicker{margin:0;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:var(--dk-soft)}
.dk-hero-name{margin:10px 0 0;font-family:var(--font-display,Georgia,serif);font-size:clamp(40px,6.4cqw,78px);line-height:1.02;letter-spacing:-.02em;animation:dk-in .9s cubic-bezier(.22,1,.36,1) both}
.dk-hero-sub{margin:12px 0 0;font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--dk-muted)}
@keyframes dk-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
/* ① 底片段：工序眉标 + 名字直接排在胶条上方（不再有 Georgia 大标题） */
.dk-stage-label{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:26px 0 10px;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:var(--dk-soft)}
.dk-stage-label b{font-family:var(--font-display,Georgia,serif);font-size:26px;font-weight:700;letter-spacing:.02em;color:#fff}
.dk-film{background:#0d0707;border:1px solid var(--dk-line);border-radius:6px;padding:16px 0 14px}
.dk-film-row{display:flex;gap:10px;overflow-x:auto;padding:0 18px 4px;scrollbar-width:thin}
.dk-frame{position:relative;flex:0 0 auto;width:198px}
.dk-frame::before,.dk-frame::after{content:"";position:absolute;left:0;right:0;height:6px;background-image:radial-gradient(#4a2f2a 40%,transparent 41%);background-size:10px 6px}
.dk-frame::before{top:-11px}
.dk-frame::after{bottom:-11px}
.dk-frame a{display:block}
.dk-frame img{display:block;width:198px;height:150px;object-fit:cover;object-position:center 20%;background:#241614;filter:saturate(.82) contrast(1.05);transition:filter .35s ease}
.dk-frame a:hover img,.dk-frame a:focus-visible img{filter:saturate(1.05) contrast(1.08);outline:2px solid var(--dk-red)}
.dk-frame-no{display:block;margin-top:8px;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.18em;color:var(--dk-muted)}
.dk-frame-no b{color:var(--dk-fg);font-weight:600}
/* ② 显影段：一张满宽照片，四周刻意空——"正在显影"的呼吸区 */
.dk-bath{margin:74px auto;max-width:860px}
.dk-bath img{display:block;width:100%;height:auto;object-fit:contain;object-position:center 20%;filter:saturate(.85) contrast(1.06);border:1px solid var(--dk-line);animation:dk-develop 1.6s ease-out both}
@keyframes dk-develop{from{opacity:.12;filter:saturate(0) contrast(1.3) brightness(.6)}to{opacity:1;filter:saturate(.85) contrast(1.06)}}
@media (prefers-reduced-motion:reduce){.dk-bath img{animation:none}}
.dk-bath-cap{margin-top:16px;display:flex;justify-content:space-between;gap:18px;align-items:baseline;flex-wrap:wrap}
.dk-bath-cap h2{margin:0;font-family:var(--font-display,Georgia,serif);font-size:24px;overflow-wrap:anywhere}
.dk-bath-cap p{margin:0;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--dk-soft)}
/* ③ 晾干段：晾衣绳斜挂，高低错落——非网格 */
.dk-line-rope{margin:0 0 8px;height:2px;background:linear-gradient(90deg,transparent,rgba(240,228,216,.35) 8%,rgba(240,228,216,.35) 92%,transparent)}
.dk-peg-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;align-items:flex-start}
.dk-peg{margin:0;flex:0 1 auto;width:min(216px,42cqw);min-width:150px;position:relative;transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.dk-peg:nth-child(4n+1){transform:rotate(2.2deg) translateY(14px)}
.dk-peg:nth-child(4n+2){transform:rotate(-1.6deg) translateY(-4px)}
.dk-peg:nth-child(4n+3){transform:rotate(1.2deg) translateY(22px)}
.dk-peg:nth-child(4n){transform:rotate(-2.4deg) translateY(6px)}
.dk-peg:hover,.dk-peg:focus-within{transform:rotate(0) translateY(-6px);z-index:2}
/* 木夹：照片顶部的两个小梯形 */
.dk-peg::before,.dk-peg::after{content:"";position:absolute;top:-10px;width:14px;height:16px;background:#6b4a35;clip-path:polygon(0 0,100% 0,72% 100%,28% 100%)}
.dk-peg::before{left:14%}
.dk-peg::after{right:14%}
/* 晾干段：竖构图相纸，宽高比自适应原图（cover 对竖画裁头顶，这里让纸张高度跟图走） */
.dk-peg img{display:block;width:100%;aspect-ratio:auto;max-height:76cqw;object-fit:cover;object-position:center 15%;background:#241614;filter:saturate(.8);border:6px solid #fffdf5;border-bottom-width:10px}
.dk-peg-cap{margin-top:10px;font-size:11.5px;line-height:1.7;color:var(--dk-muted)}
.dk-peg-cap b{display:block;font-family:var(--font-display,Georgia,serif);font-size:14.5px;font-weight:400;color:var(--dk-fg)}
/* ④ 冲洗记录：药水批号手写贴纸，散贴非列表 */
.dk-noteboard{margin-top:84px;padding-top:26px;border-top:1px dashed var(--dk-line);display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:22px 18px}
.dk-note{background:#f0e4d8;color:#2c221c;padding:14px 16px 12px;font-family:ui-monospace,monospace;box-shadow:0 5px 14px rgba(0,0,0,.45);position:relative;transform:rotate(var(--r,0deg))}
.dk-note:nth-child(odd){--r:1.4deg}
.dk-note:nth-child(even){--r:-1.2deg}
.dk-note::before{content:"";position:absolute;top:-6px;left:50%;transform:translateX(-50%);width:40px;height:12px;background:rgba(240,228,216,.5);border:1px dashed rgba(44,34,28,.4)}
.dk-note b{display:block;font-size:12px;letter-spacing:.14em;color:var(--dk-red-ink)}
.dk-note span{display:block;margin-top:6px;font-size:12.5px;line-height:1.7}
/* 关于 + 合并成一块贴纸 */
.dk-note--about{grid-column:1/-1;transform:none;display:grid;gap:8px;font-size:12.5px;line-height:1.9;color:#4a3f36}
.dk-note--about b{color:var(--dk-red-ink)}
.dk-note--about a{color:#2c221c;text-decoration:underline}
.dk-footer{max-width:1240px;margin:auto;padding:18px 28px;border-top:1px solid var(--dk-line);font-family:ui-monospace,monospace;font-size:10px;color:var(--dk-muted);display:flex;justify-content:space-between;gap:14px}
@container (max-width:760px){
.dk-head{padding:0 16px}.dk-main{padding:0 16px 52px}.dk-nav{gap:12px}
.dk-frame{width:150px}.dk-frame img{width:150px;height:114px}
.dk-bath{margin:48px auto}
.dk-peg{width:44cqw}
}
@media (prefers-reduced-motion:reduce){.artist-darkroom *{animation:none!important;transition:none!important}}
`

function dkCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

export function renderDarkroomBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const mail = data.email.trim()
  const roleLabel: Record<string, string> = { solo: 'SOLO', group: 'GROUP', other: 'MISC' }

  // ① 底片段：全部作品逐帧
  const filmFrames = ordered
    .map((artwork, index) => {
      const cover = dkCover(artwork)
      if (!cover) return ''
      return `<div class="dk-frame"><a href="#dk-${esc(artwork.id)}"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy"></a><span class="dk-frame-no"><b>${String(index + 1).padStart(2, '0')}</b> · ${esc(artwork.title)}</span></div>`
    })
    .filter(Boolean)
    .join('')

  // ③ 晾干段：非重点作品上绳（相纸，竖构图）
  const pegs = ordered
    .filter((artwork) => artwork !== featured)
    .map((artwork) => {
      const cover = dkCover(artwork)
      if (!cover) return ''
      return `<figure class="dk-peg" id="dk-${esc(artwork.id)}"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy"><figcaption class="dk-peg-cap"><b>${esc(artwork.title)}</b>${artwork.medium ? `${esc(artwork.medium)}${artwork.dimensions ? ` · ${esc(artwork.dimensions)}` : ''}` : ''}</figcaption></figure>`
    })
    .filter(Boolean)
    .join('')

  // ④ 批号贴纸：展历 + 关于
  const batchNotes = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<div class="dk-note"><b>BATCH ${esc(item.year || '—')}</b><span>${esc(roleLabel[item.role] ?? '')} · ${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</span></div>`
    )
    .join('')
  const cm = data.commissions
  const commissionLine =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? ` · ${cm.open ? '接单中' : '暂不接单'}${cm.priceFrom.trim() ? `（${esc(cm.priceFrom)} 起）` : ''}`
      : ''

  return `<div class="site-root artist-darkroom site-darkroom">
<header class="dk-head"><a class="dk-brand" href="#top">${esc(data.name)}</a><span class="dk-lamp" aria-hidden="true"><i></i>Safelight on</span><nav class="dk-nav" aria-label="作品导航"><a href="#wash">晾干区</a><a href="#records">冲洗记录</a>${mail ? `<a href="mailto:${esc(mail)}">联系</a>` : ''}</nav></header>
<main id="top" class="dk-main">
<header class="dk-hero"><p class="dk-hero-kicker">Prints dried in the dark</p><h1 class="dk-hero-name">${esc(data.name)}</h1><p class="dk-hero-sub">${esc(data.title)}${data.location ? ` · ${esc(data.location)}` : ''}</p></header>
  <div class="dk-stage-label"><span>Frame strip</span><b>Contact sheet</b><span>${ordered.length} frames</span></div>
  ${filmFrames ? `<section class="dk-film" aria-label="底片条"><div class="dk-film-row">${filmFrames}</div></section>` : ''}
  ${featured && dkCover(featured) ? `<section class="dk-bath" aria-label="主显影帧"><img src="${dkCover(featured)}" alt="${esc(featured.title)}"><div class="dk-bath-cap"><h2>${esc(featured.title)}</h2><p>Developing · ${esc(featured.series)}${featured.year ? ` · ${esc(featured.year)}` : ''}${featured.dimensions ? ` · ${esc(featured.dimensions)}` : ''}</p></div></section>` : ''}
  ${pegs ? `<section id="wash" aria-label="晾干区"><div class="dk-line-rope" aria-hidden="true"></div><div class="dk-peg-row">${pegs}</div></section>` : ''}
  <section id="records" class="dk-noteboard" aria-label="冲洗记录">
    ${batchNotes || ''}
    <div class="dk-note dk-note--about"><b>Statement</b><span>${esc(data.bio)}</span><span>${esc(data.location)}${commissionLine}${mail ? ` · <a href="mailto:${esc(mail)}">${esc(mail)}</a>` : ''}</span></div>
  </section>
</main>
<footer class="dk-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Prints dried in the dark · SiteCraft</span></footer>
</div>`
}

export function renderDarkroomCSS(): string {
  return DARKROOM_CSS
}
