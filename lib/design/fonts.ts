/**
 * 标题字体档位表（规范 4.1「字样墙」的数据层）。
 *
 * 只收录**具名字族**，且优先中文可用的系统字体：离线单文件是产品约束，
 * 不引 Webfont；用户能选的是「已装在机器上的字体」，导出后在没有该字体的机器上
 * 会按回退链落到相近字族（stack 末尾都带通用族兜底）。
 *
 * `auto` 是默认档：不覆盖 token，跟随所选版式自己的排印观点。
 */
import type { DisplayFontId, SiteTheme } from '@/types'

export interface FontChoice {
  id: DisplayFontId
  label: string
  /** 拉丁名 / 字族说明，样卡底部小字用 */
  en: string
  /** 点击后写入 --font-display 的字体栈；auto 为空串 */
  stack: string
  /** 样卡渲染用的字重，方便直接感受该字面的气质 */
  weight: number
  /** 适用层级：显示级 / 标题级 / 标签级 */
  level: string
  /** 2–3 个性格关键词（规范 4.1） */
  tags: string[]
}

export const FONT_CHOICES: FontChoice[] = [
  {
    id: 'auto',
    label: '随版式',
    en: 'Template default',
    stack: '',
    weight: 700,
    level: '按版式',
    tags: ['不干预'],
  },
  {
    id: 'serif-sc',
    label: '思源宋体',
    en: 'Source Han Serif SC',
    stack: `"Source Han Serif SC","Noto Serif SC","Songti SC","SimSun",serif`,
    weight: 900,
    level: '显示级',
    tags: ['典雅', '正式', '书卷'],
  },
  {
    id: 'song',
    label: '宋体',
    en: 'Songti SC',
    stack: `"Songti SC","STSong","SimSun",serif`,
    weight: 700,
    level: '显示级',
    tags: ['克制', '印刷'],
  },
  {
    id: 'kai',
    label: '楷体',
    en: 'Kaiti SC',
    stack: `"Kaiti SC","STKaiti","KaiTi","DFKai-SB",serif`,
    weight: 400,
    level: '显示级',
    tags: ['手写', '温度'],
  },
  {
    id: 'sans-cn',
    label: '思源黑体',
    en: 'Source Han Sans SC',
    stack: `"Source Han Sans SC","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`,
    weight: 700,
    level: '标题级',
    tags: ['现代', '中性'],
  },
  {
    id: 'mono',
    label: '等宽',
    en: 'Monospace',
    stack: `"JetBrains Mono","Cascadia Code",Consolas,ui-monospace,monospace`,
    weight: 700,
    level: '标签级',
    tags: ['精密', '技术'],
  },
  {
    id: 'georgia',
    label: 'Georgia',
    en: 'Georgia',
    stack: `Georgia,"Times New Roman",serif`,
    weight: 700,
    level: '显示级',
    tags: ['古典', '西文优先'],
  },
]

const STACK_BY_ID = new Map(FONT_CHOICES.map((c) => [c.id, c.stack]))

/** 取字体栈；auto / 非法值一律返回空串（= 不覆盖） */
export function fontStack(id: DisplayFontId | undefined): string {
  if (!id || id === 'auto') return ''
  return STACK_BY_ID.get(id) ?? ''
}

export function fontChoice(id: DisplayFontId | undefined): FontChoice {
  return FONT_CHOICES.find((c) => c.id === id) ?? FONT_CHOICES[0]
}

/**
 * 生成预览/导出都吃得到的两行覆盖：
 *   --fd          —— 开发版式（13 套）的标题变量
 *   --font-display—— 艺术版式（13 套）与 :root token 的标题变量
 * 返回空串表示「随版式」，不写任何覆盖。
 */
export function themeFontVars(theme: SiteTheme): string {
  const stack = fontStack(theme.fontDisplay)
  if (!stack) return ''
  return `--fd:${stack};--font-display:${stack};`
}
