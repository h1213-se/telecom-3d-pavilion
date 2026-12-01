import { useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { TimeGateConfig } from '../types'
import { useExperience } from '../state/ExperienceContext'

/**
 * 时空穿梭门（环形门体）
 * ------------------------------------------------------------
 * 组成：
 *   1) 外框环：金属质感的粗圆环，承担"门框"轮廓；
 *   2) 发光圆环：贴合门内圈的细发光环，颜色取门的强调色；
 *   3) 旋转能量环带：两段不同速度、不同半径的弧段，绕门轴反向旋转；
 *   4) 内侧流动光幕：半透明加色圆面 + 三圈由内向外扩散的光环；
 *   5) 吸入粒子：在门前沿锥形区域螺旋式被吸向门心，循环复位；
 *   6) 门柱与地面光晕：让门体与墙面、地面产生连接感。
 * 全部为程序化几何体，无外部模型与贴图。
 */
const PARTICLE_COUNT = 96
const CENTER_Y = 2.15

interface ParticleSeed {
  angle: number
  radius: number
  phase: number
  speed: number
  lift: number
}

export function TimeGate({ gate }: { gate: TimeGateConfig }) {
  const { nearGateId, travelGateId } = useExperience()
  const near = nearGateId === gate.id
  const active = travelGateId === gate.id

  const coreRingRef = useRef<THREE.Mesh>(null)
  const bandARef = useRef<THREE.Mesh>(null)
  const bandBRef = useRef<THREE.Mesh>(null)
  const curtainRef = useRef<THREE.Mesh>(null)
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([])
  const haloRef = useRef<THREE.Mesh>(null)
  const pointsRef = useRef<THREE.Points>(null)

  const accent = gate.accent

  // 吸入粒子：几何体与种子数据一次生成，逐帧更新位置与亮度
  const { positions, colors, seeds } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const colors = new Float32Array(PARTICLE_COUNT * 3)
    const seeds: ParticleSeed[] = []
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      seeds.push({
        angle: Math.random() * Math.PI * 2,
        radius: 2.2 + Math.random() * 1.6,
        phase: Math.random(),
        speed: 0.16 + Math.random() * 0.2,
        lift: (Math.random() - 0.5) * 0.9,
      })
      positions[i * 3] = 0
      positions[i * 3 + 1] = CENTER_Y
      positions[i * 3 + 2] = 0.4
      colors[i * 3] = 0.4
      colors[i * 3 + 1] = 0.9
      colors[i * 3 + 2] = 1
    }
    return { positions, colors, seeds }
  }, [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    const boost = active ? 2.4 : near ? 1.25 : 1

    if (coreRingRef.current) {
      const mat = coreRingRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = Math.min(1, 0.62 + Math.sin(t * 2.2) * 0.16 * boost)
    }
    if (bandARef.current) {
      bandARef.current.rotation.z = t * 0.85 * boost
    }
    if (bandBRef.current) {
      bandBRef.current.rotation.z = -t * 1.35 * boost
    }
    if (curtainRef.current) {
      const mat = curtainRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = Math.min(0.62, (0.16 + Math.sin(t * 1.6) * 0.045) * boost)
      curtainRef.current.rotation.z = t * 0.22
    }
    // 由内向外扩散的光环：三段相位错开循环
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return
      const p = (t * 0.42 + index / 3) % 1
      const scale = 0.16 + p * 0.9
      mesh.scale.set(scale, scale, scale)
      const mat = mesh.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - p) * (active ? 0.5 : near ? 0.34 : 0.22)
    })
    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.1 + Math.sin(t * 1.6) * 0.03 + (near || active ? 0.1 : 0)
    }

    // 粒子螺旋吸入
    const geo = pointsRef.current?.geometry
    if (geo) {
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute
      const colAttr = geo.getAttribute('color') as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      const colArr = colAttr.array as Float32Array
      const step = Math.min(delta, 0.06) * boost
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const seed = seeds[i]
        let p = seed.phase + t * seed.speed * 0.55 * boost
        p = p - Math.floor(p)
        // 越接近门心越亮、越靠前
        const radius = seed.radius * (1 - p)
        const angle = seed.angle + p * 2.6
        arr[i * 3] = Math.cos(angle) * radius
        arr[i * 3 + 1] = CENTER_Y + Math.sin(angle) * radius * 0.92 + seed.lift * p
        arr[i * 3 + 2] = 0.62 - p * 0.55
        const glow = 0.25 + p * 0.75
        colArr[i * 3] = glow * 0.55
        colArr[i * 3 + 1] = glow * 0.95
        colArr[i * 3 + 2] = glow
      }
      posAttr.needsUpdate = true
      colAttr.needsUpdate = true
      void step
    }
  })

  return (
    <group position={gate.position} rotation={[0, gate.rotationY, 0]}>
      {/* 地面光晕 */}
      <mesh ref={haloRef} position={[0, 0.014, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.0, 56]} />
        <meshBasicMaterial color={accent} transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* 门体（竖直放置在门口，圆心抬到人眼偏上） */}
      <group position={[0, CENTER_Y, 0]}>
        {/* 外框环 */}
        <mesh>
          <torusGeometry args={[2.02, 0.17, 14, 72]} />
          <meshStandardMaterial
            color="#0b1626"
            emissive={accent}
            emissiveIntensity={0.5}
            metalness={0.85}
            roughness={0.32}
          />
        </mesh>
        {/* 发光内圈 */}
        <mesh ref={coreRingRef}>
          <torusGeometry args={[1.86, 0.055, 10, 80]} />
          <meshBasicMaterial color={accent} transparent opacity={0.7} depthWrite={false} />
        </mesh>
        {/* 旋转能量环带 A */}
        <mesh ref={bandARef}>
          <torusGeometry args={[1.64, 0.022, 8, 72, Math.PI * 1.15]} />
          <meshBasicMaterial
            color="#e8fbff"
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* 旋转能量环带 B（反向、更细） */}
        <mesh ref={bandBRef}>
          <torusGeometry args={[1.42, 0.014, 8, 64, Math.PI * 0.8]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0.7}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* 内侧流动光幕 */}
        <mesh ref={curtainRef}>
          <circleGeometry args={[1.84, 64]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={0.18}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        {/* 扩散光环 x3 */}
        {[0, 1, 2].map((index) => (
          <mesh
            key={index}
            ref={(node) => {
              pulseRefs.current[index] = node
            }}
          >
            <ringGeometry args={[1.5, 1.62, 64]} />
            <meshBasicMaterial
              color="#dff9ff"
              transparent
              opacity={0.2}
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
      </group>

      {/* 吸入粒子 */}
      <points ref={pointsRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          vertexColors
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      {/* 门柱 */}
      {[-2.55, 2.55].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.75, 0]} castShadow>
            <boxGeometry args={[0.42, 3.5, 0.5]} />
            <meshStandardMaterial color="#0a1524" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.75, 0.27]}>
            <boxGeometry args={[0.08, 3.2, 0.03]} />
            <meshBasicMaterial color={accent} transparent opacity={0.85} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {/* 门顶铭牌 */}
      <Html
        position={[0, 4.5, 0.35]}
        center
        distanceFactor={9}
        zIndexRange={[20, 0]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div className={`gate-tag${near ? ' is-near' : ''}`} style={{ borderColor: accent }}>
          <strong className="gate-tag__name">{gate.name}</strong>
          <span className="gate-tag__hint">{near ? gate.hint : 'TIME PORTAL · 时空穿梭门'}</span>
        </div>
      </Html>
    </group>
  )
}
