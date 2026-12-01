import { useEffect, useState } from 'react'
import { EXHIBIT_MAP } from '../data/exhibits'
import { HALL_LAYOUTS } from '../data/halls'
import { useExperience } from '../state/ExperienceContext'

/**
 * 展品详情面板
 * ------------------------------------------------------------
 * 结构：展区标签 + 名称 + 年代 → 示意图（4:3 等比裁切、圆角、带"示意图"角标）
 *      → 分正文 → 参数表 → 外部链接 → 操作按钮
 * 示意图从 public/exhibits/ 读取，路径经 vite BASE_URL 拼接以兼容子路径部署；
 * 加载失败时自动回退为原占位框，不会出现裂图。
 */
export function ExhibitPanel() {
  const { activeExhibitId, closeExhibit, requestLock } = useExperience()
  const exhibit = activeExhibitId ? EXHIBIT_MAP[activeExhibitId] : null
  /** 记录加载失败的展品 id，切换展品时自然失效 */
  const [failedImageId, setFailedImageId] = useState<string | null>(null)

  // 面板打开时支持 ESC 关闭
  useEffect(() => {
    if (!exhibit) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeExhibit()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [exhibit, closeExhibit])

  if (!exhibit) return null

  const layout = HALL_LAYOUTS[exhibit.hall]
  const zone = layout.zones.find((z) => z.id === exhibit.zone)
  // 兼容 vite base（默认 '/'）：把 public 下的绝对路径拼到 BASE_URL 之后
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
  const imageSrc = `${base}/${exhibit.image.replace(/^\//, '')}`
  const imageFailed = failedImageId === exhibit.id

  return (
    <div className="panel-mask ui-interactive" onClick={closeExhibit} role="presentation">
      <section
        className="panel"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`${exhibit.name} 详情`}
      >
        <header className="panel__head">
          <div className="panel__crumbs">
            <span className="panel__zone" style={{ borderColor: zone?.accent }}>
              {layout.name} · {exhibit.zone} 区 · {zone?.name.replace(/^第.展区 · /, '')}
            </span>
            <span className="panel__period">{zone?.period}</span>
          </div>
          <h2 className="panel__title">{exhibit.name}</h2>
          <p className="panel__subtitle">{exhibit.subtitle}</p>
          <button type="button" className="panel__close" onClick={closeExhibit} aria-label="关闭详情">
            ×
          </button>
        </header>

        <div className="panel__body">
          {/* 示意图：真实图片 4:3 等比裁切；加载失败回退占位框 */}
          <figure className={imageFailed ? 'img-placeholder' : 'img-figure'}>
            {imageFailed ? (
              <>
                <div className="img-placeholder__frame">
                  <span className="img-placeholder__icon">▣</span>
                  <span className="img-placeholder__text">{exhibit.imagePlaceholder}</span>
                  <span className="img-placeholder__badge">示意</span>
                </div>
                <figcaption>示意图暂不可用：请确认 <code>public/exhibits/{exhibit.id}.jpg</code> 存在。</figcaption>
              </>
            ) : (
              <>
                <div className="img-figure__frame">
                  <img
                    src={imageSrc}
                    alt={exhibit.imageAlt}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onError={() => setFailedImageId(exhibit.id)}
                  />
                  <span className="img-figure__badge">{exhibit.imageBadge ?? '示意图'}</span>
                </div>
                <figcaption>{exhibit.imageAlt}</figcaption>
              </>
            )}
          </figure>

          {/* 正文 */}
          <div className="panel__text">
            {exhibit.description.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {/* 参数表 */}
          <div className="panel__specs">
            <div className="panel__specs-title">技术参数（示意）</div>
            <table>
              <tbody>
                {exhibit.specs.map((spec) => (
                  <tr key={spec.label}>
                    <th scope="row">{spec.label}</th>
                    <td>{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 外部链接字段 */}
          <div className="panel__link">
            <span className="panel__link-label">外部资源链接</span>
            {exhibit.externalLink ? (
              <a href={exhibit.externalLink} target="_blank" rel="noreferrer" className="btn btn--link">
                打开参考资料 ↗
              </a>
            ) : (
              <span className="panel__link-empty">
                未配置（可在 <code>src/data/exhibits.ts</code> 的 <code>externalLink</code> 字段填入）
              </span>
            )}
          </div>
        </div>

        <footer className="panel__foot">
          <span className="panel__tip">本页内容为教学示意图文，参数为量级示意，非实测数据</span>
          <div className="panel__actions">
            <button type="button" className="btn" onClick={closeExhibit}>
              关闭
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                closeExhibit()
                requestLock()
              }}
            >
              继续参观
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
