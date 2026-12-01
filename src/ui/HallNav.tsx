import { HALLS, HALL_LAYOUTS, ROUTES, getHallGates } from '../data/halls'
import { getHallExhibits } from '../data/exhibits'
import { useExperience } from '../state/ExperienceContext'

/**
 * 侧边展厅导航
 * ------------------------------------------------------------
 * • 演进厅、组网厅、应用厅、未来厅均已建成，可直接点击切换（等价于从入口进入该展厅）
 * • 下半部分展示"当前展厅"的参观动线与展区速览，随展厅切换更新
 */
export function HallNav() {
  const { hall, requestHallSwitch } = useExperience()

  return (
    <nav className="hall-nav ui-interactive" aria-label="展厅导航">
      <div className="hall-nav__title">展厅导航</div>

      <ul className="hall-nav__list">
        {HALLS.map((item) => {
          const active = item.hall === hall && item.available
          return (
            <li key={item.id}>
              <button
                type="button"
                className={`hall-nav__item${active ? ' is-active' : ''}${
                  item.available ? '' : ' is-disabled'
                }`}
                disabled={!item.available}
                onClick={() => {
                  if (!item.available || !item.hall) return
                  if (item.hall === hall) return
                  requestHallSwitch(item.hall)
                }}
                title={
                  item.available ? `进入${item.name}` : `${item.name} 建设中，敬请期待`
                }
              >
                <span className="hall-nav__name">{item.name}</span>
                <span className="hall-nav__sub">{item.subtitle}</span>
                {!item.available && <span className="hall-nav__badge">建设中</span>}
                {active && <span className="hall-nav__badge hall-nav__badge--live">当前</span>}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="hall-nav__section">
        {HALL_LAYOUTS[hall].name}参观动线
      </div>
      <ol className="hall-nav__route">
        {ROUTES[hall].map((stop) => (
          <li key={stop.id}>
            <span className="hall-nav__route-id">{stop.id}</span>
            {stop.label}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** 展区速览：把当前展厅的展品按展区归类，帮助参观者建立整体印象 */
export function ZoneSummary() {
  const { hall } = useExperience()
  const layout = HALL_LAYOUTS[hall]
  const exhibits = getHallExhibits(hall)
  const gates = getHallGates(hall)

  return (
    <aside className="zone-summary ui-interactive">
      <header className="zone-summary__hall">
        <strong>{layout.name}</strong>
        <span>{layout.subtitle}</span>
      </header>
      {layout.zones.map((zone) => {
        const items = exhibits.filter((e) => e.zone === zone.id)
        return (
          <section key={zone.id} className="zone-summary__block">
            <header className="zone-summary__head">
              <span className="zone-summary__tag" style={{ borderColor: zone.accent }}>
                {zone.id} 区
              </span>
              <strong>{zone.name.replace(/^第.展区 · /, '')}</strong>
            </header>
            <div className="zone-summary__period">{zone.period}</div>
            <ul className="zone-summary__list">
              {items.map((item) => (
                <li key={item.id}>{item.name}</li>
              ))}
            </ul>
          </section>
        )
      })}
      <div className="zone-summary__note">
        本厅展品共 {exhibits.length} 件 · 时空门 {gates.length} 道 · 全部为程序化几何体示意模型
      </div>
    </aside>
  )
}
