/**
 * 设计 token 层（规范 9.2）守门测试。
 * 断言三件事：
 *   1. 26 套版式的「完整导出」都带 `:root` 与规范命名的 token；
 *   2. bridge 把版式私有变量接到 token 上，且带字面量兜底（片段单独渲染也不会崩）；
 *   3. 预览片段里不得出现 `:root`——否则会污染工具页自身样式。
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { generateSiteHTML, renderSiteFragment } from '../lib/generators/html-generator'
import {
  generateArtistSiteHTML,
  renderArtistFragment,
} from '../lib/generators/artist/html-generator'
import { DEV_TOKENS, ARTIST_TOKENS } from '../lib/generators/tokens'
import { TEMPLATES } from '../lib/templates'
import { ARTIST_TEMPLATES } from '../lib/artist/artist-templates'
import { createSampleData } from '../lib/sample-data'
import { createGallerySampleData } from '../lib/artist/sample-gallery'
import { siteDataSchema } from '../lib/validators/site-schema'

/** 规范 9.2 必须出现的 token（缺任何一个，工程师就拿不到「单一改点」） */
const REQUIRED_TOKENS = [
  '--color-bg',
  '--color-text',
  '--color-text-secondary',
  '--color-accent',
  '--color-accent-hover',
  '--color-border',
  '--font-display',
  '--font-body',
  '--font-mono',
  '--space-xs',
  '--space-xl',
  '--text-base',
  '--text-3xl',
  '--text-hero',
  '--radius-sm',
  '--ease-enter',
  '--duration-enter',
]

describe('设计 token：开发者十三套', () => {
  it('每套导出都含 :root 与全部必需 token', () => {
    const data = createSampleData()
    for (const meta of TEMPLATES) {
      const html = generateSiteHTML(data, meta.name)
      assert.ok(html.includes(':root{'), `${meta.name} 缺少 :root`)
      for (const token of REQUIRED_TOKENS) {
        assert.ok(html.includes(`${token}:`), `${meta.name} 缺少 ${token}`)
      }
    }
  })

  it('每套导出都含把私有变量接到 token 上的 bridge', () => {
    const data = createSampleData()
    for (const meta of TEMPLATES) {
      const html = generateSiteHTML(data, meta.name)
      const spec = DEV_TOKENS[meta.name]
      assert.ok(html.includes(`${spec.root}{`), `${meta.name} 缺少 bridge 选择器`)
      assert.ok(html.includes('--bg:var(--color-bg,'), `${meta.name} 的 --bg 未接入 token`)
      assert.ok(html.includes('--fg:var(--color-text,'), `${meta.name} 的 --fg 未接入 token`)
      // bridge 必须排在版式 CSS 之后，否则字面量会把它压回去
      assert.ok(
        html.lastIndexOf(`${spec.root}{`) > html.indexOf(':root{'),
        `${meta.name} 的 bridge 顺序不对`
      )
    }
  })

  it('用户主题色写进 --color-accent', () => {
    const data = { ...createSampleData(), theme: { primaryColor: '#ff0000' } }
    const html = generateSiteHTML(data, 'minimal')
    assert.ok(html.includes('--color-accent:#ff0000'), '主题色未进入 token')
    assert.ok(html.includes('--sp:var(--color-accent,'), ' --sp 未接入 token')
  })

  it('预览片段不含 :root（避免污染工具页）', () => {
    const { css } = renderSiteFragment(createSampleData(), 'minimal')
    assert.ok(!css.includes(':root{'), '片段里出现了 :root')
  })
})

describe('设计 token：艺术十三套', () => {
  it('每套导出都含 :root 与全部必需 token', () => {
    const data = createGallerySampleData()
    for (const meta of ARTIST_TEMPLATES) {
      const html = generateArtistSiteHTML(data, meta.name)
      assert.ok(html.includes(':root{'), `${meta.name} 缺少 :root`)
      for (const token of REQUIRED_TOKENS) {
        assert.ok(html.includes(`${token}:`), `${meta.name} 缺少 ${token}`)
      }
    }
  })

  it('每套导出都含把私有变量接到 token 上的 bridge', () => {
    const data = createGallerySampleData()
    for (const meta of ARTIST_TEMPLATES) {
      const html = generateArtistSiteHTML(data, meta.name)
      const spec = ARTIST_TOKENS[meta.name]
      assert.ok(html.includes(`${spec.root}{`), `${meta.name} 缺少 bridge 选择器`)
      assert.ok(
        html.includes(`${spec.vars.bg}:var(--color-bg,`),
        `${meta.name} 的底色变量未接入 token`
      )
      assert.ok(
        html.includes(`${spec.vars.text}:var(--color-text,`),
        `${meta.name} 的正文色变量未接入 token`
      )
    }
  })

  it('预览片段不含 :root（避免污染工具页）', () => {
    const { css } = renderArtistFragment(createGallerySampleData(), 'darkroom')
    assert.ok(!css.includes(':root{'), '片段里出现了 :root')
  })

  it('深色版式声明 color-scheme:dark，浅色声明 light', () => {
    const data = createGallerySampleData()
    const dark = generateArtistSiteHTML(data, 'darkroom')
    const light = generateArtistSiteHTML(data, 'gallery')
    assert.ok(dark.includes('color-scheme:dark'), '深色版式未声明 color-scheme')
    assert.ok(light.includes('color-scheme:light'), '浅色版式未声明 color-scheme')
  })

  it('字体全部走 token：标题不硬编码 Georgia，正文不硬编码系统族', () => {
    const data = createGallerySampleData()
    for (const meta of ARTIST_TEMPLATES) {
      const html = generateArtistSiteHTML(data, meta.name)
      assert.ok(!html.includes('font-family:Georgia,serif'), `${meta.name} 标题仍硬编码 Georgia`)
      // contact 的正文本来就是等宽体，所以正文槽要么是 --font-body、要么是 --font-mono
      assert.ok(/var\(--font-(body|mono)/.test(html), `${meta.name} 正文未接入字体 token`)
      assert.ok(!/font-family:\s*ui-sans-serif/.test(html), `${meta.name} 仍用通用无衬线族作主字体`)
      assert.ok(!/font-family:\s*system-ui/.test(html), `${meta.name} 仍用 system-ui 作主字体`)
    }
  })
})

describe('标题字体档位', () => {
  it('选中字族后同时写入 --fd 与 --font-display', () => {
    const dev = generateSiteHTML(
      { ...createSampleData(), theme: { primaryColor: '#7c6cff', fontDisplay: 'kai' } },
      'minimal'
    )
    assert.ok(dev.includes('.site-minimal{--fd:' + '"Kaiti SC"'), '开发版式未写入 --fd')
    assert.ok(dev.includes('--font-display:' + '"Kaiti SC"'), '未写入 --font-display')

    const base = createGallerySampleData()
    const art = generateArtistSiteHTML(
      { ...base, theme: { ...base.theme, fontDisplay: 'song' } },
      'gallery'
    )
    assert.ok(art.includes('.artist-gallery{--fd:' + '"Songti SC"'), '艺术版式未写入覆盖规则')
  })

  it('auto 档不产生任何覆盖规则', () => {
    const dev = generateSiteHTML(createSampleData(), 'minimal')
    assert.equal((dev.match(/\.site-minimal\{--fd:/g) || []).length, 0)
    const art = generateArtistSiteHTML(createGallerySampleData(), 'gallery')
    assert.equal((art.match(/\.artist-gallery\{--fd:/g) || []).length, 0)
  })

  it('schema 接受合法档位、拒绝非法字族', () => {
    const base = createSampleData()
    assert.ok(
      siteDataSchema.safeParse({ ...base, theme: { ...base.theme, fontDisplay: 'kai' } }).success,
      '合法档位被拒'
    )
    assert.ok(
      !siteDataSchema.safeParse({ ...base, theme: { ...base.theme, fontDisplay: 'comic-sans' } })
        .success,
      '非法字族未被拒绝'
    )
  })
})
