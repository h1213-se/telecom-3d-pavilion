import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { HallId } from '../types'
import { getHallExhibits } from '../data/exhibits'
import { HALL_LAYOUTS, getHallGates } from '../data/halls'
import { useExperience } from '../state/ExperienceContext'
import { Pavilion } from './Pavilion'
import { ExhibitStand } from './ExhibitStand'
import { DataStream } from './DataStream'
import { TimeGate } from './TimeGate'
import { PlayerController, SPAWN } from './PlayerController'

/** 场景底色与雾效：随展厅切换（组网厅冷青黑 / 应用厅暖褐黑 / 未来厅深紫黑） */
const HALL_BACKGROUND: Record<HallId, string> = {
  evolution: '#03060f',
  network: '#020b12',
  application: '#0d0704',
  future: '#050310',
}

function HallEnvironment({ hall }: { hall: HallId }) {
  const { scene } = useThree()

  useEffect(() => {
    const color = new THREE.Color(HALL_BACKGROUND[hall])
    scene.background = color
    scene.fog = new THREE.Fog(color.getHex(), 26, 96)
    return () => {
      scene.fog = null
    }
  }, [hall, scene])

  return null
}

/**
 * 3D 画布容器：负责渲染器设置、雾效与场景装配。
 * 场景内容随当前展厅（hall）切换：建筑、展台、时空门全部按厅装配。
 */
export function SceneCanvas() {
  const { hall } = useExperience()
  const layout = HALL_LAYOUTS[hall]
  const exhibits = getHallExhibits(hall)
  const gates = getHallGates(hall)

  // 数据流粒子按当前展厅尺寸收敛，避免串到墙外或穿过天花
  const spreadX = Math.max(6, layout.bounds.maxX - layout.bounds.minX - 2)
  const maxY = layout.size.height - 0.4

  return (
    <Canvas
      className="scene-canvas"
      // Keep high-DPI rendering bounded: the full pavilion is shader- and fill-heavy,
      // and rendering at 1.75x DPR can multiply the pixel workload by more than 3x.
      dpr={[1, 1.25]}
      camera={{ fov: 72, near: 0.1, far: 260, position: [SPAWN.x, SPAWN.y, SPAWN.z] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <HallEnvironment hall={hall} />
      <Suspense fallback={null}>
        <Pavilion layout={layout} />
        {exhibits.map((exhibit) => (
          <ExhibitStand key={exhibit.id} exhibit={exhibit} />
        ))}
        {gates.map((gate) => (
          <TimeGate key={gate.id} gate={gate} />
        ))}
        <DataStream
          zMin={layout.bounds.minZ + 0.6}
          zMax={layout.bounds.maxZ - 0.6}
          spreadX={spreadX}
          maxY={maxY}
        />
      </Suspense>
      <PlayerController />
    </Canvas>
  )
}
