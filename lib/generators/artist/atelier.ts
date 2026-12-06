/**
 * Atelier 蓝图渲染器 v2 —— 散落叠放的制图桌。
 * v1 的问题：仍是 kicker→hero→3 列网格→两栏尾段，只是染成深青。
 * v2 按真实制图桌面重写：
 *   - 图版以不同角度、不同尺寸散落叠放，hover 置顶（无网格）
 *   - 重点作品 = 桌面最上层，带真实"尺寸标注线"（带箭头端点的 dimension line）
 *   - 展历 = 右下角规范图签栏（设计/校核/日期表格，制图行业惯例）
 *   - 阅读方式：自由探索桌面，而不是从上往下滚动阅读
 * 媒体只有图片；文本与 URL 继续走生成器安全边界。
 */
import type { ArtistSiteData, Artwork } from '@/types/artist'
import { esc } from '../escape'
import { safeImageSource } from './gallery'

export const ATELIER_CSS = `
.artist-atelier{--at-bg:#0e2a3a;--at-line:rgba(226,240,248,.22);--at-line-soft:rgba(226,240,248,.1);--at-fg:#e6f0f6;--at-muted:#9db8c6;--at-accent:#ffd166;min-height:100%;background:var(--at-bg);color:var(--at-fg);overflow-x:clip;font-family:var(--font-body,"PingFang SC","Hiragino Sans GB","Source Han Sans SC","Noto Sans SC","Noto Sans CJK SC","WenQuanYi Micro Hei","Microsoft YaHei","Droid Sans Fallback",sans-serif);container-type:inline-size}
.artist-atelier *{box-sizing:border-box}
.artist-atelier a{color:inherit;text-decoration:none}
.artist-atelier a:focus-visible{outline:2px solid var(--at-accent);outline-offset:5px}
/* 图纸底：外图框 + 坐标网格（像真的一张图纸，不是网页 padding） */
.at-sheet-frame{margin:20px auto;max-width:1280px;border:2px solid var(--at-line);position:relative;background-image:linear-gradient(var(--at-line-soft) 1px,transparent 1px),linear-gradient(90deg,var(--at-line-soft) 1px,transparent 1px);background-size:56px 56px}
.at-sheet-frame::before{content:"";position:absolute;inset:6px;border:1px solid var(--at-line-soft);pointer-events:none}
/* 图框四边的对分标记 */
.at-tick{position:absolute;background:var(--at-line);pointer-events:none}
.at-tick--h{width:1px;height:10px;left:50%}
.at-tick--h.t{top:-5px}.at-tick--h.b{bottom:-5px}
.at-tick--v{height:1px;width:10px;top:50%}
.at-tick--v.l{left:-5px}.at-tick--v.r{right:-5px}
/* 标题栏（图纸右下角惯例，不是网页 header） */
.at-title-block{position:static;max-width:1280px;margin:20px auto 0;border:2px solid var(--at-line);display:grid;grid-template-columns:2fr 1fr;background:rgba(14,42,58,.9)}
.at-title-block .at-cell{padding:14px 20px;border-left:1px solid var(--at-line);min-width:0}
.at-title-block .at-cell:first-child{border-left:none}
.at-title-block .at-name{margin:0;font-family:var(--font-display,Georgia,serif);font-size:clamp(34px,4.8cqw,56px);line-height:1.15;overflow-wrap:anywhere;animation:at-in .85s cubic-bezier(.22,1,.36,1) both}
@keyframes at-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.at-title-block .at-sub{margin:8px 0 0;font-size:11.5px;letter-spacing:.06em;color:var(--at-muted)}
.at-title-block .at-field{font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--at-muted);display:grid;gap:8px}
.at-title-block .at-field b{color:var(--at-fg);font-weight:600;letter-spacing:.06em;text-transform:none;font-size:12px}
.at-main{max-width:1280px;margin:auto;padding:34px 30px 60px;position:relative}
/* —— 制图桌区：图版散落叠放（非网格）—— */
.at-desk{position:relative;min-height:400px}
.at-plate{position:relative;margin:0;transition:transform .4s cubic-bezier(.2,.7,.3,1),box-shadow .4s ease,z-index 0s;z-index:1}
.at-plate img{display:block;background:rgba(230,240,246,.06);border:8px solid #e6f0f6;box-shadow:0 16px 34px rgba(2,12,20,.5)}
.at-plate:hover,.at-plate:focus-within{z-index:9;transform:translateY(-8px) rotate(0deg)!important}
.at-plate figcaption{margin-top:12px;display:flex;justify-content:space-between;gap:14px;align-items:baseline;flex-wrap:wrap}
.at-plate figcaption b{font-family:var(--font-display,Georgia,serif);font-size:16.5px;font-weight:400;overflow-wrap:anywhere}
.at-plate figcaption span{font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--at-muted)}
/* 散落布局：桌面用绝对位移错开（桌面端 2 列错落，容器化） */
.at-desk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:64px 44px}
.at-desk-grid .at-plate:nth-child(4n+1){transform:rotate(-1.6deg)}
.at-desk-grid .at-plate:nth-child(4n+2){transform:rotate(1.2deg) translateY(34px)}
.at-desk-grid .at-plate:nth-child(4n+3){transform:rotate(-.8deg) translateY(-14px)}
.at-desk-grid .at-plate:nth-child(4n){transform:rotate(1.8deg) translateY(22px)}
/* 重点图版：桌面最上层，大尺寸 + 尺寸标注线 */
.at-plate--top{z-index:5;margin:0 0 70px}
.at-plate--top img{border-width:14px}
.at-plate--top figcaption b{font-size:22px}
/* 尺寸标注线：真实制图 dimension line（细线 + 箭头端点 + 文字） */
.at-dim{position:relative;margin:18px auto 0;max-width:520px;height:24px;color:var(--at-accent)}
.at-dim::before{content:"";position:absolute;top:11px;left:0;right:0;height:1px;background:currentColor}
.at-dim::after{content:"";position:absolute;top:11px;left:0;right:0;height:1px;background:transparent;border-left:7px solid currentColor;border-right:7px solid currentColor}
.at-dim span{position:absolute;top:-4px;left:50%;transform:translateX(-50%);background:var(--at-bg);padding:0 10px;font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.14em;white-space:nowrap}
.at-dim--vert{margin:0 0 0 14px;max-width:none;width:24px;height:130px;position:absolute;right:-30px;top:6px}
.at-dim--vert::before{top:0;bottom:0;left:11px;right:auto;width:1px;height:auto}
.at-dim--vert::after{border:none;border-top:7px solid currentColor;border-bottom:7px solid currentColor;height:1px;top:0;left:11px;width:auto;right:auto}
.at-dim--vert span{left:50%;top:50%;transform:translate(-50%,-50%) rotate(0);writing-mode:vertical-rl;padding:10px 0}
/* 会签栏：图纸底部的规范表格（制图行业惯例） */
.at-signoff{max-width:1280px;margin:64px auto 0;border:2px solid var(--at-line);display:grid;grid-template-columns:1fr 1fr;background:rgba(14,42,58,.9)}
.at-signoff caption{caption-side:top;text-align:left;padding:12px 20px 0;font-family:ui-monospace,monospace;font-size:10px;letter-spacing:.26em;text-transform:uppercase;color:var(--at-muted)}
.at-sign-col{padding:20px;min-width:0}
.at-sign-col+.at-sign-col{border-left:1px solid var(--at-line)}
.at-sign-col h2{margin:0 0 14px;font-family:var(--font-display,Georgia,serif);font-size:19px;font-weight:400;letter-spacing:.04em}
.at-sign-table{width:100%;border-collapse:collapse;font-size:12px}
.at-sign-table th,.at-sign-table td{border:1px solid var(--at-line);padding:7px 10px;text-align:left;vertical-align:top}
.at-sign-table th{font-family:ui-monospace,monospace;font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--at-muted);background:rgba(226,240,248,.05);font-weight:400}
.at-sign-about{font-size:12.5px;line-height:2;color:var(--at-muted)}
.at-sign-about p{margin:0 0 10px}
.at-stamp{display:inline-block;margin:14px 0 0;font-family:ui-monospace,monospace;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--at-accent);border:1px solid currentColor;padding:3px 8px;transform:rotate(-1deg)}
.at-footer{max-width:1280px;margin:auto;padding:18px 30px 26px;display:flex;justify-content:space-between;gap:14px;font-family:ui-monospace,monospace;font-size:10px;color:var(--at-muted)}
@container (max-width:760px){
.at-desk-grid{grid-template-columns:1fr;gap:44px}
.at-desk-grid .at-plate{transform:none!important}
.at-dim--vert{display:none}
.at-title-block{grid-template-columns:1fr}
.at-title-block .at-cell{border-left:none;border-top:1px solid var(--at-line)}
.at-signoff{grid-template-columns:1fr}
.at-sign-col+.at-sign-col{border-left:none;border-top:1px solid var(--at-line)}
}
@media (prefers-reduced-motion:reduce){.artist-atelier *{transition:none!important}.at-plate:hover{transform:none}}
`

function atCover(artwork: Artwork): string {
  return safeImageSource(artwork.cover) || safeImageSource(artwork.media[0]?.url ?? '')
}

export function renderAtelierBody(data: ArtistSiteData): string {
  const ordered = [...data.artworks].sort((a, b) => Number(b.featured) - Number(a.featured))
  const featured = ordered[0]
  const rest = featured ? ordered.slice(1) : ordered
  const mail = data.email.trim()
  const roleLabel: Record<string, string> = { solo: '个展', group: '群展', other: '其他' }

  const topPlate =
    featured && atCover(featured)
      ? `<figure class="at-plate at-plate--top" style="max-width:760px;margin-left:auto;margin-right:auto;position:relative">
        <img src="${atCover(featured)}" alt="${esc(featured.title)}" style="width:100%;height:auto;object-fit:contain;object-position:center 20%">
        <div class="at-dim" role="img" aria-label="尺寸标注 ${esc(featured.dimensions || featured.title)}"><span>${esc(featured.dimensions || 'DIM.')}</span></div>
        <figcaption><b>${esc(featured.title)}</b><span>${esc(featured.series)}${featured.year ? ` · ${esc(featured.year)}` : ''} · ${esc(featured.medium)}</span></figcaption>
      </figure>`
      : ''

  const deskPlates = rest
    .map((artwork) => {
      const cover = atCover(artwork)
      if (!cover) return ''
      return `<figure class="at-plate"><img src="${cover}" alt="${esc(artwork.title)}" loading="lazy" style="width:100%;height:auto;object-fit:contain;object-position:center 25%"><figcaption><b>${esc(artwork.title)}</b><span>${esc(artwork.series)}${artwork.year ? ` · ${esc(artwork.year)}` : ''}</span></figcaption></figure>`
    })
    .filter(Boolean)
    .join('')

  const signRows = (data.exhibitions ?? [])
    .filter((item) => item.title.trim())
    .map(
      (item) =>
        `<tr><th>${esc(item.year || '—')}</th><td>${esc(roleLabel[item.role] ?? '')}</td><td>${esc(item.title)}${item.venue ? `，${esc(item.venue)}` : ''}</td></tr>`
    )
    .join('')
  const cm = data.commissions
  const commissionLine =
    cm && (cm.open || cm.scope.trim() || cm.priceFrom.trim())
      ? `<p><strong style="color:var(--at-accent);font-weight:600">${cm.open ? '接单中' : '暂不接单'}</strong>${cm.scope.trim() ? ` · ${esc(cm.scope)}` : ''}${cm.priceFrom.trim() ? ` · ${esc(cm.priceFrom)} 起` : ''}${cm.leadTime.trim() ? ` · 档期 ${esc(cm.leadTime)}` : ''}</p>`
      : ''

  return `<div class="site-root artist-atelier site-atelier">
<nav aria-label="主导航" style="max-width:1280px;margin:20px auto 0;padding:0 30px;display:flex;align-items:center;justify-content:space-between;gap:16px">
  <a href="#top" style="font-family:var(--font-display,Georgia,serif);font-weight:700;font-size:18px">${esc(data.name)}</a>
  <span style="display:flex;gap:18px;font-size:12px;color:var(--at-muted)"><a href="#desk" style="min-height:32px;display:inline-flex;align-items:center">图版桌</a><a href="#signoff" style="min-height:32px;display:inline-flex;align-items:center">会签栏</a>${mail ? `<a href="mailto:${esc(mail)}" style="min-height:32px;display:inline-flex;align-items:center">致函</a>` : ''}</span>
</nav>
<div class="at-sheet-frame" id="top">
  <span class="at-tick at-tick--h t" aria-hidden="true"></span>
  <span class="at-tick at-tick--h b" aria-hidden="true"></span>
  <span class="at-tick at-tick--v l" aria-hidden="true"></span>
  <span class="at-tick at-tick--v r" aria-hidden="true"></span>
  <main class="at-main">
    ${topPlate}
    ${deskPlates ? `<section id="desk" class="at-desk" aria-label="图版桌"><div class="at-desk-grid">${deskPlates}</div></section>` : ''}
  </main>
</div>
<div class="at-title-block">
  <div class="at-cell"><h1 class="at-name">${esc(data.name)}</h1><p class="at-sub">${esc(data.title)} · ${esc(data.bio.slice(0, 90))}${data.bio.length > 90 ? '…' : ''}</p></div>
  <div class="at-cell at-field"><span>DRAWN BY</span><b>${esc(data.location || '—')}</b></div>
  <div class="at-cell at-field"><span>SHEET</span><b>01 / ${String(ordered.length).padStart(2, '0')} plates</b></div>
</div>
<section id="signoff" class="at-signoff">
  <div class="at-sign-col">
    <h2>会签栏 · 展历</h2>
    ${signRows ? `<table class="at-sign-table"><thead><tr><th>年份</th><th>类型</th><th>记录</th></tr></thead><tbody>${signRows}</tbody></table>` : `<p class="at-sign-about">图签待补。</p>`}
  </div>
  <div class="at-sign-col">
    <h2>制图人</h2>
    <div class="at-sign-about">
      <p>${esc(data.bio)}</p>
      ${data.location ? `<p>${esc(data.location)}</p>` : ''}
      ${mail ? `<p><a href="mailto:${esc(mail)}">${esc(mail)}</a></p>` : ''}
      ${commissionLine}
    </div>
    <span class="at-stamp">Not to scale · Rev.A</span>
  </div>
</section>
<footer class="at-footer"><span>© ${new Date().getFullYear()} ${esc(data.name)}</span><span>Drawn on the desk · SiteCraft</span></footer>
</div>`
}

export function renderAtelierCSS(): string {
  return ATELIER_CSS
}
