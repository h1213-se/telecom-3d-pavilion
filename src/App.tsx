import { ExperienceProvider, useExperience } from './state/ExperienceContext'
import { SceneCanvas } from './scene/SceneCanvas'
import { TopBar, GateHint } from './ui/TopBar'
import { HallNav, ZoneSummary } from './ui/HallNav'
import { Toolbar } from './ui/Toolbar'
import { BottomHint } from './ui/BottomHint'
import { ExhibitPanel } from './ui/ExhibitPanel'
import { HelpModal } from './ui/HelpModal'
import { TravelOverlay } from './ui/TravelOverlay'

/** 覆盖在 3D 画布之上的界面层 */
function Overlay() {
  const { locked, activeExhibitId, helpOpen, traveling } = useExperience()

  return (
    <div className={`ui-layer${locked ? ' is-locked' : ''}`}>
      <TopBar />
      <HallNav />
      <ZoneSummary />
      <Toolbar />
      <BottomHint />
      <GateHint />

      {!locked && !activeExhibitId && !helpOpen && !traveling && (
        <div className="lock-hint">
          <span className="lock-hint__ring" />
          <span className="lock-hint__text">点击画面进入第一人称漫游</span>
        </div>
      )}

      <ExhibitPanel />
      <HelpModal />
      <TravelOverlay />
    </div>
  )
}

export default function App() {
  return (
    <ExperienceProvider>
      <div className="app">
        <SceneCanvas />
        <Overlay />
      </div>
    </ExperienceProvider>
  )
}
