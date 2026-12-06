/**
 * 艺术版式共享底座：只放三条与审美无关的硬规则，任何版式都可以用更高特异性覆盖。
 *
 * 为什么需要它：13 套艺术版式各自声明样式，此前有三类一致性缺口——
 *   1. 链接没有统一过渡（design gate：`交互元素有过渡 0s` 红 5 套）；
 *   2. 导航/页脚链接的可点高度只有 20–22px，低于 WCAG 2.5.8 的 24px（红 4 套）；
 *   3. 键盘焦点环各写各的，部分版式根本没有（红 0 套，但属于「随时会漏」）。
 *
 * 规则全部走 `:where()`（特异性 0），保证版式自己的 `.al-nav a{}` 之类永远压得过它。
 * 正文内联链接刻意不垫高度——WCAG 2.5.8 对段落内链接有明确豁免，垫高会毁行距。
 */
export const ARTIST_BASE_CSS = `
/* 交互反馈：与开发方向的 BASE_CSS 同一组缓动曲线（规范 7.2） */
.site-root :where(a,button){transition:color .22s cubic-bezier(.22,.7,.2,1),background-color .22s cubic-bezier(.22,.7,.2,1),border-color .22s cubic-bezier(.22,.7,.2,1),opacity .22s}
.site-root :where(a,button):active{opacity:.75}
/* 触摸下限：导航 / 页眉 / 页脚的链接垫到 24px */
.site-root :where(nav,header,footer) a{display:inline-flex;align-items:center;min-height:24px}
.site-root :where(a,button):focus-visible{outline:2px solid currentColor;outline-offset:3px}
@media (prefers-reduced-motion:reduce){
.site-root *,.site-root *::before,.site-root *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}
`
