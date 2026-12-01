import { useEffect } from 'react'
import { useExperience } from '../state/ExperienceContext'
import { MOUSE_SENSITIVITY } from '../systems/settings'
import { GATE_TRIGGER_RADIUS, TRAVEL_TOTAL_MS } from '../data/halls'

/** 操作说明弹层 */
export function HelpModal() {
  const { helpOpen, setHelpOpen } = useExperience()

  useEffect(() => {
    if (!helpOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHelpOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [helpOpen, setHelpOpen])

  if (!helpOpen) return null

  return (
    <div className="panel-mask ui-interactive" onClick={() => setHelpOpen(false)} role="presentation">
      <section className="panel panel--help" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="panel__head">
          <h2 className="panel__title">操作说明</h2>
          <p className="panel__subtitle">第一 / 第三人称漫游 · 四展厅闭环穿梭</p>
          <button
            type="button"
            className="panel__close"
            onClick={() => setHelpOpen(false)}
            aria-label="关闭操作说明"
          >
            ×
          </button>
        </header>

        <div className="panel__body">
          <table className="help-table">
            <tbody>
              <tr>
                <th>W / A / S / D</th>
                <td>前 / 左 / 后 / 右 移动（也支持方向键）</td>
              </tr>
              <tr>
                <th>Shift</th>
                <td>按住加速移动</td>
              </tr>
              <tr>
                <th>空格</th>
                <td>跳跃（按一次起跳；落地后可再次跳跃）</td>
              </tr>
              <tr>
                <th>鼠标</th>
                <td>
                  转动视角（点击画面后锁定鼠标）；转向灵敏度已下调至{' '}
                  <b>{MOUSE_SENSITIVITY}</b> 弧度/像素（约为原来的 45%），可在
                  src/systems/settings.ts 的 MOUSE_SENSITIVITY 继续调整
                </td>
              </tr>
              <tr>
                <th>鼠标左键</th>
                <td>锁定状态下对准展品时，打开该展品详情面板</td>
              </tr>
              <tr>
                <th>E</th>
                <td>
                  锁定状态下：对准展品 → 打开详情面板；站在时空门前 → 触发穿梭（时空门优先，展品次之）
                </td>
              </tr>
              <tr>
                <th>ESC</th>
                <td>退出鼠标锁定 / 关闭当前面板</td>
              </tr>
              <tr>
                <th>V</th>
                <td>在第一人称 / 第三人称之间切换（默认第三人称，可见角色模型；穿梭后保持原视角模式）</td>
              </tr>
              <tr>
                <th>M</th>
                <td>背景音乐开关（与右上角工具栏的音乐按钮等效，静音状态本次会话内保持）</td>
              </tr>
              <tr>
                <th>R</th>
                <td>重置到<b>当前所在展厅</b>的入口起点（不会跨厅跳转）</td>
              </tr>
            </tbody>
          </table>

          <div className="help-note">
            <p><b>四展厅与时空门（闭环）</b></p>
            <p>
              · 目前已建成四个展厅：<b>演进厅</b>（入口 → A 区传统通信 → B 区数字与移动通信 → C 区智能通信）、
              <b>组网厅</b>（入口 → N1 骨干网 → N2 城域网 → N3 接入网）、
              <b>应用厅</b>（入口 → Y1 工业互联网与智能制造 → Y2 智慧城市与车联网 → Y3 民生通信）、
              <b>未来厅</b>（入口 → F1 空天地一体化 → F2 算力网络与 AI 原生 → F3 沉浸式全息通信）。
            </p>
            <p>
              · 四厅之间共有 <b>8 扇门</b>，串成"演进 → 组网 → 应用 → 未来 → 演进"的时代闭环：
              演进厅 C 区尽端 → 组网厅（紫色门）、组网厅 N3 尽端 → 应用厅（玫红门）、
              应用厅 Y3 尽端 → 未来厅（冷青门）、未来厅 F3 尽端 → 演进厅（金色回环门）。
            </p>
            <p>
              · 每个展厅的<b>入口区</b>另有一扇<b>返程门</b>，回到上一厅入口：组网厅 → 演进厅、
              应用厅 → 组网厅、未来厅 → 应用厅；演进厅入口区的一扇门继续通向未来厅，保证任何位置都能原路退回。
              返程门与前进门分处展厅两端，间距不小于 4 米，提示文案会区分「按 E 穿越」与「按 E 返回」。
            </p>
            <p>
              · 走到门前 {GATE_TRIGGER_RADIUS} 米内且面朝门体，屏幕会提示按 E 触发；门只认正面，绕到背面不会误触发。
            </p>
            <p>
              · 按 E 后进入约 {(TRAVEL_TOTAL_MS / 1000).toFixed(1)} 秒穿梭序列：镜头被吸入门心 →
              高速光带与星点拉线隧道（伴随上行扫频音效、背景音乐切换为穿梭态）→ 落地于目标展厅入口，
              朝向自动对准该厅纵深；穿梭期间移动与视角输入被锁定，结束后恢复。
            </p>
            <p>
              · 也可以直接点击左侧展厅导航中的「演进厅 / 组网厅 / 应用厅 / 未来厅」按钮切换展厅，
              效果等同于从入口进入（无穿梭动画），四个展厅全部可点。
            </p>
            <p>
              · 底部信息栏、顶部标题、展区速览、参观动线与本帮助面板都会随当前展厅同步更新；
              按 R 只把视角重置回<b>当前展厅</b>的入口，不会跨厅跳转。
            </p>
            <p>· 所有展品与演示素材均为程序化几何体与示意内容，不代表真实设备尺寸与实测参数。</p>
            <p>· 若画面偏暗，属于展厅夜间展陈风格，可全屏观看以获得更完整的视野。</p>
            <p>· 第三人称下相机会跟随角色，靠近墙体或展台时自动拉近，避免镜头穿墙；第一人称下角色隐藏并保持原视线高度。</p>
            <p>· 背景音乐与穿梭音效均由 Web Audio API 实时合成（低频铺底 + 高频泛音 + 偶发信号音 / 扫频气流声），不含任何外部音频文件；首次点击画面进入漫游后开始播放。</p>
          </div>
        </div>

        <footer className="panel__foot">
          <span className="panel__tip">建议使用 Chrome / Edge 最新版</span>
          <div className="panel__actions">
            <button type="button" className="btn btn--primary" onClick={() => setHelpOpen(false)}>
              知道了
            </button>
          </div>
        </footer>
      </section>
    </div>
  )
}
