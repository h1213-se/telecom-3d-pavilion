import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { ExperienceState, HallId, HallSwitchSignal, ViewMode } from '../types'
import { getAmbientMusic } from '../audio/ambientMusic'
import { getGateById } from '../data/halls'

interface ExperienceApi extends ExperienceState {
  setLocked: (locked: boolean) => void
  setFocusId: (id: string | null) => void
  openExhibit: (id: string) => void
  closeExhibit: () => void
  setHelpOpen: (open: boolean) => void
  requestReset: () => void
  /** 请求锁定指针（进入漫游） */
  requestLock: () => void
  /** 注册锁定/解锁的执行器，由 3D 场景侧注入 */
  bindLockController: (fn: (() => void) | null) => void
  /** 直接设置视角模式（第一人称 / 第三人称） */
  setViewMode: (mode: ViewMode) => void
  /** 在第一人称与第三人称之间切换（V 键 / 工具栏按钮） */
  toggleViewMode: () => void
  /** 设置背景音乐开关 */
  setMusicOn: (on: boolean) => void
  /** 切换背景音乐开关 */
  toggleMusic: () => void
  /** 设置当前所在展厅（穿梭序列内由场景层在切换时刻调用） */
  setHall: (hall: HallId) => void
  /** 导航点击直接切厅：更新展厅并下发一次切换信号（场景层负责落点） */
  requestHallSwitch: (hall: HallId) => void
  /** 场景层上报当前是否站在某扇门的触发范围内 */
  setNearGateId: (id: string | null) => void
  /** 发起一次时空穿梭（E 键 / 门前景） */
  requestTravel: () => void
  /** 穿梭序列结束：恢复控制、复原音乐 */
  completeTravel: () => void
}

const ExperienceContext = createContext<ExperienceApi | null>(null)

export function ExperienceProvider({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState(false)
  const [hall, setHall] = useState<HallId>('evolution')
  const [focusId, setFocusId] = useState<string | null>(null)
  const [activeExhibitId, setActiveExhibitId] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [resetSignal, setResetSignal] = useState(0)
  // 默认第三人称（可见角色），按 V 或工具栏按钮切到第一人称
  const [viewMode, setViewMode] = useState<ViewMode>('third')
  const [musicOn, setMusicOn] = useState(true)
  // 时空穿梭状态
  const [nearGateId, setNearGateId] = useState<string | null>(null)
  const [traveling, setTraveling] = useState(false)
  const [travelGateId, setTravelGateId] = useState<string | null>(null)
  const [hallSwitch, setHallSwitch] = useState<HallSwitchSignal | null>(null)
  const switchSeq = useRef(0)

  // 指针锁定需要在 3D 场景内调用 controls.lock()，此处通过回调桥接
  const [lockFn, setLockFn] = useState<{ fn: (() => void) | null }>({ fn: null })

  const bindLockController = useCallback((fn: (() => void) | null) => {
    setLockFn({ fn })
  }, [])

  const requestLock = useCallback(() => {
    lockFn.fn?.()
  }, [lockFn])

  const openExhibit = useCallback((id: string) => {
    setActiveExhibitId(id)
    // 详情面板需要鼠标操作，打开时必须显式解除指针锁定，
    // 避免出现"面板已打开但 document.pointerLockElement 仍是 canvas"的状态。
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock()
    }
    setLocked(false)
  }, [])

  const closeExhibit = useCallback(() => {
    setActiveExhibitId(null)
  }, [])

  const requestReset = useCallback(() => {
    setResetSignal((v) => v + 1)
  }, [])

  const toggleViewMode = useCallback(() => {
    setViewMode((mode) => (mode === 'third' ? 'first' : 'third'))
  }, [])

  const toggleMusic = useCallback(() => {
    setMusicOn((on) => !on)
  }, [])

  /** 导航点击：直接切到目标展厅的入口落点（无需走穿梭门） */
  const requestHallSwitch = useCallback((target: HallId) => {
    switchSeq.current += 1
    setHall(target)
    setActiveExhibitId(null)
    setFocusId(null)
    setNearGateId(null)
    setHallSwitch({ hall: target, seq: switchSeq.current })
  }, [])

  /** 发起穿梭：只有站在门前方触发范围内且未在穿梭中时有效 */
  const requestTravel = useCallback(() => {
    if (traveling) return
    const gate = getGateById(nearGateId)
    if (!gate) return
    setTravelGateId(gate.id)
    setTraveling(true)
    setFocusId(null)
    getAmbientMusic().setTravelMode(true)
  }, [nearGateId, traveling])

  const completeTravel = useCallback(() => {
    setTraveling(false)
    setTravelGateId(null)
    setNearGateId(null)
    getAmbientMusic().setTravelMode(false)
  }, [])

  /**
   * 背景音乐：受浏览器自动播放策略限制，AudioContext 必须在用户手势中创建/恢复，
   * 因此监听首次（及后续）指针点击与按键来启动，启动后由引擎自身做幂等处理。
   * 监听常驻：若浏览器把上下文挂起，下一次手势可自动恢复。
   */
  useEffect(() => {
    const engine = getAmbientMusic()
    const start = () => {
      void engine.ensureStarted()
    }
    window.addEventListener('pointerdown', start, true)
    window.addEventListener('keydown', start)
    return () => {
      window.removeEventListener('pointerdown', start, true)
      window.removeEventListener('keydown', start)
    }
  }, [])

  /** 静音状态同步到音频引擎（会话内保持，不写持久化存储） */
  useEffect(() => {
    getAmbientMusic().setMuted(!musicOn)
  }, [musicOn])

  const value = useMemo<ExperienceApi>(
    () => ({
      locked,
      hall,
      focusId,
      activeExhibitId,
      helpOpen,
      resetSignal,
      viewMode,
      musicOn,
      nearGateId,
      traveling,
      travelGateId,
      hallSwitch,
      setLocked,
      setHall,
      setFocusId,
      openExhibit,
      closeExhibit,
      setHelpOpen,
      requestReset,
      requestLock,
      bindLockController,
      setViewMode,
      toggleViewMode,
      setMusicOn,
      toggleMusic,
      requestHallSwitch,
      setNearGateId,
      requestTravel,
      completeTravel,
    }),
    [
      locked,
      hall,
      focusId,
      activeExhibitId,
      helpOpen,
      resetSignal,
      viewMode,
      musicOn,
      nearGateId,
      traveling,
      travelGateId,
      hallSwitch,
      openExhibit,
      closeExhibit,
      requestReset,
      requestLock,
      bindLockController,
      toggleViewMode,
      toggleMusic,
      requestHallSwitch,
      requestTravel,
      completeTravel,
    ],
  )

  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>
}

export function useExperience(): ExperienceApi {
  const ctx = useContext(ExperienceContext)
  if (!ctx) {
    throw new Error('useExperience 必须在 ExperienceProvider 内部使用')
  }
  return ctx
}
