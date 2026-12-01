import { useEffect, useRef } from 'react'
import { useExperience } from '../state/ExperienceContext'
import {
  TRAVEL_SWITCH_SEC,
  TRAVEL_TOTAL_SEC,
  clamp01,
  getTravelElapsed,
  lerp,
  smoothstep,
} from '../systems/travel'

/** 落地点后幕布淡出的固定时长（秒）：落地段露出的时间不随总时长拉伸 */
const VEIL_OUT_SEC = 0.6

/**
 * 时空穿梭画面层（DOM 叠加层）
 * ------------------------------------------------------------
 * 只在穿梭序列进行时渲染。所有图层的位移与透明度都由 systems/travel 的
 * 单调时钟（getTravelElapsed）逐帧换算后写进 style，而不是交给 CSS keyframes：
 *  • 与 3D 相机共用同一条时间轴，掉帧时画面层与镜头不会错位
 *  • 只改 transform / opacity，交给合成层处理，不触发布局与重绘
 *  • 首帧由内联样式强制 opacity: 0，再有控制地淡入，杜绝"先亮一下"的闪屏
 *
 * 图层：
 *  • tunnel  锥形光带，随进度放大并缓慢旋转（高速前进感）
 *  • streaks 星点拉线，缩放拉伸形成透视位移
 *  • core    中心亮核，穿过门心时最亮
 *  • flash   切换展厅瞬间的一次柔白光晕，用来遮住换厅，幅度克制
 *  • caption 文案，进入隧道后淡入、落地前淡出
 */
export function TravelOverlay() {
  const { traveling } = useExperience()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const tunnelRef = useRef<HTMLDivElement | null>(null)
  const streaksRef = useRef<HTMLDivElement | null>(null)
  const coreRef = useRef<HTMLDivElement | null>(null)
  const flashRef = useRef<HTMLDivElement | null>(null)
  const captionRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!traveling) return
    let raf = 0

    const paint = () => {
      const root = rootRef.current
      if (!root) {
        // 组件已卸载，停止循环
        return
      }
      const t = Math.min(getTravelElapsed(), TRAVEL_TOTAL_SEC)

      // ---- 总幕布：0 → 1.25s 渐浓（二次曲线，起手轻），1.25 → 2.05s 全遮，随后淡出 ----
      // 淡出用固定 0.6s（2.05 → 2.65s），不随总时长拉伸：
      // 落地段已经拉长到 1.2s，幕布若跟着拉长会把"向前滑行站定"整段糊住，
      // 提前让画面透亮，站定的减速手感才看得见。
      const veilIn = Math.pow(clamp01(t / 1.25), 2)
      const veilOut = smoothstep(clamp01((t - 2.05) / VEIL_OUT_SEC))
      const veil = t < 1.25 ? veilIn : t < 2.05 ? 1 : 1 - veilOut

      root.style.opacity = veil.toFixed(3)

      // ---- 隧道：随进度放大并旋转 ----
      const tunnelGrow = smoothstep(clamp01((t - 0.1) / 2.2))
      const tunnelScale = lerp(0.45, 2.75, tunnelGrow)
      const rotate = lerp(8, 70, clamp01(t / TRAVEL_TOTAL_SEC))
      const tunnel = tunnelRef.current
      if (tunnel) {
        tunnel.style.opacity = (veil * 0.92).toFixed(3)
        tunnel.style.transform = `scale(${tunnelScale.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`
      }

      // ---- 星点拉线：缩放速度略快于隧道，形成层差 ----
      const streaks = streaksRef.current
      if (streaks) {
        const grow = smoothstep(clamp01((t - 0.18) / 2.1))
        const scale = lerp(0.4, 3.0, grow)
        const pulse = Math.sin(Math.PI * clamp01(t / 2.2))
        streaks.style.opacity = (veil * lerp(0.12, 0.5, pulse)).toFixed(3)
        streaks.style.transform = `scale(${scale.toFixed(3)}) rotate(${(-rotateHalf(t)).toFixed(2)}deg)`
      }

      // ---- 中心亮核：穿门瞬间最盛，落地段收敛消失 ----
      const core = coreRef.current
      if (core) {
        const nearCore = 1 - clamp01(Math.abs(t - 1.1) / 1.1)
        const scale = lerp(0.35, 1.5, smoothstep(nearCore))
        const coreFade = t < 2.0 ? 1 : 1 - smoothstep(clamp01((t - 2.0) / 0.7))
        core.style.opacity = (veil * coreFade * lerp(0.35, 1, nearCore)).toFixed(3)
        core.style.transform = `scale(${scale.toFixed(3)})`
      }

      // ---- 换厅柔白光晕：以切换时刻为中心的窄高斯包络 ----
      const flash = flashRef.current
      if (flash) {
        const d = (t - TRAVEL_SWITCH_SEC) / 0.1
        const bloom = Math.exp(-0.5 * d * d) * 0.5
        flash.style.opacity = bloom.toFixed(3)
      }

      // ---- 文案：1.0s 淡入，2.05s 起淡出 ----
      const caption = captionRef.current
      if (caption) {
        const capIn = smoothstep(clamp01((t - 1.0) / 0.35))
        const capOut = smoothstep(clamp01((t - 2.05) / 0.55))
        const capOpacity = capIn * (1 - capOut)
        caption.style.opacity = capOpacity.toFixed(3)
        caption.style.transform = `translate(-50%, ${((1 - capIn) * 8).toFixed(2)}px)`
      }

      raf = requestAnimationFrame(paint)
    }

    paint()
    return () => {
      if (raf) cancelAnimationFrame(raf)
    }
  }, [traveling])

  if (!traveling) return null

  return (
    <div className="travel-overlay" aria-hidden="true" ref={rootRef} style={{ opacity: 0 }}>
      <div className="travel-overlay__tunnel" ref={tunnelRef} />
      <div className="travel-overlay__streaks" ref={streaksRef} />
      <div className="travel-overlay__core" ref={coreRef} />
      <div className="travel-overlay__flash" ref={flashRef} />
      <div className="travel-overlay__caption" ref={captionRef}>
        正在穿越时空隧道…
      </div>
    </div>
  )
}

/** 拉线层相对隧道层的反向旋转量，避免两层完全同向而显得平板 */
function rotateHalf(t: number): number {
  return lerp(-14, -40, clamp01(t / TRAVEL_TOTAL_SEC))
}
