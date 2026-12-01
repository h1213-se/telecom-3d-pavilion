import type { HallEntry, HallId, HallLayout, TimeGateConfig, Zone } from '../types'

/**
 * 展厅与展区配置
 * ------------------------------------------------------------
 * 说明：
 * 1. 四个展厅各自拥有一套独立坐标系（原点相同，但运行时只渲染当前展厅），
 *    因此展品坐标、碰撞边界、穿梭门落点都直接用该展厅的局部坐标书写。
 * 2. 演进厅（evolution）、组网厅（network）、应用厅（application）、未来厅（future）
 *    通过 timeGate 串成"演进 → 组网 → 应用 → 未来 → 演进"的闭环，每厅另有返程门。
 */

/** 项目基本信息（顶部信息栏使用） */
export const PAVILION = {
  title: '通信技术演进 3D 虚拟展厅',
  subtitle: 'TELE-COMMUNICATION EVOLUTION PAVILION',
}

/** 演进厅三个展区（第一展厅） */
const EVOLUTION_ZONES: Zone[] = [
  {
    id: 'A',
    name: '第一展区 · 传统通信时代',
    period: '1830s — 1940s',
    zRange: [12, 34],
    accent: '#d8a84c',
    summary: '电报、电话与明线载波',
  },
  {
    id: 'B',
    name: '第二展区 · 数字与移动通信时代',
    period: '1960s — 2000s',
    zRange: [-12, 12],
    accent: '#3fa9ff',
    summary: '程控交换、光纤与蜂窝移动',
  },
  {
    id: 'C',
    name: '第三展区 · 智能通信时代',
    period: '2010s — 至今',
    zRange: [-34, -12],
    accent: '#7a5fd0',
    summary: 'Massive MIMO、卫星与算网融合',
  },
]

/** 组网厅三个展区（第二展厅） */
const NETWORK_ZONES: Zone[] = [
  {
    id: 'N1',
    name: '第一展区 · 骨干网',
    period: '1970s — 至今',
    zRange: [8, 28],
    accent: '#26c6da',
    summary: '核心路由器与骨干光纤链路',
  },
  {
    id: 'N2',
    name: '第二展区 · 城域网',
    period: '1990s — 至今',
    zRange: [-10, 8],
    accent: '#3f9fe8',
    summary: '城域交换中心与协议分层',
  },
  {
    id: 'N3',
    name: '第三展区 · 接入网',
    period: '2000s — 至今',
    zRange: [-28, -10],
    accent: '#4f7fe0',
    summary: '移动接入基站与家庭光接入',
  },
]

/** 应用厅三个展区（第三展厅） */
const APPLICATION_ZONES: Zone[] = [
  {
    id: 'Y1',
    name: '第一展区 · 工业互联网与智能制造',
    period: '1890s — 至今',
    zRange: [10, 31],
    accent: '#e08b3c',
    summary: '工业以太网、TSN 与产线数字化',
  },
  {
    id: 'Y2',
    name: '第二展区 · 智慧城市与车联网',
    period: '2000s — 至今',
    zRange: [-10, 10],
    accent: '#35c08a',
    summary: '城市感知网、C-V2X 与智能交通',
  },
  {
    id: 'Y3',
    name: '第三展区 · 民生通信',
    period: '2010s — 至今',
    zRange: [-31, -10],
    accent: '#e0648c',
    summary: '远程医疗、在线教育与应急通信',
  },
]

/** 未来厅三个展区（第四展厅） */
const FUTURE_ZONES: Zone[] = [
  {
    id: 'F1',
    name: '第一展区 · 空天地一体化',
    period: '2025 — 2035',
    zRange: [10, 30],
    accent: '#5b6ce0',
    summary: '低轨星座、星地融合与全域覆盖',
  },
  {
    id: 'F2',
    name: '第二展区 · 算力网络与 AI 原生',
    period: '2028 — 2040',
    zRange: [-10, 10],
    accent: '#8b5cf6',
    summary: '算网大脑、确定性网络与通感算一体',
  },
  {
    id: 'F3',
    name: '第三展区 · 沉浸式全息通信',
    period: '2030 — 2045',
    zRange: [-30, -10],
    accent: '#22d3ee',
    summary: '全息呈现、通感一体与数字孪生',
  },
]

/** 演进厅布局：尺寸延续原有 35.2 × 67.2 × 8 */
export const EVOLUTION_LAYOUT: HallLayout = {
  id: 'evolution',
  name: '演进厅',
  subtitle: '通信技术演进主展厅',
  caption: '从手摇电话到算网融合的完整脉络',
  size: { width: 35.2, depth: 67.2, height: 8 },
  bounds: { minX: -17.2, maxX: 17.2, minZ: -33.2, maxZ: 33.2 },
  spawn: { hall: 'evolution', x: 0, z: 30, yaw: 0 },
  accent: '#d8a84c',
  zones: EVOLUTION_ZONES,
}

/** 组网厅布局：层高略低、进深略短，青蓝色系，强调网络结构感 */
export const NETWORK_LAYOUT: HallLayout = {
  id: 'network',
  name: '组网厅',
  subtitle: '骨干网 · 城域网 · 接入网',
  caption: '一张网的三个层次：骨干、城域、接入',
  size: { width: 34, depth: 56, height: 6.6 },
  bounds: { minX: -16.6, maxX: 16.6, minZ: -27.6, maxZ: 27.6 },
  spawn: { hall: 'network', x: 0, z: 23.4, yaw: 0 },
  accent: '#26c6da',
  zones: NETWORK_ZONES,
}

/**
 * 应用厅布局：层高 7.2m、宽 33m、进深 62m，暖色洗墙灯带 + 天花点阵光斑，
 * 与演进厅（金蓝）、组网厅（青蓝）形成冷暖对比。
 */
export const APPLICATION_LAYOUT: HallLayout = {
  id: 'application',
  name: '应用厅',
  subtitle: '通信技术如何改变行业',
  caption: '工业互联网 · 智慧城市与车联网 · 民生通信',
  size: { width: 33, depth: 62, height: 7.2 },
  bounds: { minX: -16.5, maxX: 16.5, minZ: -31, maxZ: 31 },
  spawn: { hall: 'application', x: 0, z: 27, yaw: 0 },
  accent: '#e08b3c',
  zones: APPLICATION_ZONES,
}

/**
 * 未来厅布局：四个展厅中层高最高（8.4m）、面宽最大（36m），进深 60m，
 * 渐变光幕墙面 + 漂浮光粒，强调 6G 与算网融合的想象空间。
 */
export const FUTURE_LAYOUT: HallLayout = {
  id: 'future',
  name: '未来厅',
  subtitle: '6G 与算网融合展望',
  caption: '空天地一体化 · 算力网络与 AI 原生 · 沉浸式全息通信',
  size: { width: 36, depth: 60, height: 8.4 },
  bounds: { minX: -18, maxX: 18, minZ: -30, maxZ: 30 },
  spawn: { hall: 'future', x: 0, z: 26, yaw: 0 },
  accent: '#5b6ce0',
  zones: FUTURE_ZONES,
}

/** 展厅布局表 */
export const HALL_LAYOUTS: Record<HallId, HallLayout> = {
  evolution: EVOLUTION_LAYOUT,
  network: NETWORK_LAYOUT,
  application: APPLICATION_LAYOUT,
  future: FUTURE_LAYOUT,
}

/** 展厅进入顺序（导航与帮助面板使用）：演进 → 组网 → 应用 → 未来，未来厅回环到演进厅 */
export const HALL_ORDER: HallId[] = ['evolution', 'network', 'application', 'future']

/** 兼容旧引用：默认（第一展厅）展区列表 */
export const ZONES: Zone[] = EVOLUTION_ZONES

/** 各展厅参观动线（导航面板展示） */
export const ROUTES: Record<HallId, { id: string; label: string }[]> = {
  evolution: [
    { id: '0', label: '入口 · 参观起点（返程门 → 未来厅）' },
    { id: 'A', label: '传统通信时代：电报 / 电话 / 载波' },
    { id: 'B', label: '数字与移动通信：程控 / 光纤 / 蜂窝' },
    { id: 'C', label: '智能通信时代：MIMO / 卫星 / 算网' },
    { id: '★', label: 'C 区尽头：前进门 → 组网厅' },
  ],
  network: [
    { id: '0', label: '入口 · 组网厅起点（返程门 → 演进厅）' },
    { id: 'N1', label: '骨干网：核心路由器 / 骨干光纤' },
    { id: 'N2', label: '城域网：交换中心 / 协议分层' },
    { id: 'N3', label: '接入网：移动基站 / 家庭光接入' },
    { id: '★', label: 'N3 区尽头：前进门 → 应用厅' },
  ],
  application: [
    { id: '0', label: '入口 · 应用厅起点（返程门 → 组网厅）' },
    { id: 'Y1', label: '工业互联网：TSN 产线 / AGV 无线接入' },
    { id: 'Y2', label: '智慧城市与车联网：智慧灯杆 / C-V2X' },
    { id: 'Y3', label: '民生通信：远程医疗 / 应急通信' },
    { id: '★', label: 'Y3 区尽头：前进门 → 未来厅' },
  ],
  future: [
    { id: '0', label: '入口 · 未来厅起点（返程门 → 应用厅）' },
    { id: 'F1', label: '空天地一体化：低轨星座 / 高空平台站' },
    { id: 'F2', label: '算力网络与 AI 原生：算网中枢 / 语义通信' },
    { id: 'F3', label: '沉浸式全息通信：全息舱 / 通感一体基站' },
    { id: '★', label: 'F3 区尽头：回环门 → 演进厅' },
  ],
}

/** 兼容旧引用：第一展厅动线 */
export const VISIT_ROUTE = ROUTES.evolution

/** 时空门统一触发半径（米）：进入该范围即提示按 E */
export const GATE_TRIGGER_RADIUS = 2.5

/**
 * 穿梭序列总时长（毫秒）：吸入 0.9s + 隧道 1.1s + 落地滑行站定 1.2s，共 3.2s。
 * 时间轴定义在 systems/travel.ts（相机与画面层共用同一时钟），此处仅透出给 UI 展示。
 */
export { TRAVEL_TOTAL_MS } from '../systems/travel'

/**
 * 时空穿梭门（四厅闭环，共 8 扇）
 * ------------------------------------------------------------
 * 链路：演进厅 → 组网厅 → 应用厅 → 未来厅 → 演进厅（时代回环）。
 * 每厅另设一扇返程门，回到上一厅入口，参观者随时可以原路退回。
 *
 * 门面朝向约定：rotationY = 0 时门正面朝 +Z（迎接沿动线由 +Z 走向 -Z 的参观者）；
 * rotationY = Math.PI 时门正面朝 -Z（用作入口区返程门，参观者从厅内向入口方向后转时正对门体）。
 * 触发判定由 PlayerController 依据 rotationY 换算门正面法线，只认正面一侧。
 *
 * 布局约束：
 * 1. 前进门一律贴靠北端墙（-Z），返程门一律位于入口区（+Z）一侧；
 * 2. 同一厅内的两扇门间距均 ≥ 4m，触发半径 2.5m 互不侵占；
 * 3. 落点均指向目标厅纵深（yaw = 0 面向 -Z），与左侧导航直接切厅的落点一致。
 */
export const TIME_GATES: TimeGateConfig[] = [
  {
    id: 'gate-evolution-to-network',
    hall: 'evolution',
    targetHall: 'network',
    name: '时空穿梭门 · 通往组网厅',
    hint: '靠近时空门，按 E 穿越到组网厅',
    position: [0, 0, -32.4],
    rotationY: 0,
    accent: '#7a5fd0',
    triggerRadius: 2.5,
    arrival: { hall: 'network', x: 0, z: 23.4, yaw: 0 },
  },
  {
    id: 'gate-network-to-application',
    hall: 'network',
    targetHall: 'application',
    name: '前进门 · 通往应用厅',
    hint: '靠近前进门，按 E 穿越到应用厅',
    position: [0, 0, -26.8],
    rotationY: 0,
    accent: '#e0648c',
    triggerRadius: 2.5,
    arrival: { hall: 'application', x: 0, z: 27, yaw: 0 },
  },
  {
    id: 'gate-application-to-future',
    hall: 'application',
    targetHall: 'future',
    name: '前进门 · 通往未来厅',
    hint: '靠近前进门，按 E 穿越到未来厅',
    position: [0, 0, -30.2],
    rotationY: 0,
    accent: '#22d3ee',
    triggerRadius: 2.5,
    arrival: { hall: 'future', x: 0, z: 26, yaw: 0 },
  },
  {
    id: 'gate-future-to-evolution',
    hall: 'future',
    targetHall: 'evolution',
    name: '时空回环门 · 回到演进厅',
    hint: '靠近回环门，按 E 穿越回演进厅',
    position: [0, 0, -29.2],
    rotationY: 0,
    accent: '#d8a84c',
    triggerRadius: 2.5,
    arrival: { hall: 'evolution', x: 0, z: 30, yaw: 0 },
  },
  {
    id: 'gate-network-return-evolution',
    hall: 'network',
    targetHall: 'evolution',
    name: '返程门 · 返回演进厅',
    hint: '靠近返程门，按 E 返回演进厅',
    position: [-9.4, 0, 25.6],
    rotationY: Math.PI,
    accent: '#d8a84c',
    triggerRadius: 2.5,
    arrival: { hall: 'evolution', x: 0, z: 30, yaw: 0 },
  },
  {
    id: 'gate-application-return-network',
    hall: 'application',
    targetHall: 'network',
    name: '返程门 · 返回组网厅',
    hint: '靠近返程门，按 E 返回组网厅',
    position: [9.6, 0, 28.4],
    rotationY: Math.PI,
    accent: '#35c08a',
    triggerRadius: 2.5,
    arrival: { hall: 'network', x: 0, z: 23.4, yaw: 0 },
  },
  {
    id: 'gate-future-return-application',
    hall: 'future',
    targetHall: 'application',
    name: '返程门 · 返回应用厅',
    hint: '靠近返程门，按 E 返回应用厅',
    position: [-9.8, 0, 27.4],
    rotationY: Math.PI,
    accent: '#e0648c',
    triggerRadius: 2.5,
    arrival: { hall: 'application', x: 0, z: 27, yaw: 0 },
  },
  {
    id: 'gate-evolution-return-future',
    hall: 'evolution',
    targetHall: 'future',
    name: '返程门 · 返回未来厅',
    hint: '靠近返程门，按 E 返回未来厅',
    position: [9.5, 0, 30.5],
    rotationY: Math.PI,
    accent: '#5b6ce0',
    triggerRadius: 2.5,
    arrival: { hall: 'future', x: 0, z: 26, yaw: 0 },
  },
]

/** 按展厅取穿梭门 */
export function getHallGates(hall: HallId): TimeGateConfig[] {
  return TIME_GATES.filter((gate) => gate.hall === hall)
}

/** 按 id 取穿梭门 */
export function getGateById(id: string | null): TimeGateConfig | null {
  if (!id) return null
  return TIME_GATES.find((gate) => gate.id === id) ?? null
}

/** 侧边导航：四个展厅入口，全部已建成可进入 */
export const HALLS: HallEntry[] = [
  {
    id: 'evolution',
    name: '演进厅',
    subtitle: '通信技术演进主线 · A/B/C 三展区',
    available: true,
    hall: 'evolution',
  },
  {
    id: 'network',
    name: '组网厅',
    subtitle: '骨干网 · 城域网 · 接入网',
    available: true,
    hall: 'network',
  },
  {
    id: 'application',
    name: '应用厅',
    subtitle: '工业互联网 · 智慧城市 · 民生通信',
    available: true,
    hall: 'application',
  },
  {
    id: 'future',
    name: '未来厅',
    subtitle: '6G 空天地一体 · 算网融合 · 全息通信',
    available: true,
    hall: 'future',
  },
]
