import { useRef } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Exhibit } from '../types'
import { ExhibitModel } from './models'
import { useExperience } from '../state/ExperienceContext'

/**
 * 展品展台组件
 * ------------------------------------------------------------
 * 结构：圆柱基座 + 发光台面 + 动态光环 + 程序化展品模型 + 3D 铭牌。
 * 选中态（视线聚焦）时台面与光环高亮，提示按左键查看详情。
 */
export function ExhibitStand({ exhibit }: { exhibit: Exhibit }) {
  const { focusId, openExhibit } = useExperience()
  const focused = focusId === exhibit.id

  const ringRef = useRef<THREE.Mesh>(null)
  const haloRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.6
    }
    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = focused ? 0.28 + Math.sin(t * 3) * 0.08 : 0.1
    }
  })

  return (
    <group position={exhibit.position} rotation={[0, exhibit.rotationY, 0]}>
      {/* 基座下段 */}
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.55, 1.62, 0.22, 56]} />
        <meshStandardMaterial color="#0e1726" metalness={0.75} roughness={0.35} />
      </mesh>
      {/* 基座中段（发光腰线） */}
      <mesh position={[0, 0.235, 0]}>
        <cylinderGeometry args={[1.52, 1.52, 0.05, 56]} />
        <meshStandardMaterial
          color={focused ? '#ffcf6b' : '#2f6fb0'}
          emissive={focused ? '#ffb347' : '#1f5f9f'}
          emissiveIntensity={focused ? 2 : 0.7}
        />
      </mesh>
      {/* 台面 */}
      <mesh position={[0, 0.28, 0]} receiveShadow>
        <cylinderGeometry args={[1.5, 1.5, 0.05, 56]} />
        <meshStandardMaterial color="#152134" metalness={0.82} roughness={0.28} />
      </mesh>
      {/* 动态光环 */}
      <mesh ref={ringRef} position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.28, 1.44, 72, 1, 0, Math.PI * 1.5]} />
        <meshBasicMaterial
          color={focused ? '#ffd27a' : '#3fa9ff'}
          transparent
          opacity={focused ? 0.95 : 0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* 地面光晕 */}
      <mesh ref={haloRef} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.0, 56]} />
        <meshBasicMaterial color={focused ? '#ffcf6b' : '#2f8fd0'} transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* 展品模型 */}
      <group position={[0, 0.32, 0]}>
        <ExhibitModel model={exhibit.model} />
      </group>

      {/* 3D 铭牌 */}
      <Html
        position={[0, 0.55, 1.72]}
        center
        distanceFactor={7.5}
        zIndexRange={[20, 0]}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        <div className={`exhibit-tag${focused ? ' is-focused' : ''}`}>
          <span className="exhibit-tag__zone">展品 · {exhibit.zone} 区</span>
          <strong className="exhibit-tag__name">{exhibit.name}</strong>
          <span className="exhibit-tag__hint">
            {focused ? '按住鼠标左键查看详情' : exhibit.subtitle}
          </span>
        </div>
      </Html>

      {/* 交互热区（射线命中即可打开，鼠标未锁定时的点击兜底） */}
      <mesh
        position={[0, 1.1, 0]}
        visible={false}
        onClick={(e) => {
          e.stopPropagation()
          openExhibit(exhibit.id)
        }}
      >
        <boxGeometry args={[3.0, 2.4, 3.0]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  )
}
