/**
 * 艺术编辑器初始化回归测试（纯 store 层，不依赖浏览器与数据库）。
 * 覆盖两处历史 bug：
 * 1. 保存校验只认 gallery/exhibition，其余五套模板保存即被拒（schema 单一来源修复）；
 * 2. 从预览进入不清 siteId、new=1 把模板重置成 gallery，可能覆盖已保存站点。
 */
import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'
import { prisma } from '@/lib/prisma'
import { artistSaveSiteSchema } from '@/lib/validators/artist-schema'
import { ARTIST_TEMPLATES } from '@/lib/artist/artist-templates'
import { createGallerySampleData } from '@/lib/artist/sample-gallery'
import { saveArtistSite } from '@/lib/artist/artist-site-service'
import { useArtistEditorStore } from '@/lib/stores/artist-editor-store'

const USER_ID = 'local-user'

beforeEach(async () => {
  await prisma.site.deleteMany({})
  await prisma.user.upsert({
    where: { id: USER_ID },
    update: {},
    create: { id: USER_ID, email: 'init-test@example.com', name: '测试用户' },
  })
})

describe('艺术模板单一来源：七套模板全部可保存', () => {
  it('保存 schema 接受全部七套模板', () => {
    for (const template of ARTIST_TEMPLATES) {
      const parsed = artistSaveSiteSchema.safeParse({
        name: '回归作品集',
        template: template.name,
        content: createGallerySampleData(),
      })
      assert.ok(
        parsed.success,
        `${template.name} 应可保存：${parsed.success ? '' : parsed.error.issues[0]?.message}`
      )
    }
  })

  it('服务层逐一落库并按原模板读回', async () => {
    for (const template of ARTIST_TEMPLATES) {
      const saved = await saveArtistSite(USER_ID, {
        name: `站点·${template.label}`,
        template: template.name,
        content: createGallerySampleData(),
      })
      assert.equal(saved.template, template.name, `${template.name} 落库后模板应一致`)
    }
    assert.equal(
      (await prisma.site.count({ where: { userId: USER_ID } })).valueOf(),
      ARTIST_TEMPLATES.length
    )
  })
})

describe('编辑器初始化：新建意图绝不覆盖已保存站点', () => {
  it('startArtistSite 清空 siteId，所选模板生效', () => {
    useArtistEditorStore.setState({ siteId: 'old-site-id', template: 'scroll' })
    useArtistEditorStore.getState().startArtistSite({ template: 'poster', name: '测试' })
    const state = useArtistEditorStore.getState()
    assert.equal(state.siteId, null)
    assert.equal(state.template, 'poster')
    assert.equal(state.data.name, '测试')
  })

  it('loadArtistSite 优先级最高：加载后模板与内容来自记录本身', () => {
    useArtistEditorStore.getState().startArtistSite({ template: 'poster' })
    useArtistEditorStore.getState().loadArtistSite({
      id: 'record-1',
      name: '已保存的作品集',
      template: 'index',
      status: 'draft',
      content: createGallerySampleData(),
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })
    const state = useArtistEditorStore.getState()
    assert.equal(state.siteId, 'record-1')
    assert.equal(state.template, 'index')
    assert.equal(state.dirty, false)
  })

  it('newArtistSite 保留当前模板，不再重置为 gallery', () => {
    useArtistEditorStore.getState().startArtistSite({ template: 'studio' })
    useArtistEditorStore.getState().newArtistSite('新名字')
    assert.equal(useArtistEditorStore.getState().template, 'studio')
    assert.equal(useArtistEditorStore.getState().siteId, null)
  })
})
