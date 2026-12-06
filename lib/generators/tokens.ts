/**
 * 设计 token 层（规范第 9.2 条）：导出页面的 `:root` 统一由这里产出。
 *
 * 背景：此前 26 套版式各自把颜色/字体/间距写成字面量，散落在 `.artist-*` / `.site-*`
 * 的类作用域里。工程师想改「全站文字色」得翻 26 个文件；规范要求的「DNA 快照 /
 * 双读模式 / 结果唯一」也全都缺少挂载点。
 *
 * 现在的分层：
 *   1. `:root`   —— 规范命名的 token（--color-* / --font-* / --space-* / --text-* …），
 *                   工程师改这里就能影响整份导出。
 *   2. 版式私有变量 —— 各版式仍然自己声明 `--al-bg`、`--dk-red`，作为兜底默认值。
 *   3. bridge     —— 文档末尾一段 `var()` 覆盖，把私有变量接到 token 上；
 *                   同一选择器后声明者胜，因此不需要改任何版式的结构与字面量。
 *
 * 为什么 bridge 只出现在完整文档、不进预览片段：
 *   预览片段会被注入到工具页 DOM，`:root` 会污染工具自身的样式；而私有字面量本身
 *   已经足够渲染预览。导出文档才需要 token 这一个「单一改点」。
 *
 * 已知边界：`--sp-ink` / `--on-sp` 这类由主色推导的派生值仍在 themeVars 里算，
 * 只改 `--color-accent` 不会自动重算它们——留给后续「DNA 旋钮」按需处理。
 */
import type { TemplateName } from '@/types'
import type { ArtistTemplateName } from '@/types/artist'
import type { DisplayFontId } from '@/types'
import { fontStack } from '@/lib/design/fonts'
import { FONT_MONO, FONT_SANS, FONT_SERIF } from './theme-consts'

/** 艺术版式里反复出现的字体栈，抽成常量避免 13 份手抄漂移；名字都写成具名字族 */
const A_SANS = `'PingFang SC','Hiragino Sans GB','Source Han Sans SC','Noto Sans SC','Noto Sans CJK SC','WenQuanYi Micro Hei','Microsoft YaHei','Droid Sans Fallback',sans-serif`
const A_SERIF = `Georgia,'Songti SC','Source Han Serif SC','Noto Serif SC','Noto Serif CJK SC','SimSun',serif`
const A_SONG = `"Songti SC","STSong","Source Han Serif SC","Noto Serif CJK SC","SimSun",Georgia,serif`
const A_MONO = `ui-monospace,SFMono-Regular,Menlo,monospace`

export type TokenScheme = 'light' | 'dark'

export interface DesignTokens {
  /** 页面底色 */
  bg: string
  /** 卡片/面板底色 */
  surface: string
  /** 正文色 */
  text: string
  /** 次级文字 */
  muted: string
  /** 强调色（开发者版式取用户主题色，艺术版式取各自版式强调色） */
  accent: string
  /** 分割线 */
  border: string
  fontDisplay: string
  fontBody: string
  fontMono: string
  scheme: TokenScheme
}

/**
 * 间距 / 字号 / 圆角 / 动效刻度：规范第 9.2 条的骨架。
 * 只作为 token 暴露，不强行改写各版式既有排版，避免「为了对齐刻度而毁掉版式观点」。
 */
export const SCALES = {
  space: { xs: '8px', sm: '16px', md: '32px', lg: '64px', xl: '96px' },
  text: {
    xs: '11px',
    sm: '13px',
    base: '16px',
    lg: '20px',
    xl: '25px',
    '2xl': '31px',
    '3xl': '48px',
  },
  radius: { sm: '1px', md: '3px' },
  motion: {
    enter: 'cubic-bezier(.22,1,.36,1)',
    hover: 'ease',
    fast: '0.18s',
    normal: '0.35s',
    enterDur: '0.75s',
  },
} as const

/** 把 #rrggbb 压暗一档，用于 hover 态；rgba() 之类原样返回 */
function darken(hex: string, ratio = 0.18): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return hex
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.round(v * (1 - ratio)))
  return (
    '#' +
    [ch((n >> 16) & 255), ch((n >> 8) & 255), ch(n & 255)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  )
}

/** 生成 `:root{…}`：规范命名在前，刻度在后，值一律不加引号以免 var() 解析失败 */
export function designTokenCSS(t: DesignTokens): string {
  const scale = (prefix: string, entries: Record<string, string>) =>
    Object.entries(entries)
      .map(([k, v]) => `--${prefix}-${k}:${v}`)
      .join(';')
  return (
    ':root{' +
    `color-scheme:${t.scheme};` +
    `--color-bg:${t.bg};` +
    `--color-surface:${t.surface};` +
    `--color-text:${t.text};` +
    `--color-text-secondary:${t.muted};` +
    `--color-accent:${t.accent};` +
    `--color-accent-hover:${darken(t.accent)};` +
    `--color-border:${t.border};` +
    `--font-display:${t.fontDisplay};` +
    `--font-body:${t.fontBody};` +
    `--font-mono:${t.fontMono};` +
    scale('space', SCALES.space) +
    ';' +
    scale('text', SCALES.text) +
    ';' +
    '--text-hero:clamp(2.7rem,7.2vw,5.6rem);' +
    scale('radius', SCALES.radius) +
    ';' +
    `--ease-enter:${SCALES.motion.enter};` +
    `--ease-hover:${SCALES.motion.hover};` +
    `--duration-fast:${SCALES.motion.fast};` +
    `--duration-normal:${SCALES.motion.normal};` +
    `--duration-enter:${SCALES.motion.enterDur}` +
    '}'
  )
}

/** 版式私有变量 → token 的映射：bridge 用，值为该版式原本的字面量（兜底） */
type VarMap = Partial<Record<'bg' | 'text' | 'muted' | 'border' | 'accent' | 'surface', string>>

interface TemplateTokenSpec extends DesignTokens {
  /** 版式根类名，bridge 的选择器 */
  root: string
  vars: VarMap
}

const SANS = FONT_SANS
const SERIF = FONT_SERIF
const MONO = FONT_MONO

/** 开发者十三套：取值与各版式 `.site-*` 的声明逐字一致 */
export const DEV_TOKENS: Record<TemplateName, TemplateTokenSpec> = {
  minimal: {
    root: '.site-minimal',
    bg: '#fafaf9',
    surface: '#ffffff',
    text: '#1c1917',
    muted: '#78716c',
    border: '#e7e5e4',
    accent: '',
    fontDisplay: SERIF,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  tech: {
    root: '.site-tech',
    bg: '#0a0f1a',
    surface: '#0e1626',
    text: '#d7e2f2',
    muted: '#7d8ca6',
    border: '#1d2a44',
    accent: '',
    fontDisplay: MONO,
    fontBody: MONO,
    fontMono: MONO,
    scheme: 'dark',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  creative: {
    root: '.site-creative',
    bg: '#fff8f0',
    surface: '#ffffff',
    text: '#292524',
    muted: '#78716c',
    border: '#292524',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  professional: {
    root: '.site-professional',
    bg: '#eef1f6',
    surface: '#ffffff',
    text: '#0f172a',
    muted: '#5b6b81',
    border: '#dbe2ec',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  ink: {
    root: '.site-ink',
    bg: '#f8f4e9',
    surface: '#fbf8f0',
    text: '#332e24',
    muted: '#5f5747',
    border: 'rgba(60,52,38,.16)',
    accent: '',
    fontDisplay: SERIF,
    fontBody: SERIF,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  brutal: {
    root: '.site-brutal',
    bg: '#f4f4f3',
    surface: '#ffffff',
    text: '#0a0a0a',
    muted: '#4b4b4b',
    border: '#0a0a0a',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  aurora: {
    root: '.site-aurora',
    bg: '#070b16',
    surface: 'rgba(17,26,46,.52)',
    text: '#e8eef8',
    muted: '#93a3ba',
    border: 'rgba(148,163,184,.16)',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'dark',
    vars: {
      bg: '--bg',
      text: '--fg',
      muted: '--muted',
      border: '--line',
      surface: '--panel',
    },
  },
  editorial: {
    root: '.site-editorial',
    bg: '#faf8f3',
    surface: '#f2eee4',
    text: '#1a1712',
    muted: '#565045',
    border: '#d9d3c6',
    accent: '',
    fontDisplay: SERIF,
    fontBody: SERIF,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--fg2', border: '--line', surface: '--tint' },
  },
  gold: {
    root: '.site-gold',
    bg: '#0d0b08',
    surface: '#171410',
    text: '#f5efe0',
    muted: '#a89e88',
    border: '#2e2a20',
    accent: '',
    fontDisplay: SERIF,
    fontBody: SERIF,
    fontMono: MONO,
    scheme: 'dark',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  vapor: {
    root: '.site-vapor',
    bg: '#12071f',
    surface: 'rgba(55,32,90,.45)',
    text: '#fdf4ff',
    muted: '#b6a3d9',
    border: '#37205a',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'dark',
    vars: {
      bg: '--bg',
      text: '--fg',
      muted: '--muted',
      border: '--line',
      surface: '--panel',
    },
  },
  swiss: {
    root: '.site-swiss',
    bg: '#ffffff',
    surface: '#f7f7f7',
    text: '#111111',
    muted: '#575757',
    border: '#e4e4e4',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--fg2', border: '--rule', surface: '--tint' },
  },
  kraft: {
    root: '.site-kraft',
    bg: '#f6ecdd',
    surface: '#fffbf2',
    text: '#3d2f22',
    muted: '#6e6252',
    border: '#e0d2bc',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--muted', border: '--line', surface: '--panel' },
  },
  metro: {
    root: '.site-metro',
    bg: '#ffffff',
    surface: '#f6f8fa',
    text: '#101418',
    muted: '#5b6570',
    border: '#e3e8ee',
    accent: '',
    fontDisplay: SANS,
    fontBody: SANS,
    fontMono: MONO,
    scheme: 'light',
    vars: { bg: '--bg', text: '--fg', muted: '--fg2', border: '--rule', surface: '--panel' },
  },
}

/** 艺术十三套：取值与各版式 `.artist-*` 的声明逐字一致 */
export const ARTIST_TOKENS: Record<ArtistTemplateName, TemplateTokenSpec> = {
  gallery: {
    root: '.artist-gallery',
    bg: '#f3f3f0',
    surface: '#ffffff',
    text: '#171917',
    muted: '#666862',
    border: 'rgba(23,25,23,.14)',
    accent: '#171917',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'light',
    vars: { bg: '--ag-bg', text: '--ag-fg', muted: '--ag-muted', border: '--ag-line' },
  },
  exhibition: {
    root: '.artist-exhibition',
    bg: '#eeeee9',
    surface: '#eeeee9',
    text: '#191817',
    muted: '#6a6660',
    border: 'rgba(25,24,23,.16)',
    accent: '#191817',
    fontDisplay: A_SERIF,
    fontBody: A_SERIF,
    fontMono: A_MONO,
    scheme: 'light',
    vars: { bg: '--ex-paper', text: '--ex-ink', muted: '--ex-mute', border: '--ex-line' },
  },
  contact: {
    root: '.artist-contact',
    bg: '#12110f',
    surface: '#12110f',
    text: '#f2efe8',
    muted: '#9a948a',
    border: 'rgba(242,239,232,.16)',
    accent: '#d8ff3e',
    fontDisplay: A_SERIF,
    fontBody: A_MONO,
    fontMono: A_MONO,
    scheme: 'dark',
    vars: {
      bg: '--cs-bg',
      text: '--cs-ink',
      muted: '--cs-mute',
      border: '--cs-line',
      accent: '--cs-accent',
    },
  },
  index: {
    root: '.artist-index',
    bg: '#f6f5f1',
    surface: '#f6f5f1',
    text: '#141412',
    muted: '#6b6862',
    border: 'rgba(20,20,18,.16)',
    accent: '#8a1c1c',
    fontDisplay: A_SERIF,
    fontBody: A_SERIF,
    fontMono: A_MONO,
    scheme: 'light',
    vars: {
      bg: '--ix-bg',
      text: '--ix-ink',
      muted: '--ix-mute',
      border: '--ix-line',
      accent: '--ix-mark',
    },
  },
  studio: {
    root: '.artist-studio',
    bg: '#efece4',
    surface: '#fbf9f3',
    text: '#1d1b17',
    muted: '#6d675c',
    border: 'rgba(29,27,23,.14)',
    accent: '#1d1b17',
    fontDisplay: A_SERIF,
    fontBody: A_SERIF,
    fontMono: A_MONO,
    scheme: 'light',
    vars: {
      bg: '--st-bg',
      text: '--st-ink',
      muted: '--st-mute',
      border: '--st-line',
      surface: '--st-card',
    },
  },
  scroll: {
    root: '.artist-scroll',
    bg: '#f7f5ef',
    surface: '#f7f5ef',
    text: '#191714',
    muted: '#6f6a5f',
    border: 'rgba(25,23,20,.14)',
    accent: '#a8461f',
    fontDisplay: A_SERIF,
    fontBody: A_SERIF,
    fontMono: A_MONO,
    scheme: 'light',
    vars: {
      bg: '--sc-bg',
      text: '--sc-ink',
      muted: '--sc-mute',
      border: '--sc-line',
      accent: '--sc-mark',
    },
  },
  poster: {
    root: '.artist-poster',
    bg: '#e8e4da',
    surface: '#e8e4da',
    text: '#121110',
    muted: '#5f5a51',
    border: 'rgba(18,17,16,.18)',
    accent: '#c8341f',
    fontDisplay: A_SERIF,
    fontBody: A_SERIF,
    fontMono: A_MONO,
    scheme: 'light',
    vars: {
      bg: '--po-bg',
      text: '--po-ink',
      muted: '--po-mute',
      border: '--po-line',
      accent: '--po-accent',
    },
  },
  album: {
    root: '.artist-album',
    bg: '#f6f1e7',
    surface: '#f6f1e7',
    text: '#2a2620',
    muted: '#6d675e',
    border: 'rgba(42,38,32,.16)',
    accent: '#2a2620',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'light',
    vars: { bg: '--al-bg', text: '--al-fg', muted: '--al-muted', border: '--al-line' },
  },
  darkroom: {
    root: '.artist-darkroom',
    bg: '#170c0c',
    surface: '#211312',
    text: '#f0e4d8',
    muted: '#b39a8a',
    border: 'rgba(240,228,216,.14)',
    accent: '#e8524a',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'dark',
    vars: {
      bg: '--dk-bg',
      text: '--dk-fg',
      muted: '--dk-muted',
      border: '--dk-line',
      accent: '--dk-red',
      surface: '--dk-panel',
    },
  },
  atelier: {
    root: '.artist-atelier',
    bg: '#0e2a3a',
    surface: '#0e2a3a',
    text: '#e6f0f6',
    muted: '#9db8c6',
    border: 'rgba(226,240,248,.22)',
    accent: '#ffd166',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'dark',
    vars: {
      bg: '--at-bg',
      text: '--at-fg',
      muted: '--at-muted',
      border: '--at-line',
      accent: '--at-accent',
    },
  },
  vitrine: {
    root: '.artist-vitrine',
    bg: '#faf6ef',
    surface: '#ffffff',
    text: '#20242c',
    muted: '#6b7078',
    border: 'rgba(32,36,44,.15)',
    accent: '#20242c',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'light',
    vars: {
      bg: '--vt-bg',
      text: '--vt-fg',
      muted: '--vt-muted',
      border: '--vt-line',
      accent: '--vt-accent',
    },
  },
  card: {
    root: '.artist-card',
    bg: '#f4f2ec',
    surface: '#f4f2ec',
    text: '#1c1e22',
    muted: '#5f6368',
    border: 'rgba(28,30,34,.16)',
    accent: '#1c1e22',
    fontDisplay: A_SERIF,
    fontBody: A_SANS,
    fontMono: A_MONO,
    scheme: 'light',
    vars: { bg: '--cd-bg', text: '--cd-fg', muted: '--cd-muted', border: '--cd-line' },
  },
  rubbing: {
    root: '.artist-rubbing',
    bg: '#161311',
    surface: '#161311',
    text: '#ece4d2',
    muted: '#9c917c',
    border: 'rgba(236,228,210,.16)',
    accent: '#b3402e',
    fontDisplay: A_SERIF,
    fontBody: A_SONG,
    fontMono: A_MONO,
    scheme: 'dark',
    vars: {
      bg: '--rb-bg',
      text: '--rb-fg',
      muted: '--rb-muted',
      border: '--rb-line',
      accent: '--rb-cinnabar',
    },
  },
}

/** 解析出带强调色的 token 组：强调色由调用方传入（主题色 / 版式默认色） */
function resolve(spec: TemplateTokenSpec, accent: string, displayStack = ''): DesignTokens {
  return {
    bg: spec.bg,
    surface: spec.surface,
    text: spec.text,
    muted: spec.muted,
    border: spec.border,
    accent: accent || spec.accent || spec.text,
    fontDisplay: displayStack || spec.fontDisplay,
    fontBody: spec.fontBody,
    fontMono: spec.fontMono,
    scheme: spec.scheme,
  }
}

export function devDesignTokens(
  template: TemplateName,
  accent: string,
  fontDisplay?: DisplayFontId
): DesignTokens {
  return resolve(DEV_TOKENS[template], accent, fontStack(fontDisplay))
}

export function artistDesignTokens(
  template: ArtistTemplateName,
  accent?: string,
  fontDisplay?: DisplayFontId
): DesignTokens {
  return resolve(
    ARTIST_TOKENS[template],
    accent ?? ARTIST_TOKENS[template].accent,
    fontStack(fontDisplay)
  )
}

/**
 * 生成 bridge 覆盖段。同一选择器、后声明者胜，因此必须排在版式 CSS 之后。
 * 每个值都带字面量兜底：万一 token 段被剥离（例如单独取片段），渲染仍然成立。
 */
function bridgeOf(spec: TemplateTokenSpec, extra: string[] = []): string {
  const pairs: string[] = []
  const push = (token: string, cssVar: string | undefined) => {
    if (!cssVar) return
    pairs.push(`${cssVar}:var(${token},${fallbackOf(spec, token)})`)
  }
  push('--color-bg', spec.vars.bg)
  push('--color-surface', spec.vars.surface)
  push('--color-text', spec.vars.text)
  push('--color-text-secondary', spec.vars.muted)
  push('--color-border', spec.vars.border)
  // 强调色刻意不 bridge：艺术版式的强调色是各自的「设计观点」
  // （印样的荧光绿、海报的朱红、暗房的红灯），用主题色覆盖会把版式的声音抹平。
  // 开发版式的 --sp 本身就是主题色，由调用方通过 extra 单独接入。
  return `${spec.root}{${[...pairs, ...extra].join(';')}}`
}

function fallbackOf(spec: TemplateTokenSpec, token: string): string {
  switch (token) {
    case '--color-bg':
      return spec.bg
    case '--color-surface':
      return spec.surface
    case '--color-text':
      return spec.text
    case '--color-text-secondary':
      return spec.muted
    default:
      return spec.border
  }
}

export function devTokenBridge(template: TemplateName, accent: string): string {
  // 开发版式的强调色变量统一是 --sp（由 themeVars 写入），这里再压一次接上 token
  return bridgeOf(DEV_TOKENS[template], [`--sp:var(--color-accent,${accent})`])
}

export function artistTokenBridge(template: ArtistTemplateName): string {
  return bridgeOf(ARTIST_TOKENS[template])
}

/**
 * 拼装完整文档的样式：token 段在前（可被版式覆盖），bridge 在后（覆盖版式字面量）。
 * 预览片段不调用本函数——`:root` 注入工具页会污染工具自身样式。
 */
export function withDesignTokens(css: string, tokens: DesignTokens, bridge: string): string {
  return `${designTokenCSS(tokens)}\n${css}\n${bridge}`
}
