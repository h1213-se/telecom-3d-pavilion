import { EXHIBIT_MAP } from '../data/exhibits'
import { HALL_LAYOUTS, getGateById } from '../data/halls'
import { useExperience } from '../state/ExperienceContext'

/**
 * 底部操作提示条
 * ------------------------------------------------------------
 * 常驻键位说明 + 情境提示，优先级：时空门 > 聚焦展品 > 通用提示。
 * 展厅名随所在展厅更新，避免玩家在组网厅里仍看到"演进厅"字样。
 */
export function BottomHint() {
  const { focusId, locked, hall, nearGateId, traveling } = useExperience()
  const focused = focusId ? EXHIBIT_MAP[focusId] : null
  const gate = getGateById(nearGateId)
  const layout = HALL_LAYOUTS[hall]

  let context = '点击画面开始漫游（默认第三人称）'
  if (traveling) {
    context = '时空穿梭中，控制已暂停…'
  } else if (gate) {
    // 返程 / 回环门用"返回"，前进门用"穿越"，与门上铭牌语义保持一致
    const verb = /返|回/.test(gate.name) ? '返回' : '穿越'
    context = locked ? gate.hint : `${gate.name}：点击画面后按 E ${verb}`
  } else if (focused) {
    context = `正在注视：${focused.name}${locked ? ' — 按 E 或左键查看详情' : ''}`
  } else if (locked) {
    context = '将视线对准展台即可交互，向北走到尽端可抵达时空门'
  }

  return (
    <footer className="bottom-bar">
      <div className="bottom-bar__keys">
        <kbd>W</kbd>
        <kbd>A</kbd>
        <kbd>S</kbd>
        <kbd>D</kbd>
        <span>移动</span>
        <span className="sep">·</span>
        <kbd>Shift</kbd>
        <span>加速</span>
        <span className="sep">·</span>
        <kbd>Space</kbd>
        <span>跳跃</span>
        <span className="sep">·</span>
        <span>鼠标 转视角</span>
        <span className="sep">·</span>
        <kbd>ESC</kbd>
        <span>退出锁定</span>
        <span className="sep">·</span>
        <kbd>E</kbd>
        <span>/ 左键 查看展品</span>
        <span className="sep">·</span>
        <kbd>E</kbd>
        <span>穿越时空门</span>
        <span className="sep">·</span>
        <kbd>V</kbd>
        <span>切换视角</span>
        <span className="sep">·</span>
        <kbd>M</kbd>
        <span>音乐开关</span>
        <span className="sep">·</span>
        <kbd>R</kbd>
        <span>回到本厅入口</span>
      </div>

      <div
        className={`bottom-bar__focus${focused || gate ? ' is-active' : ''}`}
        data-hall={hall}
      >
        <span className="bottom-bar__hall">{layout.name}</span>
        {context}
      </div>
    </footer>
  )
}
