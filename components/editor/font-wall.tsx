'use client'

/**
 * 字样墙（规范 4.1）：不用 `<select>`、不用下拉，直接用**真中文样句**排成的卡片墙。
 * 每张卡用该字体栈实际渲染，标注字重 / 适用层级 / 2–3 个性格关键词。
 *
 * 选择结果写入 `theme.fontDisplay`，生成器把它变成 `--fd`（开发版式）与
 * `--font-display`（艺术版式），预览与导出同时生效。
 */
import { Check } from 'lucide-react'
import { FONT_CHOICES } from '@/lib/design/fonts'
import { cn } from '@/lib/utils'
import type { DisplayFontId } from '@/types'

const SAMPLE = '把你自己，部署到全世界。'

export function FontWall({
  value,
  onChange,
}: {
  value?: DisplayFontId
  onChange: (id: DisplayFontId) => void
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {FONT_CHOICES.map((font) => {
        const active = (value ?? 'auto') === font.id
        return (
          <button
            key={font.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(font.id)}
            className={cn(
              'relative overflow-hidden rounded-lg border p-3 text-left transition-all',
              active
                ? 'border-primary bg-primary/10'
                : 'border-border bg-background hover:border-muted-foreground'
            )}
          >
            {active ? (
              <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-primary text-primary-foreground">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
            ) : null}
            <span
              className={cn(
                'block truncate text-lg leading-tight',
                font.id === 'auto' && 'italic text-muted-foreground'
              )}
              style={
                font.stack
                  ? { fontFamily: font.stack, fontWeight: font.weight }
                  : { fontWeight: font.weight }
              }
            >
              {font.id === 'auto' ? '随版式默认' : SAMPLE}
            </span>
            {/* 元信息拆成稳定的三行：中文名+层级 / 拉丁名 / 性格标签。
                此前用「·」分隔符 + flex-wrap，窄侧栏里分隔点会被甩到行尾变成孤儿点 */}
            <span className="mt-2 flex flex-wrap items-baseline gap-x-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-foreground">
                {font.label}
              </span>
              <span className="font-mono text-[10px] tracking-[0.12em] text-muted-foreground">
                {font.level}
              </span>
            </span>
            <span className="mt-0.5 block truncate font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {font.en}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {font.tags.join(' · ')}
            </span>
          </button>
        )
      })}
    </div>
  )
}
