/**
 * 全局类型定义
 * 展品数据、展区数据、展厅布局、穿梭门与运行时状态的类型约束集中在此，供各模块复用。
 */

/** 视角模式：first 第一人称（隐藏角色）/ third 第三人称（跟随角色） */
export type ViewMode = 'first' | 'third'

/**
 * 展厅标识：
 * evolution 演进厅 / network 组网厅 / application 应用厅 / future 未来厅
 */
export type HallId = 'evolution' | 'network' | 'application' | 'future'

/**
 * 展区编号：
 * A/B/C 为演进厅三展区（传统 / 数字与移动 / 智能通信时代）；
 * N1/N2/N3 为组网厅三展区（骨干网 / 城域网 / 接入网）；
 * Y1/Y2/Y3 为应用厅三展区（工业互联网 / 智慧城市与车联网 / 民生通信）；
 * F1/F2/F3 为未来厅三展区（空天地一体化 / 算力网络与 AI 原生 / 沉浸式全息通信）。
 */
export type ZoneId =
  | 'A'
  | 'B'
  | 'C'
  | 'N1'
  | 'N2'
  | 'N3'
  | 'Y1'
  | 'Y2'
  | 'Y3'
  | 'F1'
  | 'F2'
  | 'F3'

/** 程序化模型标识（与 scene/models.tsx 中的模型组件一一对应） */
export type ModelKey =
  | 'handcrank-phone'
  | 'morse-telegraph'
  | 'carrier-line'
  | 'program-switch'
  | 'fiber-link'
  | 'cell-tower'
  | 'massive-mimo'
  | 'satellite-terminal'
  | 'core-router'
  | 'metro-exchange'
  | 'access-node'
  | 'ftth-ont'
  | 'protocol-stack'
  // 应用厅（第三展厅）
  | 'industrial-tsn-line'
  | 'agv-wireless'
  | 'smart-pole'
  | 'c-v2x-rsu'
  | 'telemedicine-cart'
  | 'emergency-comms-truck'
  // 未来厅（第四展厅）
  | 'leo-constellation'
  | 'haps-platform'
  | 'compute-network-brain'
  | 'ai-native-air'
  | 'holographic-pod'
  | 'isac-base-station'

/** 展品参数规格行 */
export interface ExhibitSpec {
  label: string
  value: string
}

/** 展品数据结构（配置驱动，禁止在组件内写死展品内容） */
export interface Exhibit {
  /** 唯一标识，同时用于交互定位与选中态判断 */
  id: string
  /** 展品名称 */
  name: string
  /** 副标题 / 年代标签 */
  subtitle: string
  /** 所属展厅 */
  hall: HallId
  /** 所属展区 */
  zone: ZoneId
  /** 展台中心的世界坐标 [x, y, z]，y 固定为 0（基座贴地） */
  position: [number, number, number]
  /** 展台绕 Y 轴旋转（弧度），用于让展品正面朝向参观动线 */
  rotationY: number
  /** 使用的程序化模型 */
  model: ModelKey
  /** 详情面板正文段落 */
  description: string[]
  /** 详情面板参数表 */
  specs: ExhibitSpec[]
  /** 详情面板示意图（public 下的绝对路径，兼容 vite base） */
  image: string
  /** 示意图角标文字（默认"示意图"） */
  imageBadge?: string
  /** 图片替代文本，同时作为加载失败时的回退说明 */
  imageAlt: string
  /** 图片占位框说明文字（统一标注"示意"） */
  imagePlaceholder: string
  /** 外部资源链接，null 表示暂未配置（面板中展示为可配置占位） */
  externalLink: string | null
}

/** 展区（展厅内的分区） */
export interface Zone {
  id: ZoneId
  name: string
  period: string
  /** 地面色带范围（展厅局部坐标 z 区间） */
  zRange: [number, number]
  /** 主题强调色 */
  accent: string
  summary: string
}

/** 展厅建筑尺寸 */
export interface HallSize {
  width: number
  depth: number
  height: number
}

/** 展厅可行走边界（已扣除墙体厚度，与 collision.ts 配合使用） */
export interface HallBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/** 落点：进入某个展厅时的位置与朝向 */
export interface HallArrival {
  hall: HallId
  /** 落点 x（展厅局部坐标，与原点的世界坐标一致） */
  x: number
  /** 落点 z */
  z: number
  /** 朝向（弧度，0 表示面向 -Z 方向，即展厅纵深） */
  yaw: number
}

/** 时空穿梭门配置 */
export interface TimeGateConfig {
  id: string
  /** 门所在展厅 */
  hall: HallId
  /** 穿越目标展厅 */
  targetHall: HallId
  /** 门体名称（3D 铭牌与提示使用） */
  name: string
  /** 靠近时的操作提示 */
  hint: string
  /** 门中心的世界坐标（y 为门口地面高度） */
  position: [number, number, number]
  /** 门体绕 Y 轴旋转，0 表示门面朝 +Z（迎接从 +Z 方向走来的参观者） */
  rotationY: number
  /** 门体主题强调色 */
  accent: string
  /** 触发半径（米，门中心到玩家的 XZ 距离） */
  triggerRadius: number
  /** 穿越完成后的落点 */
  arrival: HallArrival
}

/** 展厅布局定义（每个展厅自成一套坐标系，运行时只渲染当前展厅） */
export interface HallLayout {
  id: HallId
  name: string
  subtitle: string
  /** 展陈主题描述 */
  caption: string
  size: HallSize
  bounds: HallBounds
  /** 入口落点（也是 R 键重置点） */
  spawn: HallArrival
  /** 展厅主色调 */
  accent: string
  zones: Zone[]
}

/** 侧边导航中的展厅入口 */
export interface HallEntry {
  id: string
  name: string
  subtitle: string
  /** 是否已建成可进入 */
  available: boolean
  /** 已建成展厅对应的运行时展厅标识（未建成时省略） */
  hall?: HallId
}

/** 运行时体验状态 */
export interface ExperienceState {
  /** 指针是否已锁定（第一人称漫游中） */
  locked: boolean
  /** 当前所处展厅 */
  hall: HallId
  /** 当前视线聚焦的展品 id */
  focusId: string | null
  /** 详情面板中打开的展品 id */
  activeExhibitId: string | null
  /** 操作说明弹层是否打开 */
  helpOpen: boolean
  /** 重置信号的累加值，变化即触发一次位置重置 */
  resetSignal: number
  /** 当前视角模式（默认第三人称） */
  viewMode: ViewMode
  /** 背景音乐是否开启（会话内保持） */
  musicOn: boolean
  /** 当前处于触发范围内（可穿越）的时空门 id */
  nearGateId: string | null
  /** 是否正在执行时空穿梭序列（期间禁用移动与视角输入） */
  traveling: boolean
  /** 正在执行穿梭的门 id（traveling 为 true 时有值） */
  travelGateId: string | null
  /** 导航直接切厅信号（seq 递增即触发一次落点重置） */
  hallSwitch: HallSwitchSignal | null
}

/** 展厅切换信号：seq 递增用于触发一次"直接切厅"（导航点击） */
export interface HallSwitchSignal {
  hall: HallId
  seq: number
}
