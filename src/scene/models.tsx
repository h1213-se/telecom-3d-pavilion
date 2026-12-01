import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { ModelKey } from '../types'
import {
  AccessNode,
  CoreRouter,
  FtthOnt,
  MetroExchange,
  ProtocolStack,
} from './modelsNetwork'
import { APPLICATION_MODELS } from './modelsApplication'
import { FUTURE_MODELS } from './modelsFuture'

/**
 * 程序化展品模型库
 * ------------------------------------------------------------
 * 全部使用 Three.js 基础几何体拼装（Box / Cylinder / Sphere / Torus / Ring），
 * 不加载任何外部 glTF、贴图或字体，保证离线可运行、不会出现加载失败。
 * 模型统一以展台顶面为原点，整体尺度控制在 2m 以内。
 */

/* ------------------------------------------------------------------ */
/* 1. 磁石式手摇电话机                                                 */
/* ------------------------------------------------------------------ */
function HandcrankPhone() {
  const crankRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (crankRef.current) {
      crankRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.2) * 0.9
    }
  })

  return (
    <group>
      {/* 木质箱体 */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[1.05, 0.62, 0.62]} />
        <meshStandardMaterial color="#6a4527" metalness={0.12} roughness={0.78} />
      </mesh>
      {/* 前面板 */}
      <mesh position={[0, 0.36, 0.325]}>
        <boxGeometry args={[0.72, 0.4, 0.02]} />
        <meshStandardMaterial color="#38271a" metalness={0.2} roughness={0.6} />
      </mesh>
      {/* 铭牌 */}
      <mesh position={[0, 0.5, 0.34]}>
        <boxGeometry args={[0.34, 0.08, 0.008]} />
        <meshStandardMaterial color="#b08d4a" metalness={0.9} roughness={0.3} />
      </mesh>
      {/* 四角支脚 */}
      {[
        [-0.42, -0.22],
        [0.42, -0.22],
        [-0.42, 0.22],
        [0.42, 0.22],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.03, z]}>
          <cylinderGeometry args={[0.05, 0.05, 0.06, 10]} />
          <meshStandardMaterial color="#2c1c10" roughness={0.9} />
        </mesh>
      ))}

      {/* 手摇曲柄（持续摆动，表示振铃动作） */}
      <group ref={crankRef} position={[-0.56, 0.4, 0]}>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.03, 0.2, 0.05]} />
          <meshStandardMaterial color="#9aa4b4" metalness={0.85} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.21, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.16, 12]} />
          <meshStandardMaterial color="#3b2a1c" roughness={0.7} />
        </mesh>
      </group>

      {/* 听筒：横卧在挂叉上 */}
      <group position={[0, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.032, 0.032, 0.4, 12]} />
          <meshStandardMaterial color="#1c1c20" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.085, 0.055, 0.1, 16]} />
          <meshStandardMaterial color="#111114" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.075, 0.05, 0.1, 16]} />
          <meshStandardMaterial color="#111114" roughness={0.5} />
        </mesh>
      </group>
      {/* 挂叉 */}
      {[-0.16, 0.16].map((x, i) => (
        <mesh key={i} position={[x, 0.66, 0]}>
          <boxGeometry args={[0.04, 0.05, 0.16]} />
          <meshStandardMaterial color="#8d7442" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}

      {/* 两个铃铛 */}
      {[-0.22, 0.22].map((x, i) => (
        <mesh key={i} position={[x, 0.68, -0.16]}>
          <cylinderGeometry args={[0.09, 0.09, 0.04, 18]} />
          <meshStandardMaterial color="#c9a24a" metalness={0.95} roughness={0.25} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 2. 莫尔斯电报机                                                     */
/* ------------------------------------------------------------------ */
function MorseTelegraph() {
  const wheelRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (wheelRef.current) {
      wheelRef.current.rotation.z = state.clock.elapsedTime * 0.6
    }
  })

  return (
    <group>
      {/* 木质底座 */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[1.3, 0.14, 0.82]} />
        <meshStandardMaterial color="#5b3d24" metalness={0.1} roughness={0.8} />
      </mesh>
      {/* 电键底座 */}
      <mesh position={[-0.36, 0.18, 0.12]}>
        <boxGeometry args={[0.34, 0.08, 0.26]} />
        <meshStandardMaterial color="#20242c" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* 电键杠杆 */}
      <group position={[-0.36, 0.24, 0.12]} rotation={[0, 0, 0.16]}>
        <mesh>
          <boxGeometry args={[0.36, 0.028, 0.05]} />
          <meshStandardMaterial color="#b9c0cc" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0.13, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 16]} />
          <meshStandardMaterial color="#0f1116" roughness={0.5} />
        </mesh>
      </group>
      {/* 电磁铁双线圈 */}
      {[-0.02, 0.2].map((z, i) => (
        <group key={i} position={[0.18, 0.36, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.09, 0.09, 0.36, 20]} />
            <meshStandardMaterial color="#8a6a3a" metalness={0.7} roughness={0.45} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.092, 0.008, 8, 22]} />
            <meshStandardMaterial color="#c99a4a" metalness={0.9} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* 收报机立柱 */}
      <mesh position={[0.44, 0.42, -0.06]}>
        <boxGeometry args={[0.08, 0.56, 0.5]} />
        <meshStandardMaterial color="#2b2f38" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* 纸带轮 */}
      <mesh ref={wheelRef} position={[0.44, 0.42, 0.24]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.05, 30]} />
        <meshStandardMaterial color="#e6e2d6" metalness={0.05} roughness={0.85} />
      </mesh>
      {/* 纸带 */}
      <mesh position={[0.44, 0.22, 0.24]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.16, 0.3, 0.004]} />
        <meshStandardMaterial color="#efe9d8" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* 接线柱 */}
      {[
        [-0.5, 0.16, 0.35],
        [-0.3, 0.16, 0.35],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.02, 0.02, 0.06, 10]} />
          <meshStandardMaterial color="#d0a94e" metalness={0.95} roughness={0.2} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 3. 明线载波线路                                                     */
/* ------------------------------------------------------------------ */
function CarrierLine() {
  const pulseRef = useRef<THREE.Mesh>(null)
  const zPositions = [-0.12, 0.12]

  useFrame((state) => {
    if (pulseRef.current) {
      const t = (state.clock.elapsedTime * 0.7) % 1
      pulseRef.current.position.x = -1.15 + t * 2.3
      pulseRef.current.position.y = 3.02 + Math.sin(t * Math.PI) * -0.06
    }
  })

  return (
    <group>
      {/* 基座 */}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[2.6, 0.12, 0.5]} />
        <meshStandardMaterial color="#1a2230" metalness={0.5} roughness={0.6} />
      </mesh>
      {/* 两根电杆 */}
      {[-1.2, 1.2].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 3.1, 14]} />
            <meshStandardMaterial color="#7a6a52" roughness={0.85} />
          </mesh>
          {/* 横担 */}
          <mesh position={[0, 2.86, 0]}>
            <boxGeometry args={[0.12, 0.07, 0.72]} />
            <meshStandardMaterial color="#4a4034" roughness={0.8} />
          </mesh>
          {/* 瓷绝缘子 */}
          {zPositions.map((z, j) => (
            <mesh key={j} position={[0, 2.95, z]}>
              <cylinderGeometry args={[0.04, 0.05, 0.12, 12]} />
              <meshStandardMaterial color="#dfe6ee" roughness={0.35} metalness={0.15} />
            </mesh>
          ))}
        </group>
      ))}
      {/* 跨越导线 */}
      {zPositions.map((z, i) => (
        <mesh key={i} position={[0, 3.0, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 2.3, 8]} />
          <meshStandardMaterial color="#c8a45c" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
      {/* 载波信号脉冲（示意） */}
      <mesh ref={pulseRef} position={[-1.15, 3.02, 0.12]}>
        <sphereGeometry args={[0.055, 14, 14]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
      {/* 载波机机箱 */}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[0.9, 0.6, 0.42]} />
        <meshStandardMaterial color="#26303f" metalness={0.65} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.42, 0.22]}>
        <boxGeometry args={[0.76, 0.04, 0.01]} />
        <meshStandardMaterial color="#3fa9ff" emissive="#3fa9ff" emissiveIntensity={1.4} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 4. 程控数字交换机                                                   */
/* ------------------------------------------------------------------ */
function ProgramSwitch() {
  const lights = useMemo(() => {
    const arr: { pos: [number, number, number]; on: boolean }[] = []
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        arr.push({
          pos: [-0.36 + col * 0.144, 1.9 - row * 0.18, 0.372],
          on: (row + col) % 3 !== 0,
        })
      }
    }
    return arr
  }, [])

  const ledRef = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (ledRef.current) {
      const flicker = 0.75 + Math.sin(state.clock.elapsedTime * 4) * 0.25
      ledRef.current.children.forEach((c) => {
        const mat = (c as THREE.Mesh).material as THREE.MeshStandardMaterial
        if (mat) mat.emissiveIntensity = flicker
      })
    }
  })

  return (
    <group>
      {/* 机柜主体 */}
      <mesh position={[0, 1.06, 0]}>
        <boxGeometry args={[1.12, 2.12, 0.68]} />
        <meshStandardMaterial color="#2a3342" metalness={0.72} roughness={0.4} />
      </mesh>
      {/* 前面板 */}
      <mesh position={[0, 1.06, 0.35]}>
        <boxGeometry args={[0.96, 1.92, 0.02]} />
        <meshStandardMaterial color="#111722" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* 板卡分隔条 */}
      {[0.62, 0.0, -0.62].map((y, i) => (
        <mesh key={i} position={[0, 1.06 + y, 0.365]}>
          <boxGeometry args={[0.98, 0.014, 0.016]} />
          <meshStandardMaterial color="#3b4a5f" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      {/* 运行指示灯 */}
      <group ref={ledRef}>
        {lights.map((l, i) => (
          <mesh key={i} position={l.pos}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshStandardMaterial
              color={l.on ? '#6fe08a' : '#e0603f'}
              emissive={l.on ? '#36d16a' : '#ff5232'}
              emissiveIntensity={1}
            />
          </mesh>
        ))}
      </group>
      {/* 顶部发光边 */}
      <mesh position={[0, 2.14, 0]}>
        <boxGeometry args={[1.14, 0.04, 0.7]} />
        <meshStandardMaterial color="#1d4f8f" emissive="#2f8fd0" emissiveIntensity={1.2} />
      </mesh>
      {/* 底座 */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[1.2, 0.1, 0.76]} />
        <meshStandardMaterial color="#161c26" metalness={0.6} roughness={0.5} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 5. 光纤传输链路                                                     */
/* ------------------------------------------------------------------ */
function FiberLink() {
  const particle = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    if (particle.current) {
      const t = (state.clock.elapsedTime * 0.55) % 1
      particle.current.position.x = -0.85 + t * 1.7
      const mat = particle.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.35 + Math.sin(t * Math.PI) * 0.65
    }
  })

  return (
    <group>
      {/* 两端光传输设备 */}
      {[-1.05, 1.05].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <mesh position={[0, 0.3, 0]}>
            <boxGeometry args={[0.5, 0.6, 0.5]} />
            <meshStandardMaterial color="#1f2836" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.55, 0.26]}>
            <boxGeometry args={[0.4, 0.05, 0.01]} />
            <meshStandardMaterial color="#43e0d0" emissive="#2fd6c4" emissiveIntensity={1.5} />
          </mesh>
          {/* 光模块接口 */}
          <mesh position={[x > 0 ? -0.26 : 0.26, 0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.06, 14]} />
            <meshStandardMaterial color="#8f9db0" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      ))}
      {/* 光缆护套 */}
      <mesh position={[0, 0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.055, 0.055, 1.9, 18]} />
        <meshStandardMaterial
          color="#101820"
          metalness={0.3}
          roughness={0.6}
          transparent
          opacity={0.55}
        />
      </mesh>
      {/* 发光纤芯 */}
      <mesh position={[0, 0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.022, 0.022, 1.9, 14]} />
        <meshStandardMaterial
          color="#5ef0e0"
          emissive="#2ae0cf"
          emissiveIntensity={2.2}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* 传输中的光信号（示意） */}
      <mesh ref={particle} position={[-0.85, 0.32, 0]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshBasicMaterial color="#9dfbf0" transparent opacity={0.9} />
      </mesh>
      {/* 熔接盒 */}
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.28, 16]} />
        <meshStandardMaterial color="#33404f" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* 绕纤盘示意 */}
      <mesh position={[0, 0.08, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.022, 10, 30]} />
        <meshStandardMaterial color="#2ae0cf" emissive="#1aa79b" emissiveIntensity={0.8} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 6. 蜂窝基站                                                         */
/* ------------------------------------------------------------------ */
function CellTower() {
  const beacon = useRef<THREE.Mesh>(null)
  const sectors = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]

  useFrame((state) => {
    if (beacon.current) {
      const mat = beacon.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.2 + Math.sin(state.clock.elapsedTime * 3.4) * 1.1
    }
  })

  return (
    <group>
      {/* 基座与机柜 */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.5, 0.58, 0.16, 28]} />
        <meshStandardMaterial color="#1a2230" metalness={0.5} roughness={0.6} />
      </mesh>
      <mesh position={[0.55, 0.35, 0.2]}>
        <boxGeometry args={[0.36, 0.7, 0.3]} />
        <meshStandardMaterial color="#28313f" metalness={0.65} roughness={0.45} />
      </mesh>
      {/* 塔杆（分段桁架感） */}
      <mesh position={[0, 1.55, 0]}>
        <cylinderGeometry args={[0.07, 0.11, 2.9, 16]} />
        <meshStandardMaterial color="#8d99ac" metalness={0.88} roughness={0.32} />
      </mesh>
      {/* 塔杆横向加固环 */}
      {[0.7, 1.4, 2.1].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.014, 8, 24]} />
          <meshStandardMaterial color="#6d7a8d" metalness={0.85} roughness={0.4} />
        </mesh>
      ))}
      {/* 顶部平台 */}
      <mesh position={[0, 3.0, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.05, 24]} />
        <meshStandardMaterial color="#39434f" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* 三扇区定向天线 */}
      {sectors.map((angle, i) => (
        <group key={i} position={[Math.sin(angle) * 0.3, 3.0, Math.cos(angle) * 0.3]} rotation={[0, angle, 0]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[0.24, 0.92, 0.1]} />
            <meshStandardMaterial color="#d8dee8" metalness={0.5} roughness={0.45} />
          </mesh>
          {/* 天线发光缝 */}
          <mesh position={[0, 0.5, -0.055]}>
            <boxGeometry args={[0.16, 0.7, 0.006]} />
            <meshStandardMaterial color="#3fa9ff" emissive="#2f8fd0" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}
      {/* 航空障碍灯 */}
      <mesh ref={beacon} position={[0, 3.5, 0]}>
        <sphereGeometry args={[0.07, 14, 14]} />
        <meshStandardMaterial color="#ff3b30" emissive="#ff2a1f" emissiveIntensity={1.6} />
      </mesh>
      {/* 馈线 */}
      <mesh position={[0.1, 1.6, 0.08]} rotation={[0.06, 0, 0.04]}>
        <cylinderGeometry args={[0.018, 0.018, 2.7, 10]} />
        <meshStandardMaterial color="#1d2430" roughness={0.7} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 7. 5G Massive MIMO 天线阵                                           */
/* ------------------------------------------------------------------ */
function MassiveMimo() {
  const elements = useMemo(() => {
    const arr: [number, number, number][] = []
    const rows = 8
    const cols = 8
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        arr.push([-0.63 + c * 0.18, -0.63 + r * 0.18, 0.11])
      }
    }
    return arr
  }, [])

  const waveRef = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (waveRef.current) {
      const t = state.clock.elapsedTime
      waveRef.current.children.forEach((child, i) => {
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial
        mat.opacity = Math.max(0.05, 0.5 - ((t * 0.5 + i * 0.12) % 1) * 0.5)
      })
      waveRef.current.rotation.y = Math.sin(t * 0.4) * 0.05
    }
  })

  return (
    <group>
      {/* 支架 */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.9, 0.1, 0.7]} />
        <meshStandardMaterial color="#161c26" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[-0.28, 0.55, -0.2]} rotation={[0.16, 0, 0.08]}>
        <cylinderGeometry args={[0.045, 0.045, 1.05, 12]} />
        <meshStandardMaterial color="#8d99ac" metalness={0.85} roughness={0.35} />
      </mesh>
      <mesh position={[0.28, 0.55, -0.2]} rotation={[0.16, 0, -0.08]}>
        <cylinderGeometry args={[0.045, 0.045, 1.05, 12]} />
        <meshStandardMaterial color="#8d99ac" metalness={0.85} roughness={0.35} />
      </mesh>

      {/* AAU 本体 */}
      <group position={[0, 1.18, 0]} rotation={[-0.12, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.66, 1.66, 0.16]} />
          <meshStandardMaterial color="#c9d2de" metalness={0.55} roughness={0.42} />
        </mesh>
        {/* 边框发光 */}
        <mesh position={[0, 0.83, 0]}>
          <boxGeometry args={[1.7, 0.03, 0.17]} />
          <meshStandardMaterial color="#c9922f" emissive="#ffb347" emissiveIntensity={1.3} />
        </mesh>
        <mesh position={[0, -0.83, 0]}>
          <boxGeometry args={[1.7, 0.03, 0.17]} />
          <meshStandardMaterial color="#c9922f" emissive="#ffb347" emissiveIntensity={1.3} />
        </mesh>
        {/* 64 个振子 */}
        {elements.map((p, i) => (
          <mesh key={i} position={p}>
            <cylinderGeometry args={[0.035, 0.035, 0.05, 12]} />
            <meshStandardMaterial
              color="#3fa9ff"
              emissive="#2f8fd0"
              emissiveIntensity={i % 5 === 0 ? 1.9 : 0.85}
            />
          </mesh>
        ))}
        {/* 波束示意（向外扩散的环） */}
        <group ref={waveRef} position={[0, 0, 0.15]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0, 0.24 + i * 0.12]}>
              <ringGeometry args={[0.3 + i * 0.16, 0.36 + i * 0.16, 32]} />
              <meshBasicMaterial
                color="#ffd27a"
                transparent
                opacity={0.4}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 8. 卫星互联网用户终端                                               */
/* ------------------------------------------------------------------ */
function SatelliteTerminal() {
  const dishRef = useRef<THREE.Group>(null)
  const orbitRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.25) * 0.18
    }
    if (orbitRef.current) {
      orbitRef.current.rotation.y = state.clock.elapsedTime * 0.35
    }
  })

  return (
    <group>
      {/* 底座与三脚架 */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.46, 0.52, 0.08, 28]} />
        <meshStandardMaterial color="#1a2230" metalness={0.55} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.56, 16]} />
        <meshStandardMaterial color="#8d99ac" metalness={0.85} roughness={0.35} />
      </mesh>
      {[0, 2.09, 4.19].map((a, i) => (
        <mesh key={i} position={[Math.sin(a) * 0.22, 0.2, Math.cos(a) * 0.22]} rotation={[0, -a, 0.32]}>
          <cylinderGeometry args={[0.025, 0.025, 0.5, 10]} />
          <meshStandardMaterial color="#6d7a8d" metalness={0.85} roughness={0.4} />
        </mesh>
      ))}

      {/* 抛物面天线（旋转倾角对准天空） */}
      <group ref={dishRef} position={[0, 0.72, 0]} rotation={[0, 0, 0]}>
        <group rotation={[-0.62, 0, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.92, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2.9]} />
            <meshStandardMaterial
              color="#d8e2ee"
              metalness={0.92}
              roughness={0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 抛物面外沿 */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
            <torusGeometry args={[0.79, 0.02, 10, 44]} />
            <meshStandardMaterial color="#c9922f" metalness={0.95} roughness={0.28} />
          </mesh>
          {/* 馈源支架 */}
          {[0, 2.09, 4.19].map((a, i) => (
            <mesh
              key={i}
              position={[Math.sin(a) * 0.3, -0.16, Math.cos(a) * 0.3]}
              rotation={[Math.cos(a) * 0.5, -a, Math.sin(a) * 0.5]}
            >
              <cylinderGeometry args={[0.012, 0.012, 0.62, 8]} />
              <meshStandardMaterial color="#9fabbd" metalness={0.9} roughness={0.3} />
            </mesh>
          ))}
          {/* 馈源 */}
          <mesh position={[0, -0.5, 0]}>
            <cylinderGeometry args={[0.06, 0.09, 0.14, 16]} />
            <meshStandardMaterial color="#2b3543" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshStandardMaterial color="#43e0d0" emissive="#2fd6c4" emissiveIntensity={2} />
          </mesh>
        </group>
      </group>

      {/* 在轨卫星示意（环绕小点与轨道环） */}
      <group ref={orbitRef} position={[0, 1.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.004, 6, 60]} />
          <meshBasicMaterial color="#ffd27a" transparent opacity={0.45} />
        </mesh>
        <mesh position={[0.62, 0, 0]}>
          <boxGeometry args={[0.08, 0.03, 0.03]} />
          <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={1.6} />
        </mesh>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 模型注册表                                                          */
/* ------------------------------------------------------------------ */
const MODEL_REGISTRY: Record<ModelKey, () => JSX.Element> = {
  'handcrank-phone': HandcrankPhone,
  'morse-telegraph': MorseTelegraph,
  'carrier-line': CarrierLine,
  'program-switch': ProgramSwitch,
  'fiber-link': FiberLink,
  'cell-tower': CellTower,
  'massive-mimo': MassiveMimo,
  'satellite-terminal': SatelliteTerminal,
  'core-router': CoreRouter,
  'metro-exchange': MetroExchange,
  'access-node': AccessNode,
  'ftth-ont': FtthOnt,
  'protocol-stack': ProtocolStack,
  ...APPLICATION_MODELS,
  ...FUTURE_MODELS,
}

/** 按模型 key 渲染对应程序化模型 */
export function ExhibitModel({ model }: { model: ModelKey }) {
  const Comp = MODEL_REGISTRY[model]
  if (!Comp) return null
  return <Comp />
}
