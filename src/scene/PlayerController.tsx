import { Suspense, useEffect, useMemo, useRef } from 'react'
import { PointerLockControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { getHallExhibits } from '../data/exhibits'
import { HALL_LAYOUTS, getGateById, getHallGates } from '../data/halls'
import { isBlocked, makeStandBox, tryMove, type AABB } from '../systems/collision'
import type { HallBounds } from '../types'
import {
  TRAVEL_SUCK_SEC,
  TRAVEL_SWITCH_SEC,
  TRAVEL_TOTAL_SEC,
  TRAVEL_TUNNEL_END_SEC,
  getTravelElapsed,
  lerp,
  phaseProgress,
  shortestAngleDelta,
  smootherstep,
  smoothstep,
  startTravelClock,
  stopTravelClock,
} from '../systems/travel'
import { useExperience } from '../state/ExperienceContext'
import { Character, type CharacterState } from './Character'
import {
  CAMERA_COLLISION_RADIUS,
  CHARACTER_HIDE_DISTANCE,
  EYE_HEIGHT,
  POINTER_SPEED,
  THIRD_PERSON_DISTANCE,
  THIRD_PERSON_SHOULDER_OFFSET,
  VIEW_BLEND_SPEED,
} from '../systems/settings'

/**
 * 玩家控制器（第一人称 / 第三人称双模式 + 跨展厅时空穿梭）
 * ------------------------------------------------------------
 * • WASD / 方向键移动，Shift 加速，鼠标转视角（PointerLock），ESC 退出锁定
 * • 鼠标灵敏度由 systems/settings.ts 的 MOUSE_SENSITIVITY 统一控制
 * • 第一人称：相机位于视线高度（1.62m），隐藏角色模型
 * • 第三人称：相机沿视线反方向后拉，遇墙体/展台自动收缩，角色朝向与行走动画同步
 * • 碰撞边界与展台碰撞盒随所在展厅切换（四个展厅各自一套）
 * • 时空穿梭门：进入门的触发半径后上报 nearGateId，按 E 播放穿梭序列（统一时间轴见 systems/travel.ts）：
 *     0.00–0.90s 镜头吸向门心，smootherstep 缓入缓出，视场角 72°→104°
 *     0.90–1.50s 继续穿门内推，画面层渐变为不透明
 *     1.50s      展厅静默切换并落到目标入口（被画面层完全遮盖，无闪烁）
 *     1.50–2.00s 隧道段（光带与星点拉线由时间驱动）
 *     2.00–3.20s 落地段：穿出隧道口后向前滑行站定——纵向滑行、高度下沉、
 *                朝向回正、跟随距离拉伸四条通道错峰收敛，末段减速站定
 *   全程 3.2 秒，动画量全部由单调时钟换算，掉帧不改变节奏
 *   穿梭期间吞掉全部按键输入，结束后立即恢复；落地后另有 0.4s 门触发冷却
 * • R 键重置到"当前所在展厅"的入口，不跨厅
 */

/** 演进厅入口（保留给场景初始化相机使用） */
export const SPAWN = { x: 0, y: EYE_HEIGHT, z: 30 }

const MOVE_SPEED = 3.5
const JUMP_VELOCITY = 5.2
const GRAVITY = 15
const SPRINT_SCALE = 1.75
// 聚焦判定：距离 ≤7.5m 且视线方向与展台水平方向夹角余弦 dot ≥0.5
const FOCUS_DISTANCE = 7.5
const FOCUS_DOT = 0.5

/** 第三人称相机避墙的探测步长（米） */
const CAMERA_PROBE_STEP = 0.14
const CAMERA_MIN_Y = 0.45
const CAMERA_MAX_Y = 7.5

/** 穿梭时的视场角基础值 / 隧道段峰值 */
const FOV_BASE = 72
const FOV_PEAK = 104

/**
 * 落地段（2.00–3.20s，1.2 秒）参数
 * ------------------------------------------------------------
 * 动势：不是向后倒退着落地，而是"穿出隧道口后向前滑行站定"。
 * 落地起点在落点沿行进方向的反侧（镜头背后）约 2.2m + 跟随距离处、比视高高 0.35m，
 * 落地段内镜头一路向前滑到落点、高度沉到视高，同时第三人称跟随距离从约 1.9m 缓慢
 * 拉到 THIRD_PERSON_DISTANCE：整段只有一个向前的方向，不会出现"向后弹一下"的错觉。
 */

/** 落地段起点：镜头在落点前方的滑行余量（米）——落地段内这段距离全部向前走完 */
const LANDING_GLIDE_DIST = 2.2
/** 落地段起点：比视高高出的抬升量（米） */
const LANDING_HEIGHT_LIFT = 0.35
/** 落地段起点：第三人称跟随距离（米），随后缓慢拉到 THIRD_PERSON_DISTANCE */
const LANDING_START_DIST = 1.9
/** 落地段起点的朝向偏移（弧度，约 2.9°），随后平滑回正到 arrival.yaw */
const LANDING_START_YAW_OFFSET = 0.05

/** 错峰区间（占落地段的比例）：视场角回流在前 45% 内做完 */
const LANDING_FOV_SPAN = 0.45
/** 错峰区间：朝向回正在 15%–80% 之间完成，与视场角、高度错开 */
const LANDING_YAW_FROM = 0.15
const LANDING_YAW_TO = 0.8

/** 落地结束后把实时避墙结果柔性融回的时长（秒） */
const AVOID_BLEND_SEC = 0.35
/** 落地结束后时空门的触发冷却（秒）：期间不显示靠近提示、不响应 E */
const GATE_COOLDOWN_SEC = 0.4

const WORLD_UP = new THREE.Vector3(0, 1, 0)

/** 展厅标识（与 HALL_LAYOUTS 的键一致） */
type HallKey = keyof typeof HALL_LAYOUTS

/** 落地段装配参数：起止纵向偏移，进入落地段之前算一次，落地期间不再变化 */
interface LandingRig {
  /** 起点：镜头在落点前方的距离（米），受背后可用空间限制 */
  startBack: number
  /** 终点：稳态跟随距离（第三人称为 THIRD_PERSON_DISTANCE，第一人称为 0） */
  endBack: number
  /** 目标展厅的碰撞盒与边界：仅用于过肩横移的合法性判定（纵向距离已固化，不再探测） */
  boxes: AABB[]
  bounds: HallBounds
}

/** 由朝向向量推出相机 yaw（与 PointerLockControls 的 YXZ 欧拉一致） */
function yawFromDir(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz)
}

/** Request pointer lock without leaking asynchronous NotAllowedError rejections. */
function requestPointerLock(
  controls: { domElement?: HTMLElement | null; lock?: () => unknown } | null | undefined,
): void {
  try {
    // three-stdlib's lock() currently drops the Promise returned by the browser API.
    const element = controls?.domElement
    const result = element?.requestPointerLock ? element.requestPointerLock() : controls?.lock?.()
    if (result && typeof (result as Promise<unknown>).catch === 'function') {
      void (result as Promise<unknown>).catch(() => {
        /* Browser policy can reject programmatic lock requests; the UI remains usable. */
      })
    }
  } catch {
    /* Some browsers still throw synchronously when a user gesture is required. */
  }
}

/** 组装某展厅的碰撞盒（展台 + 门体挡块），常态碰撞与穿梭落地探测共用同一套口径 */
function buildHallBoxes(hall: HallKey): AABB[] {
  const stands = getHallExhibits(hall).map((e) => makeStandBox(e.position[0], e.position[2], 1.85))
  const gateBoxes = getHallGates(hall).map((gate) => ({
    minX: gate.position[0] - 2.35,
    maxX: gate.position[0] + 2.35,
    minZ: gate.position[2] - 0.4,
    maxZ: gate.position[2] + 0.4,
  }))
  return [...stands, ...gateBoxes]
}

/**
 * 沿"行进方向的反侧"（即镜头背后）步进探测可用距离，与常态第三人称避墙同一步长与半径。
 * 落地段的起止距离都由它一次算出后固化，落地期间不再逐帧探测，
 * 因此附近的返程门或展台不会在落地时突然把镜头向前推。
 */
function probeBackDistance(
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  maxDist: number,
  boxes: AABB[],
  bounds: HallBounds,
): number {
  let safe = 0
  for (let probe = CAMERA_PROBE_STEP; probe <= maxDist + 1e-6; probe += CAMERA_PROBE_STEP) {
    if (isBlocked(x - dirX * probe, z - dirZ * probe, boxes, CAMERA_COLLISION_RADIUS, bounds)) break
    safe = probe
  }
  return safe
}

/**
 * 落地段某一进度的相机姿态（p ∈ [0,1]）。
 * - 纵向滑行与跟随距离：同一条 settleStep（smoothstep 套 smoothstep），C1 连续无拐点，
 *   末 25% 只走约 7% 的行程，先把速度收掉再慢慢落稳
 * - 高度：视高 +0.35m → 视高，与跟随距离同一通道（贯穿全程、末段更缓），形成站定的减速感
 * - 朝向：15%–80% 区间回正（smootherstep），与视场角（前 45%）、高度错峰，不同频共振
 * - 过肩横移：按当前跟随距离的比例给出，与常态第三人称口径一致，交回控制权时不横向跳变
 */
function evaluateLanding(rig: LandingRig, p: number, yawBase: number, third: boolean) {
  // Single quintic easing has zero velocity and acceleration at both ends,
  // without the long near-motionless tail of smoothstep(smoothstep(p)).
  const settle = smootherstep(p)
  const back = lerp(rig.startBack, rig.endBack, settle)
  const height = lerp(EYE_HEIGHT + LANDING_HEIGHT_LIFT, EYE_HEIGHT, settle)
  const yawFix = smootherstep(phaseProgress(p, LANDING_YAW_FROM, LANDING_YAW_TO))
  const yaw = yawBase + LANDING_START_YAW_OFFSET * (1 - yawFix)
  const lateral = third ? THIRD_PERSON_SHOULDER_OFFSET * (back / THIRD_PERSON_DISTANCE) : 0
  return { back, height, yaw, lateral }
}

export function PlayerController() {
  const controlsRef = useRef<any>(null)
  const { camera } = useThree()
  const {
    locked,
    hall,
    focusId,
    resetSignal,
    viewMode,
    travelGateId,
    nearGateId,
    hallSwitch,
    setLocked,
    setHall,
    setFocusId,
    openExhibit,
    requestReset,
    bindLockController,
    toggleViewMode,
    toggleMusic,
    setNearGateId,
    requestTravel,
    completeTravel,
  } = useExperience()

  const layout = HALL_LAYOUTS[hall]
  /** 保存最新布局引用，供不依赖 hall 的副作用（重置）读取，避免跨厅瞬间被误触发 */
  const layoutRef = useRef(layout)
  layoutRef.current = layout

  const keys = useRef<Record<string, boolean>>({})
  const initialized = useRef(false)

  /** 玩家脚底所在的平面坐标（碰撞以该点计算，与相机位置解耦） */
  const startPoint = layout.spawn
  const playerPos = useRef({ x: startPoint.x, z: startPoint.z })

  /** 当前第三人称跟随距离（0 表示第一人称），用于切换时的平滑过渡 */
  const vertical = useRef({ y: 0, velocity: 0, grounded: true })
  const viewDistance = useRef(viewMode === 'third' ? THIRD_PERSON_DISTANCE : 0)

  /** 角色渲染所需状态，由本控制器每帧写入，Character 只读 */
  const characterState = useRef<CharacterState>({
    x: startPoint.x,
    y: 0,
    z: startPoint.z,
    yaw: 0,
    moving: false,
    speed: 0,
    distance: viewDistance.current,
    visible: viewMode === 'third',
  })

  /** 当前展厅展台的碰撞盒（切换展厅时重算）；时空门本体也作为挡体，避免直接穿过门体 */
  const boxes = useMemo<AABB[]>(() => buildHallBoxes(hall), [hall])

  /** 当前展厅的时空门 */
  const gates = useMemo(() => getHallGates(hall), [hall])

  /** 穿梭动画状态（时间由 systems/travel 的单调时钟提供，不累加帧间隔） */
  const travel = useRef<{
    active: boolean
    switched: boolean
    fromX: number
    fromY: number
    fromZ: number
    fromYaw: number
    /** 落地段装配参数：进入落地段前算一次并固化，落地期间不再随附近墙体/展台变化 */
    rig: LandingRig | null
  }>({
    active: false,
    switched: false,
    fromX: 0,
    fromY: 0,
    fromZ: 0,
    fromYaw: 0,
    rig: null,
  })

  /** 落地结束后的避墙柔性融回：剩余时长与起点距离，避免接管瞬间镜头抽动 */
  const avoidBlend = useRef({ remain: 0, from: 0 })
  /** 落地后的门触发冷却剩余时长（秒） */
  const gateCooldown = useRef(0)

  const lookDir = useMemo(() => new THREE.Vector3(), [])
  const flatDir = useMemo(() => new THREE.Vector3(), [])
  const rightVec = useMemo(() => new THREE.Vector3(), [])

  /** 把 lock() 暴露给 UI（顶栏“进入漫游”按钮需要） */
  useEffect(() => {
    bindLockController(() => requestPointerLock(controlsRef.current))
    return () => bindLockController(null)
  }, [bindLockController])

  /** 灵敏度：统一由 MOUSE_SENSITIVITY / BASE_MOUSE_SENSITIVITY 换算 */
  useEffect(() => {
    const controls = controlsRef.current
    if (controls) {
      controls.pointerSpeed = POINTER_SPEED
      controls.maxPolarAngle = Math.PI * 0.98
      controls.minPolarAngle = Math.PI * 0.02
    }
  })

  /** 相机 yaw 重置（穿梭落点 / 重置位置共用） */
  const placePlayer = (x: number, z: number, yaw: number) => {
    playerPos.current = { x, z }
    camera.rotation.order = 'YXZ'
    camera.rotation.set(0, yaw, 0)
    camera.position.set(x, EYE_HEIGHT, z)
  }

  /** 键盘监听 */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      // 穿梭期间完全吞掉按键：既不记录按下状态，也不触发任何功能，
      // 杜绝"穿梭中按住 W，落地后角色自己往前冲"的输入残留。
      if (travel.current.active) {
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
          event.preventDefault()
        }
        return
      }
      keys.current[key] = true
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault()
      }
      if ((key === ' ' || key === 'spacebar') && locked && vertical.current.grounded) {
        vertical.current.velocity = JUMP_VELOCITY
        vertical.current.grounded = false
      }
      if (key === 'r') {
        requestReset()
      }
      // V 键：第一 / 第三人称切换
      if (key === 'v') {
        toggleViewMode()
      }
      // M 键：背景音乐开关
      if (key === 'm') {
        toggleMusic()
      }
      // E 键：站在时空门前优先触发穿梭，否则打开聚焦展品详情
      if (key === 'e') {
        // 落地冷却期内忽略 E（含门与展品），避免刚落地就被交互打断
        if (gateCooldown.current > 0) return
        if (nearGateId) {
          requestTravel()
          return
        }
        if (focusId) {
          openExhibit(focusId)
          try {
            controlsRef.current?.unlock()
          } catch {
            /* ignore */
          }
        }
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      keys.current[event.key.toLowerCase()] = false
    }
    const onBlur = () => {
      keys.current = {}
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [requestReset, focusId, openExhibit, toggleViewMode, toggleMusic, nearGateId, requestTravel, locked])

  /** 重置位置：回到当前所在展厅的入口（R 键 / 工具栏按钮） */
  useEffect(() => {
    const spawn = layoutRef.current.spawn
    placePlayer(spawn.x, spawn.z, spawn.yaw)
    viewDistance.current = viewMode === 'third' ? THIRD_PERSON_DISTANCE : 0
    if (!initialized.current) {
      initialized.current = true
      return
    }
    setFocusId(null)
    setNearGateId(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal])

  /**
   * 左侧导航直接切厅：把玩家落到目标展厅入口。
   * 与走穿梭门是两条独立路径，视觉与状态都保持一致。
   */
  useEffect(() => {
    if (!hallSwitch) return
    const target = HALL_LAYOUTS[hallSwitch.hall].spawn
    placePlayer(target.x, target.z, target.yaw)
    setFocusId(null)
    setNearGateId(null)
    if (!initialized.current) initialized.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hallSwitch?.seq])

  /** 穿梭序列启动：记录起点，重启穿梭时钟，关闭视角输入 */
  useEffect(() => {
    if (!travelGateId) return
    const gate = getGateById(travelGateId)
    if (!gate) return
    travel.current.active = true
    travel.current.switched = false
    // 落地装配参数在落地段开始前重新探测，不复用上一次穿梭的结果
    travel.current.rig = null
    travel.current.fromX = camera.position.x
    travel.current.fromY = camera.position.y
    travel.current.fromZ = camera.position.z
    travel.current.fromYaw = camera.rotation.y
    // 统一时钟：相机与画面层共用同一条时间轴，任何一方掉帧都不会造成两者错位
    startTravelClock()
    if (controlsRef.current) controlsRef.current.enabled = false
    keys.current = {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelGateId])

  /** 鼠标左键：未锁定则进入漫游；已锁定且聚焦展品则打开详情面板 */
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (target && target.closest('.ui-interactive')) {
        return
      }
      if (travel.current.active) return
      if (!locked) {
        // PointerLockControls handles canvas clicks through its scoped selector.
        // Do not request again here: a duplicate request can be rejected asynchronously.
        return
      }
      if (focusId) {
        openExhibit(focusId)
        controlsRef.current?.unlock()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [locked, focusId, openExhibit])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const perspective = camera as THREE.PerspectiveCamera
    const t = travel.current

    // ---------------- 穿梭序列：独占相机控制 ----------------
    if (t.active) {
      // 全部动画量都由单调时钟换算，帧率波动不会改变节奏，也不会累积漂移
      const elapsed = getTravelElapsed()
      const gate = getGateById(travelGateId)
      const arrivalX = gate ? gate.arrival.x : playerPos.current.x
      const arrivalZ = gate ? gate.arrival.z : playerPos.current.z
      const arrivalYaw = gate ? gate.arrival.yaw : t.fromYaw
      // 落点朝向前方的水平单位向量（相机 yaw 对应朝向）
      const forwardX = -Math.sin(arrivalYaw)
      const forwardZ = -Math.cos(arrivalYaw)
      // 落点向右的水平单位向量（与前方的叉乘一致，供第三人称过肩横移使用）
      const rightX = -forwardZ
      const rightZ = forwardX
      // 落地段终点的跟随距离与当前视角模式一致，结束时稳态值不再插值，避免落地后再飘一下
      const landingEndDist = viewMode === 'third' ? THIRD_PERSON_DISTANCE : 0
      const gateX = gate ? gate.position[0] : playerPos.current.x
      const gateZ = gate ? gate.position[2] : playerPos.current.z
      // 门体正面法线（rotationY = 0 时朝 +Z；返程门 rotationY = π 时朝 -Z）
      const gateRotY = gate ? gate.rotationY : 0
      const gateNormalX = Math.sin(gateRotY)
      const gateNormalZ = Math.cos(gateRotY)
      const coreX = gateX + gateNormalX * 0.15
      const coreY = 2.15
      const coreZ = gateZ + gateNormalZ * 0.15

      // 目标展厅的碰撞盒与边界：按门的目标展厅直接取，
      // 不依赖换厅后重渲染的时机，落地段第一帧就能拿到正确的避墙口径
      const targetHall: HallKey = gate ? gate.targetHall : hall
      const targetBounds = gate ? HALL_LAYOUTS[targetHall].bounds : layout.bounds

      /**
       * 落地段装配（只在进入落地段之前算一次，之后整个落地段都读这一份）。
       * 用落地起始时对"落点背后空间"的探测结果把起点与终点距离一次性固化：
       * 落地期间不再逐帧避墙，附近即使有返程门或展台，镜头也不会被突然向前推。
       * - 起点距离：希望给到 2.2m 滑行 + 1.9m 跟随，取两者之和与背后可用空间的较小值
       * - 终点距离：稳态跟随距离，同样受背后可用空间限制（避免卡进墙里）
       */
      if (!t.rig) {
        const targetBoxes = gate ? buildHallBoxes(targetHall) : boxes
        const wantBack =
          viewMode === 'third'
            ? LANDING_GLIDE_DIST + LANDING_START_DIST
            : LANDING_GLIDE_DIST
        const clear = probeBackDistance(
          arrivalX,
          arrivalZ,
          forwardX,
          forwardZ,
          wantBack,
          targetBoxes,
          targetBounds,
        )
        t.rig = {
          startBack: Math.min(wantBack, clear),
          endBack: Math.min(landingEndDist, clear),
          boxes: targetBoxes,
          bounds: targetBounds,
        }
      }
      const rig = t.rig

      /** 落地段归一化进度（0 = 隧道段结束，1 = 落地完成） */
      const landP = phaseProgress(elapsed, TRAVEL_TUNNEL_END_SEC, TRAVEL_TOTAL_SEC)

      /** 把落地段某一进度的姿态写到相机上（position / rotation 一次到位） */
      const applyLandingPose = (p: number) => {
        const pose = evaluateLanding(rig, p, arrivalYaw, viewMode === 'third')
        let camX = arrivalX - forwardX * pose.back
        let camZ = arrivalZ - forwardZ * pose.back
        // 过肩横移与常态第三人称同一口径：被挡就折半收缩，绝不硬穿墙
        let lateral = pose.lateral
        while (lateral > 0.02) {
          const tx = camX + rightX * lateral
          const tz = camZ + rightZ * lateral
          if (!isBlocked(tx, tz, rig.boxes, CAMERA_COLLISION_RADIUS, rig.bounds)) {
            camX = tx
            camZ = tz
            break
          }
          lateral *= 0.5
        }
        camera.position.set(camX, pose.height, camZ)
        camera.rotation.order = 'YXZ'
        camera.rotation.set(0, pose.yaw, 0)
        return pose
      }

      // 中段：展厅静默切换（此刻画面层已完全不透明，切换过程不可见）
      if (!t.switched && elapsed >= TRAVEL_SWITCH_SEC && gate) {
        t.switched = true
        setHall(gate.targetHall)
        placePlayer(gate.arrival.x, gate.arrival.z, gate.arrival.yaw)
        setFocusId(null)
        setNearGateId(null)
        // 角色状态同步落到新入口，避免落地首帧角色从旧展厅"飞"过来
        vertical.current = { y: 0, velocity: 0, grounded: true }
        characterState.current.y = 0
        characterState.current.x = gate.arrival.x
        characterState.current.z = gate.arrival.z
        characterState.current.yaw = gate.arrival.yaw
        characterState.current.moving = false
        characterState.current.speed = 0
      }

      if (elapsed < TRAVEL_TUNNEL_END_SEC) {
        if (!t.switched) {
          // ---- 阶段一 0.00–0.90s：吸入门心，smootherstep 缓入缓出 ----
          const approachYaw = yawFromDir(coreX - t.fromX, coreZ - t.fromZ)
          const suck = smootherstep(phaseProgress(elapsed, 0, TRAVEL_SUCK_SEC))
          // 0.90–1.50s 在门心继续向前推进 1.2m，表现"穿过门"的距离感
          const push = smoothstep(phaseProgress(elapsed, TRAVEL_SUCK_SEC, TRAVEL_SWITCH_SEC))
          camera.position.set(
            lerp(t.fromX, coreX, suck) - gateNormalX * push * 1.2,
            lerp(t.fromY, coreY, suck) + push * 0.12,
            lerp(t.fromZ, coreZ, suck) - gateNormalZ * push * 1.2,
          )
          camera.rotation.order = 'YXZ'
          camera.rotation.set(0, t.fromYaw + shortestAngleDelta(t.fromYaw, approachYaw) * suck, 0)
        } else {
          // 已切换展厅但仍是隧道段：镜头停在落地段起点（画面不透明，肉眼不可见）
          applyLandingPose(0)
        }
        characterState.current.moving = false
        characterState.current.distance = 0
      } else {
        // ---- 阶段三 2.00–3.20s：穿出隧道口向前滑行站定 ----
        // 四条通道错峰（见 evaluateLanding）：视场角前 45% 收完、朝向 15%–80% 回正、
        // 纵向位移 smootherstep、高度与跟随距离 settleStep（末 25% 收缓形成减速站定）
        const pose = applyLandingPose(landP)
        viewDistance.current = pose.back
        characterState.current.distance = pose.back
        characterState.current.yaw = pose.yaw
        characterState.current.moving = false
        characterState.current.visible =
          viewMode === 'third' && pose.back > CHARACTER_HIDE_DISTANCE
      }

      // 视场角：吸入段拉开 → 隧道段轻微呼吸（两端包络为 0，无跳变）
      // → 落地段只在前 45% 内收完（错峰，不与朝向回正、高度下沉同频共振）
      let fov: number
      if (elapsed < TRAVEL_SUCK_SEC) {
        fov = lerp(FOV_BASE, FOV_PEAK, smootherstep(phaseProgress(elapsed, 0, TRAVEL_SUCK_SEC)))
      } else if (elapsed < TRAVEL_TUNNEL_END_SEC) {
        const envelope = Math.sin(
          Math.PI * phaseProgress(elapsed, TRAVEL_SUCK_SEC, TRAVEL_TUNNEL_END_SEC),
        )
        fov = FOV_PEAK + Math.sin(elapsed * 9) * 3 * envelope
      } else {
        fov = lerp(FOV_PEAK, FOV_BASE, smoothstep(phaseProgress(landP, 0, LANDING_FOV_SPAN)))
      }
      perspective.fov = fov
      perspective.updateProjectionMatrix()

      // 结束：把控制器缓存与相机姿态全部对齐到落地终值，再交回控制权
      if (elapsed >= TRAVEL_TOTAL_SEC) {
        const end = applyLandingPose(1)
        camera.updateMatrixWorld()
        // 玩家平面坐标对齐落点：否则下一帧常态控制会按旧坐标重新摆位，画面被拉回去
        playerPos.current.x = arrivalX
        playerPos.current.z = arrivalZ
        vertical.current = { y: 0, velocity: 0, grounded: true }
        viewDistance.current = landingEndDist
        // 避墙从"落地终值"柔性融回实时结果（0.35s），避免接管瞬间镜头抽动
        avoidBlend.current = { remain: AVOID_BLEND_SEC, from: end.back }
        // 落地后 0.4s 门冷却：刚落地的几帧不显示靠近提示、不响应 E
        gateCooldown.current = GATE_COOLDOWN_SEC
        characterState.current.x = arrivalX
        characterState.current.z = arrivalZ
        characterState.current.yaw = end.yaw
        characterState.current.distance = end.back
        characterState.current.moving = false
        characterState.current.speed = 0
        characterState.current.visible =
          viewMode === 'third' && end.back > CHARACTER_HIDE_DISTANCE
        t.active = false
        t.rig = null
        stopTravelClock()
        perspective.fov = FOV_BASE
        perspective.updateProjectionMatrix()
        // 清空按键表，防止穿梭期间按住的方向键在落地后立刻生效
        keys.current = {}
        if (controlsRef.current) {
          controlsRef.current.enabled = true
          // PointerLockControls 的鼠标增量是叠加在相机自身四元数上的，
          // 这里把它的内部欧拉（若与相机分离）同步成落地终值，确保第一帧可控时不被旧角度拉回
          const obj = controlsRef.current.object
          if (obj && obj !== camera && obj.rotation) obj.rotation.copy(camera.rotation)
        }
        completeTravel()
      }
      return
    }

    // ---------------- 常态控制 ----------------
    // 视角方向（含俯仰，用于摆放第三人称相机）与水平方向（用于移动/朝向）
    camera.getWorldDirection(lookDir)
    flatDir.copy(lookDir)
    flatDir.y = 0
    if (flatDir.lengthSq() < 1e-6) {
      flatDir.set(0, 0, -1)
    }
    flatDir.normalize()
    rightVec.crossVectors(flatDir, WORLD_UP).normalize()

    const k = keys.current
    let mx = 0
    let mz = 0
    if (k['w'] || k['arrowup']) {
      mx += flatDir.x
      mz += flatDir.z
    }
    if (k['s'] || k['arrowdown']) {
      mx -= flatDir.x
      mz -= flatDir.z
    }
    if (k['d'] || k['arrowright']) {
      mx += rightVec.x
      mz += rightVec.z
    }
    if (k['a'] || k['arrowleft']) {
      mx -= rightVec.x
      mz -= rightVec.z
    }

    const len = Math.hypot(mx, mz)
    const sprinting = Boolean(k['shift'])
    const speed = MOVE_SPEED * (sprinting ? SPRINT_SCALE : 1)
    const moving = locked && len > 0.0001

    if (moving) {
      const stepLen = speed * dt
      const next = tryMove(
        playerPos.current.x,
        playerPos.current.z,
        (mx / len) * stepLen,
        (mz / len) * stepLen,
        boxes,
        undefined,
        layout.bounds,
      )
      playerPos.current.x = next.x
      playerPos.current.z = next.z
    }

    // Semi-implicit jump integration uses the same bounded frame delta as movement/camera.
    if (vertical.current.y > 0 || vertical.current.velocity > 0) {
      vertical.current.velocity -= GRAVITY * dt
      vertical.current.y = Math.max(0, vertical.current.y + vertical.current.velocity * dt)
      if (vertical.current.y === 0) {
        vertical.current.velocity = 0
        vertical.current.grounded = true
      }
    }

    const pivotX = playerPos.current.x
    const pivotZ = playerPos.current.z

    // ---- 第一/第三人称平滑过渡 ----
    const targetDistance = viewMode === 'third' ? THIRD_PERSON_DISTANCE : 0
    viewDistance.current += (targetDistance - viewDistance.current) * (1 - Math.exp(-VIEW_BLEND_SPEED * dt))
    if (Math.abs(targetDistance - viewDistance.current) < 0.01) {
      viewDistance.current = targetDistance
    }
    const wanted = viewDistance.current

    // ---- 第三人称避墙：沿视线反方向步进探测，遇到障碍即收缩 ----
    let safeDistance = 0
    if (wanted > 0) {
      for (let probe = CAMERA_PROBE_STEP; probe <= wanted + 1e-6; probe += CAMERA_PROBE_STEP) {
        const cx = pivotX - lookDir.x * probe
        const cz = pivotZ - lookDir.z * probe
        if (isBlocked(cx, cz, boxes, CAMERA_COLLISION_RADIUS, layout.bounds)) break
        safeDistance = probe
      }
    }
    // 落地结束后的 0.35s：把距离从落地终值柔性融回实时避墙结果，
    // 避免"刚能操作的那一帧镜头被墙体/展台判断突然抽一下"
    if (avoidBlend.current.remain > 0) {
      avoidBlend.current.remain = Math.max(0, avoidBlend.current.remain - dt)
      const blend = smoothstep(1 - avoidBlend.current.remain / AVOID_BLEND_SEC)
      safeDistance = lerp(avoidBlend.current.from, safeDistance, blend)
    }

    // ---- 相机落位 ----
    let camX = pivotX - lookDir.x * safeDistance
    let camZ = pivotZ - lookDir.z * safeDistance
    let lateral = THIRD_PERSON_SHOULDER_OFFSET * (safeDistance / THIRD_PERSON_DISTANCE)
    while (lateral > 0.02) {
      const tx = camX + rightVec.x * lateral
      const tz = camZ + rightVec.z * lateral
      if (!isBlocked(tx, tz, boxes, CAMERA_COLLISION_RADIUS, layout.bounds)) {
        camX = tx
        camZ = tz
        break
      }
      lateral *= 0.5
    }
    const camY = Math.min(
      CAMERA_MAX_Y,
      Math.max(CAMERA_MIN_Y, EYE_HEIGHT + vertical.current.y - lookDir.y * safeDistance),
    )
    camera.position.set(camX, camY, camZ)

    // ---- 角色状态（供 Character 渲染，第一人称自动隐藏） ----
    characterState.current.x = pivotX
    characterState.current.y = vertical.current.y
    characterState.current.z = pivotZ
    characterState.current.yaw = Math.atan2(-flatDir.x, -flatDir.z)
    characterState.current.moving = moving
    characterState.current.speed = speed
    characterState.current.distance = safeDistance
    characterState.current.visible =
      viewMode === 'third' && safeDistance > CHARACTER_HIDE_DISTANCE

    // ---- 视线聚焦展品检测 ----
    const hallExhibits = getHallExhibits(hall)
    let bestId: string | null = null
    let bestDot = -Infinity
    for (let i = 0; i < hallExhibits.length; i += 1) {
      const exhibit = hallExhibits[i]
      const dx = exhibit.position[0] - pivotX
      const dz = exhibit.position[2] - pivotZ
      const dist = Math.hypot(dx, dz)
      if (dist > FOCUS_DISTANCE || dist < 0.001) continue
      const dot = (dx / dist) * flatDir.x + (dz / dist) * flatDir.z
      if (dot < FOCUS_DOT) continue
      if (dot > bestDot) {
        bestDot = dot
        bestId = exhibit.id
      }
    }
    if (bestId !== focusId) {
      setFocusId(bestId)
    }

    // ---- 时空门触发范围检测（门正面一侧 triggerRadius 内） ----
    // 落地后的 0.4s 冷却：这段时间内即使落点附近就是返程门，也不显示靠近提示、不响应 E，
    // 避免刚站定就被提示文字和交互打断
    if (gateCooldown.current > 0) {
      gateCooldown.current = Math.max(0, gateCooldown.current - dt)
      if (nearGateId) setNearGateId(null)
      return
    }
    let bestGate: string | null = null
    let bestGateDist = Infinity
    for (let i = 0; i < gates.length; i += 1) {
      const gate = gates[i]
      const dx = pivotX - gate.position[0]
      const dz = pivotZ - gate.position[2]
      const dist = Math.hypot(dx, dz)
      if (dist > gate.triggerRadius) continue
      // 只认门正面：按 rotationY 换算正面法线后投影，背面一侧不触发。
      // 前进门（rotationY=0）法线朝 +Z；入口区返程门（rotationY=π）法线朝 -Z。
      const front =
        dx * Math.sin(gate.rotationY) + dz * Math.cos(gate.rotationY)
      if (front < -0.2) continue
      if (dist < bestGateDist) {
        bestGateDist = dist
        bestGate = gate.id
      }
    }
    setNearGateId(bestGate)
  })

  return (
    <>
      <PointerLockControls
        ref={controlsRef}
        selector=".scene-canvas"
        pointerSpeed={POINTER_SPEED}
        onLock={() => setLocked(true)}
        onUnlock={() => setLocked(false)}
      />
      <Suspense fallback={null}>
        <Character stateRef={characterState} />
      </Suspense>
    </>
  )
}
