import { HALL_LAYOUTS, PAVILION, getGateById } from '../data/halls'
import { useExperience } from '../state/ExperienceContext'

/** 顶部信息栏：项目名 + 当前展厅（含主题副标题） + 漫游状态 */
export function TopBar() {
  const { locked, hall, traveling } = useExperience()
  const layout = HALL_LAYOUTS[hall]

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="topbar__project">{PAVILION.title}</span>
        <span className="topbar__sub">{PAVILION.subtitle}</span>
      </div>

      <div className="topbar__hall">
        <span className="topbar__hall-label">当前展厅</span>
        <strong className="topbar__hall-name">{layout.name}</strong>
        <span className="topbar__hall-sub">{layout.subtitle}</span>
      </div>

      <div className={`topbar__status${locked || traveling ? ' is-live' : ''}`}>
        <span className="dot" />
        {traveling ? '时空穿梭中…' : locked ? '漫游中 · ESC 退出' : '点击画面进入漫游'}
      </div>
    </header>
  )
}

/** 时空门提示条：站在门前方触发范围内时展示（优先级高于展品提示） */
export function GateHint() {
  const { nearGateId, locked, traveling } = useExperience()
  const gate = getGateById(nearGateId)
  if (!gate || traveling) return null

  return (
    <div className={`gate-hint${locked ? ' is-ready' : ''}`}>
      <span className="gate-hint__ring" aria-hidden="true" />
      <div className="gate-hint__body">
        <strong className="gate-hint__name">{gate.name}</strong>
        <span className="gate-hint__tip">
          {locked ? gate.hint : '点击画面进入漫游后按 E 穿越'}
        </span>
      </div>
    </div>
  )
}
