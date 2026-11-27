import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { inlineArtistAssets as inlineArtistAssetsImpl } from '@/lib/artist/inline-assets'
import { createGallerySampleData } from '@/lib/artist/sample-gallery'
import {
  generateArtistSiteHTML,
  renderArtistFragment,
} from '@/lib/generators/artist/html-generator'

/** 用桩 fetch 跑内联：Node 里没有站点静态服务 */
async function inlineArtistAssetsWith(
  data: ReturnType<typeof createGallerySampleData>,
  fetchImpl: typeof fetch
) {
  const original = globalThis.fetch
  globalThis.fetch = fetchImpl as typeof fetch
  try {
    return await inlineArtistAssetsImpl(data)
  } finally {
    globalThis.fetch = original
  }
}

const ALL_ARTIST = [
  'gallery',
  'exhibition',
  'contact',
  'index',
  'studio',
  'scroll',
  'poster',
] as const

const snapshotDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__snapshots__')

describe('Gallery 真实渲染器', () => {
  it('输出与黄金快照一致', () => {
    const expected = readFileSync(path.join(snapshotDir, 'artist-gallery.html'), 'utf-8')
    assert.equal(generateArtistSiteHTML(createGallerySampleData()), expected)
  })

  it('重点作品优先，完整作品与联系信息出现', () => {
    const { body } = renderArtistFragment(createGallerySampleData(), 'gallery')
    assert.ok(body.indexOf('星月夜') < body.indexOf('向日葵'))
    assert.ok(body.includes('全部作品'))
    assert.ok(body.includes('vincent@example.com'))
    assert.ok(body.includes('/images/artworks/van-gogh/'), '作品封面应指向站内图片')
  })

  it('拒绝危险媒体 URL 与文本注入', () => {
    const data = createGallerySampleData()
    data.name = '<img src=x onerror=alert(1)>'
    data.artworks[0].cover = 'javascript:alert(1)'
    data.artworks[0].media = [{ id: 'bad', url: 'javascript:alert(1)' }]
    const html = generateArtistSiteHTML(data)
    assert.ok(!html.includes('<img src=x onerror=alert(1)>'))
    assert.ok(!html.includes('src="javascript:alert(1)"'))
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'))
  })

  it('无作品时不生成空展厅，无脚本且样式内联', () => {
    const data = { ...createGallerySampleData(), artworks: [] }
    const html = generateArtistSiteHTML(data)
    assert.ok(!html.includes('id="works"'))
    assert.ok(html.includes('关于') || html.includes('About the artist'))
    assert.ok(!html.includes('<script'))
    assert.ok(html.includes('<style>'))
  })

  it('导出内联图片 data URI 可渲染，其他 data 协议仍拒绝', () => {
    const data = createGallerySampleData()
    data.artworks[0].cover = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='
    data.artworks[1].cover = 'data:text/html;base64,PHNjcmlwdD4='
    const html = generateArtistSiteHTML(data)
    assert.ok(html.includes('src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4="'))
    assert.ok(!html.includes('src="data:text/html'))
  })

  it('渲染阶段引用站内图源，导出阶段由 inlineArtistAssets 内联为 data URI', async () => {
    const raw = generateArtistSiteHTML(createGallerySampleData())
    assert.ok(raw.includes('/images/artworks/van-gogh/'), '渲染产物应引用站内图片')
    assert.equal((raw.match(/<script/g) || []).length, 0, '不应包含 <script>')

    // 导出前内联：把站内路径转成 data URI（沙箱内没有 HTTP 服务，用桩替代 fetch）
    const data = createGallerySampleData()
    const stubbed = await inlineArtistAssetsWith(
      data,
      async () => new Response('IMG', { status: 200, headers: { 'content-type': 'image/jpeg' } })
    )
    const html = generateArtistSiteHTML(stubbed)
    assert.ok(!html.includes('/images/artworks'), '内联后不应残留站内路径')
    assert.ok(html.includes('data:'), '内联后应出现 data URI')
  })

  it('作品尺寸与展览履历进入产物，且导航出现展览入口', () => {
    const html = generateArtistSiteHTML(createGallerySampleData())
    assert.ok(html.includes('73.7 × 92.1 cm'), '作品尺寸应出现在产物中')
    assert.ok(html.includes('id="exhibitions"'), '应有展览区块')
    assert.ok(html.includes('个展') || html.includes('群展'), '应标注展览类型')
    assert.ok(html.includes('href="#exhibitions"'), '导航应指向展览区块')
  })

  it('展览版式：横向作品墙、可聚焦、展览履历与尺寸都在', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'exhibition')
    assert.ok(html.includes('class="ex-wall"'), '应有作品墙容器')
    assert.ok(html.includes('scroll-snap'), '作品墙应使用 scroll-snap')
    assert.ok(/tabindex="0"/.test(html), '作品墙应可聚焦（键盘左右切换）')
    assert.ok(html.includes('id="cv"'), '应有展览履历区块')
    assert.ok(html.includes('73.7 × 92.1 cm'), '尺寸应出现在展览版式')
    assert.equal((html.match(/<script/g) || []).length, 0, '展览版式同样零脚本')
    assert.ok(html.includes('/images/artworks/van-gogh/'), '展览版式引用站内图源（导出时内联）')
  })

  it('七套艺术版式共用同一份数据，各自产出不同结构', () => {
    const data = createGallerySampleData()
    const outputs = ALL_ARTIST.map((tpl) => generateArtistSiteHTML(data, tpl))
    assert.equal(new Set(outputs).size, ALL_ARTIST.length, '七套产物必须互不相同')
    for (const [index, tpl] of ALL_ARTIST.entries()) {
      const html = outputs[index]
      assert.ok(html.includes('site-root'), tpl + ' 应有 site-root 契约')
      assert.equal((html.match(/<script/g) || []).length, 0, tpl + ' 不应含脚本')
      assert.equal((html.match(/<script/g) || []).length, 0, tpl + ' 零脚本')
      assert.ok(html.includes('/images/artworks/van-gogh/'), tpl + ' 图片应指向站内图源')
    }
  })

  it('五套新模板各自的专属结构都在', () => {
    const data = createGallerySampleData()
    const expect = {
      contact: 'cs-strip',
      index: 'ix-list',
      studio: 'st-card',
      scroll: 'sc-axis',
      poster: 'po-wall',
    } as const
    for (const [tpl, marker] of Object.entries(expect)) {
      const html = generateArtistSiteHTML(data, tpl as (typeof ALL_ARTIST)[number])
      assert.ok(html.includes(marker), tpl + ' 缺少专属结构 ' + marker)
      assert.ok(html.includes('artist-' + tpl), tpl + ' 根类名应为 artist-' + tpl)
    }
  })

  it('索引版式：表头与数据同列，且不使用 table（details 不能放进 tbody）', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'index')
    assert.ok(html.includes('class="ix-colhead"'), '应有网格表头')
    assert.ok(html.includes('class="ix-row"'), '应有条目行')
    assert.ok(!html.includes('<table'), '不应使用 table：<details> 会被浏览器移出表格导致列错位')
    assert.ok(!html.includes('<tbody'), '不应出现 tbody')
    // 表头四项与行内四项同序
    const marker = '<div class="ix-colhead"'
    const head = html.slice(html.indexOf(marker), html.indexOf(marker) + 240)
    for (const label of ['编号', '作品', '系列', '年份'])
      assert.ok(head.includes(label), '表头应含 ' + label)
  })

  it('相册版式：双页对开、重点相框、系列章节与注记区都在', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'album')
    assert.ok(html.includes('al-spread'), '应有摊开的双页容器')
    assert.ok(html.includes('al-feature'), '重点作品应有白边相框')
    assert.ok(html.includes('al-stick'), '扉页应有胶带贴的小照片')
    assert.ok(html.includes('al-chapter'), '系列应按册页章节组织')
    assert.ok(html.includes('Photo Album · SiteCraft'), '页脚应标记为相册')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('暗房版式：冲印流水线——底片条、显影呼吸区、晾衣绳、批号贴纸', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'darkroom')
    assert.ok(html.includes('dk-film'), '① 应有底片段')
    assert.ok(html.includes('dk-bath'), '② 应有显影段')
    assert.ok(html.includes('dk-develop'), '② 显影段应有显影动画')
    assert.ok(html.includes('dk-line-rope'), '③ 应有晾衣绳')
    assert.ok(html.includes('dk-peg'), '③ 照片应上绳斜挂而非网格')
    assert.ok(html.includes('dk-note'), '④ 展历应是批号贴纸')
    assert.ok(html.includes('dk-desk') === false, '不应残留旧骨架类名')
    assert.ok(!html.includes('dk-zones') && !html.includes('dk-series'), '旧的系列网格应已删除')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('蓝图版式：图框散落叠放、尺寸标注线、规范图签栏表格', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'atelier')
    assert.ok(html.includes('at-sheet-frame'), '应有外图框（对分标记的图纸）')
    assert.ok(html.includes('at-desk-grid'), '应有散落图版桌')
    assert.ok(html.includes('at-plate--top'), '重点作品应是桌面最上层')
    assert.ok(html.includes('at-dim'), '应有真实尺寸标注线')
    assert.ok(html.includes('at-sign-table'), '展历应是规范图签栏表格')
    assert.ok(html.includes('at-title-block'), '应有图纸标题栏')
    assert.ok(!html.includes('at-zones') && !html.includes('at-zone-head'), '旧的图号分区应已删除')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('拓片版式：连续长卷——去卡片化、文图交替、卷尾竖排题跋、宋体直接显形', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'rubbing')
    assert.ok(html.includes('rb-scroll'), '应有连续长卷容器')
    assert.ok(html.includes('rb-section'), '应有文图交替的卷读单元')
    assert.ok(html.includes('rb-colophon-side'), '应有竖排文字侧栏')
    assert.ok(html.includes('rb-end-vert'), '展历应是卷尾竖排题跋')
    assert.ok(html.includes('rb-opening'), '卷首应有直接显形的题名段')
    assert.ok(
      html.includes('Stone Rubbing · SiteCraft') || html.includes('Inked on one scroll'),
      '页脚应标记为拓片'
    )
    assert.ok(
      !html.includes('rb-stones') && !html.includes('rb-stone-head'),
      '旧的碑石分区应已删除'
    )
    assert.ok(!html.includes('rb-rise'), '拓片不应有 rise 入场动画——拓印是直接显形')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('橱窗版式：招牌灯箱、搁板陈列、价签与玻璃反光都在', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'vitrine')
    assert.ok(html.includes('vt-signboard'), '应有招牌灯箱')
    assert.ok(html.includes('vt-shelf'), '系列应按搁板陈列')
    assert.ok(html.includes('vt-tag'), '作品应有价签')
    assert.ok(html.includes('vt-glass-col'), '应有玻璃反光栏')
    assert.ok(html.includes('Vitrine · SiteCraft'), '页脚应标记为橱窗')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('名片版式：名片本体、竖排联系、折叠作品与展历都在', () => {
    const html = generateArtistSiteHTML(createGallerySampleData(), 'card')
    assert.ok(html.includes('cd-card'), '应有名片本体')
    assert.ok(html.includes('cd-contact'), '应有竖排联系方式')
    assert.ok(html.includes('cd-back'), '应有名片背面的折叠区')
    assert.ok(html.includes('<details'), '背面折叠应使用原生 details')
    assert.ok(html.includes('Card · SiteCraft'), '页脚应标记为名片')
    assert.ok(!html.includes('<script'), '零脚本')
  })

  it('合作区块：有内容才渲染，接单状态可切换，邮件带主题', () => {
    // 示例人物是已故画家，默认不接单：只保留「收藏说明」一行
    const sample = createGallerySampleData()
    const sampleHtml = generateArtistSiteHTML(sample, 'gallery')
    assert.ok(sampleHtml.includes('id="commissions"'), '示例应有合作区块（含收藏说明）')
    assert.ok(sampleHtml.includes('暂不接单'), '示例默认应显示暂不接单')

    // 正向路径用构造数据：接单中 + 起价 + 邮件主题
    const data: typeof sample = {
      ...sample,
      commissions: {
        open: true,
        scope: '编辑插画、书籍封面',
        process: '邮件说明需求 → 三个工作日回报价',
        leadTime: '2027 春季',
        priceFrom: '单张 3,000 元起',
      },
    }
    for (const tpl of ['gallery', 'exhibition'] as const) {
      const html = generateArtistSiteHTML(data, tpl)
      assert.ok(html.includes('id="commissions"'), tpl + ' 应有合作区块')
      assert.ok(html.includes('接单中'), tpl + ' 应显示接单状态')
      assert.ok(html.includes('3,000'), tpl + ' 应显示起价')
      assert.ok(/subject=/.test(html), tpl + ' 邮件应带主题')
    }
    const closed = generateArtistSiteHTML(
      { ...data, commissions: { ...data.commissions, open: false } },
      'gallery'
    )
    assert.ok(closed.includes('暂不接单'), '关闭接单后应改为暂不接单')
    const empty = generateArtistSiteHTML(
      {
        ...data,
        commissions: { open: false, scope: '', process: '', leadTime: '', priceFrom: '' },
      },
      'gallery'
    )
    assert.ok(!empty.includes('id="commissions"'), '四项全空时不应渲染空区块')
  })
})
