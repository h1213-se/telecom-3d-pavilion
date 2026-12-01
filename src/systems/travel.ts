/**
 * 时空穿梭时间轴与缓动函数（单一数据源）
 * ------------------------------------------------------------
 * 穿梭序列由 3D 相机（PlayerController）与 DOM 画面层（TravelOverlay）共同表现，
 * 两者必须严格同步；同时"基于时间的插值"要求所有动画都以同一条时间轴为准，
 * 而不是各自累加帧间隔（累加会随掉帧产生漂移与抖动）。
 *
 * 因此这里提供一个模块级单调时钟：
 *   startTravelClock()  在穿梭真正开始的那一帧重启时钟
 *   getTravelElapsed()  返回自开始以来的秒数（由 performance.now() 换算，与帧率无关）
 *   stopTravelClock()   结束登记
 *
 * 时间轴（秒）：
 *   0.00 — 0.90  吸入段：镜头从当前位置平滑吸向门心，视场角拉开
 *   0.90 — 2.00  隧道段：镜头贴在门心，展厅在此区间内静默切换（被画面层完全遮盖）
 *   2.00 — 3.20  落地段：穿出隧道口后向前滑行站定——纵向滑行、高度下沉、
 *                朝向回正、跟随距离拉伸四条通道错峰收敛（缓动与错峰区间见 PlayerController）
 *   合计 3.2 秒（1.2 秒的落地段比原先的 0.8 秒更宽松，末段减速站定不抢节奏）
 */

/** 穿梭总时长（秒） */
export const TRAVEL_TOTAL_SEC = 3.2
/** 吸入段结束时刻（秒）：镜头抵达门心 */
export const TRAVEL_SUCK_SEC = 0.9
/** 展厅切换时刻（秒）：此时画面层完全不透明，切换不可见 */
export const TRAVEL_SWITCH_SEC = 1.5
/** 隧道段结束、落地段开始（秒） */
export const TRAVEL_TUNNEL_END_SEC = 2.0

/** 落地段时长（秒）：由总时长与隧道段结束时刻推出，避免两处各写一份 */
export const TRAVEL_LANDING_SEC = TRAVEL_TOTAL_SEC - TRAVEL_TUNNEL_END_SEC

/** 穿梭总时长（毫秒），供帮助面板等 UI 展示 */
export const TRAVEL_TOTAL_MS = Math.round(TRAVEL_TOTAL_SEC * 1000)

/** 限制到 [0, 1] */
export function clamp01(value: number): number {
  if (value < 0) return 0
  if (value > 1) return 1
  return value
}

/** 线性插值 */
export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/**
 * 平滑阶跃 smoothstep：一阶导在两端为 0，用于视场角、透明度等不宜过冲的量
 * t²(3-2t)
 */
export function smoothstep(t: number): number {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

/**
 * 缓入缓出 smootherstep：二阶导在两端也为 0，加速度连续，
 * 用于镜头位移这类对"起手/落点是否突兀"最敏感的量：t³(6t²-15t+10)
 */
export function smootherstep(t: number): number {
  const x = clamp01(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

/** 把相对时间映射为区间内的归一化进度 */
export function phaseProgress(time: number, from: number, to: number): number {
  if (to <= from) return time >= to ? 1 : 0
  return clamp01((time - from) / (to - from))
}

/**
 * "站定"缓动：smoothstep 再套一层 smoothstep。
 * 前段起手更轻、末段 25% 只走很短的行程（实测末四分之一仅完成约 7%），
 * 用于落地段的跟随距离与高度收敛——先把速度收掉，再慢慢落稳，形成减速站定的手感。
 */
export function settleStep(t: number): number {
  return smoothstep(smoothstep(t))
}

/**
 * 最短弧插值：把角度差收敛到 (-π, π]，避免转身绕远路
 */
export function shortestAngleDelta(from: number, to: number): number {
  let delta = to - from
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2
  return delta
}

let travelStartedAt = 0
let travelClockRunning = false

/** 以当前时刻为起点重启穿梭时钟（在穿梭启动的那一帧调用） */
export function startTravelClock(nowMs?: number): void {
  const now =
    typeof nowMs === 'number' ? nowMs : typeof performance !== 'undefined' ? performance.now() : Date.now()
  travelStartedAt = now
  travelClockRunning = true
}

/** 结束穿梭时钟登记 */
export function stopTravelClock(): void {
  travelClockRunning = false
}

/** 自穿梭开始以来经过的秒数（未在穿梭中时返回 0） */
export function getTravelElapsed(): number {
  if (!travelClockRunning) return 0
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  return Math.max(0, (now - travelStartedAt) / 1000)
}

/** 时钟是否在运行 */
export function isTravelClockRunning(): boolean {
  return travelClockRunning
}
