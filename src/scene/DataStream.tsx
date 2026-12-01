import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * 金色数据流
 * ------------------------------------------------------------
 * 用 Points 实现的悬浮粒子带，沿参观动线（+z → -z）缓慢流动，
 * 叠加在深邃的蓝色空间中，形成"信息在展厅中穿行"的视觉暗示。
 */
const COUNT = 240
const DEFAULT_Z_MIN = -33
const DEFAULT_Z_MAX = 33

export interface DataStreamProps {
  /** 粒子流动区间与横向幅度随所在展厅尺寸收敛，避免粒子串到墙外 */
  zMin?: number
  zMax?: number
  spreadX?: number
  maxY?: number
}

export function DataStream({
  zMin = DEFAULT_Z_MIN,
  zMax = DEFAULT_Z_MAX,
  spreadX = 30,
  maxY = 6,
}: DataStreamProps) {
  const pointsRef = useRef<THREE.Points>(null)

  const { positions, speeds, baseY } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3)
    const speeds = new Float32Array(COUNT)
    const baseY = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i += 1) {
      const x = (Math.random() - 0.5) * spreadX
      const y = 0.5 + Math.random() * Math.max(1, maxY - 0.5)
      const z = zMin + Math.random() * (zMax - zMin)
      positions[i * 3] = x
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = z
      speeds[i] = 0.6 + Math.random() * 1.8
      baseY[i] = y
    }
    return { positions, speeds, baseY }
  }, [zMin, zMax, spreadX, maxY])

  useFrame((state, delta) => {
    const geo = pointsRef.current?.geometry
    if (!geo) return
    const attr = geo.getAttribute('position') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime

    for (let i = 0; i < COUNT; i += 1) {
      const zi = i * 3 + 2
      arr[zi] -= speeds[i] * step * 2.6
      if (arr[zi] < zMin) {
        arr[zi] = zMax
        arr[i * 3] = (Math.random() - 0.5) * spreadX
      }
      // 轻微上下浮动，避免粒子带看起来像刚性平移
      arr[i * 3 + 1] = baseY[i] + Math.sin(t * 0.8 + i * 0.35) * 0.12
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ffcf6b"
        size={0.08}
        sizeAttenuation
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

