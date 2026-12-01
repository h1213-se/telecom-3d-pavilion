import { useEffect, useState } from 'react'
import { useExperience } from '../state/ExperienceContext'

/** 右上角工具条：进入漫游 / 视角切换 / 背景音乐 / 重置位置 / 操作说明 / 全屏 */
export function Toolbar() {
  const {
    requestReset,
    setHelpOpen,
    requestLock,
    viewMode,
    toggleViewMode,
    musicOn,
    toggleMusic,
  } = useExperience()
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else {
      void document.documentElement.requestFullscreen().catch(() => {
        /* 浏览器可能拒绝，静默失败 */
      })
    }
  }

  const isThird = viewMode === 'third'

  return (
    <div
      className="toolbar ui-interactive"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button type="button" className="btn" onClick={requestLock} title="锁定鼠标进入漫游">
        进入漫游
      </button>
      <button
        type="button"
        className={`btn${isThird ? ' btn--on' : ''}`}
        onClick={toggleViewMode}
        title={isThird ? '当前第三人称，点击切到第一人称（快捷键 V）' : '当前第一人称，点击切到第三人称（快捷键 V）'}
        aria-pressed={isThird}
      >
        <span className="btn__ico" aria-hidden="true">{isThird ? '◉' : '◍'}</span>
        视角：{isThird ? '第三人称' : '第一人称'}
      </button>
      <button
        type="button"
        className={`btn${musicOn ? ' btn--on' : ' is-off'}`}
        onClick={toggleMusic}
        title={musicOn ? '背景音乐开启，点击静音（快捷键 M）' : '背景音乐已静音，点击恢复（快捷键 M）'}
        aria-pressed={musicOn}
      >
        <span className="btn__ico" aria-hidden="true">{musicOn ? '♪' : '♪̸'}</span>
        音乐：{musicOn ? '开' : '关'}
      </button>
      <button
        type="button"
        className="btn"
        onClick={() => {
          requestReset()
        }}
        title="回到入口起点（快捷键 R）"
      >
        重置位置
      </button>
      <button type="button" className="btn" onClick={() => setHelpOpen(true)} title="查看操作说明">
        操作说明
      </button>
      <button type="button" className="btn" onClick={toggleFullscreen} title="切换全屏">
        {isFullscreen ? '退出全屏' : '全屏'}
      </button>
    </div>
  )
}
