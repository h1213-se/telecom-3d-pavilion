import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * 未来厅（第四展厅）程序化展品模型库
 * ------------------------------------------------------------
 * 与 models.tsx / modelsNetwork.tsx 一致：仅使用基础几何体，不加载外部资源。
 * 风格更强调悬浮、光幕与光粒，但全部由几何体与发光材质程序化构成。
 * 配色：F1 深空蓝紫 #5b6ce0、F2 霓虹紫 #8b5cf6、F3 冷青 #22d3ee。
 */

/* ------------------------------------------------------------------ */
/* 1. 低轨卫星星座与星地融合网关（F1）                                  */
/* ------------------------------------------------------------------ */
export function LeoConstellation() {
  const orbitA = useRef<THREE.Group>(null)
  const orbitB = useRef<THREE.Group>(null)
  const orbitC = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (orbitA.current) orbitA.current.rotation.y = t * 0.25
    if (orbitB.current) orbitB.current.rotation.y = -t * 0.18
    if (orbitC.current) orbitC.current.rotation.y = t * 0.12
  })

  const ring = (
    radius: number,
    tilt: number,
    accent: string,
    count: number,
    ref: React.RefObject<THREE.Group>
  ) => (
    <group ref={ref} rotation={[tilt, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.006, 6, 64]} />
        <meshBasicMaterial color={accent} transparent opacity={0.42} />
      </mesh>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2
        return (
          <group key={`sat-${i}`} position={[Math.cos(a) * radius, 0, Math.sin(a) * radius]}>
            <mesh>
              <boxGeometry args={[0.06, 0.03, 0.09]} />
              <meshStandardMaterial color="#dfe4ff" emissive={accent} emissiveIntensity={0.9} metalness={0.8} roughness={0.3} />
            </mesh>
            {[-1, 1].map((dir) => (
              <mesh key={dir} position={[dir * 0.09, 0, 0]}>
                <boxGeometry args={[0.09, 0.005, 0.05]} />
                <meshStandardMaterial color="#3b4ba8" emissive={accent} emissiveIntensity={0.5} metalness={0.6} roughness={0.5} />
              </mesh>
            ))}
          </group>
        )
      })}
    </group>
  )

  return (
    <group>
      {/* 地球（低多边形球） */}
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.62, 24, 18]} />
        <meshStandardMaterial color="#1a2a63" metalness={0.45} roughness={0.55} />
      </mesh>
      {/* 大气层光晕 */}
      <mesh position={[0, 1.05, 0]}>
        <sphereGeometry args={[0.66, 24, 18]} />
        <meshBasicMaterial color="#5b6ce0" transparent opacity={0.14} side={THREE.BackSide} />
      </mesh>
      {/* 经纬网格线（球面细环） */}
      {[-0.3, 0, 0.3].map((y, i) => (
        <mesh key={`lat-${i}`} position={[0, 1.05 + y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.sqrt(Math.max(0.01, 0.62 * 0.62 - y * y)) - 0.004, Math.sqrt(Math.max(0.01, 0.62 * 0.62 - y * y)), 48]} />
          <meshBasicMaterial color="#7f8ff0" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* 三层低轨星座轨道 */}
      {ring(0.92, 0.42, '#5b6ce0', 8, orbitA)}
      {ring(1.14, -0.32, '#8b5cf6', 10, orbitB)}
      {ring(1.34, 1.05, '#22d3ee', 12, orbitC)}

      {/* 星地融合网关（地面站：基座 + 抛物面 + 馈源） */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 0.12, 20]} />
          <meshStandardMaterial color="#1a1f38" metalness={0.85} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.06, 0.09, 0.28, 12]} />
          <meshStandardMaterial color="#2a3155" metalness={0.88} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.46, 0]} rotation={[Math.PI / 3.2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.08, 0.14, 22, 1, true]} />
          <meshStandardMaterial color="#cfd6ff" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.52, 0.13]} rotation={[Math.PI / 3.2, 0, 0]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#5b6ce0" emissiveIntensity={2} />
        </mesh>
      </group>

      {/* 星地馈电链路（竖直光柱 + 上行光点） */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 1.5, 8]} />
        <meshBasicMaterial color="#9aa8ff" transparent opacity={0.32} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 2. 高空平台站与临空通信（F1）                                       */
/* ------------------------------------------------------------------ */
export function HapsPlatform() {
  const bodyRef = useRef<THREE.Group>(null)
  const beamRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (bodyRef.current) {
      bodyRef.current.position.y = 1.62 + Math.sin(t * 0.7) * 0.05
      bodyRef.current.rotation.z = Math.sin(t * 0.45) * 0.03
    }
    if (beamRef.current) {
      beamRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.18 + Math.sin(t * 1.6 + i) * 0.08
      })
    }
  })

  return (
    <group>
      {/* 空中平台（平流层飞艇式桁架） */}
      <group ref={bodyRef} position={[0, 1.62, 0]}>
        {/* 艇体主椭球 */}
        <mesh scale={[1.5, 0.62, 0.62]}>
          <sphereGeometry args={[0.52, 24, 16]} />
          <meshStandardMaterial color="#2b3468" metalness={0.55} roughness={0.45} />
        </mesh>
        {/* 艇体腰带（通信载荷舱） */}
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[0.9, 0.16, 0.26]} />
          <meshStandardMaterial color="#1a2045" metalness={0.85} roughness={0.3} />
        </mesh>
        {/* 尾部推进桨 */}
        {[-1, 1].map((dir) => (
          <mesh key={`prop-${dir}`} position={[0, 0.06, dir * 0.34]} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.012, 16]} />
            <meshStandardMaterial color="#8f9cff" emissive="#5b6ce0" emissiveIntensity={0.8} transparent opacity={0.8} />
          </mesh>
        ))}
        {/* 垂尾与平尾 */}
        <mesh position={[0, 0.28, -0.42]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.03, 0.26, 0.24]} />
          <meshStandardMaterial color="#3b4ba8" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* 艇身相控阵天线板（下腹） */}
        <mesh position={[0, -0.2, 0]} rotation={[Math.PI, 0, 0]}>
          <boxGeometry args={[0.6, 0.02, 0.2]} />
          <meshStandardMaterial color="#8b5cf6" emissive="#8b5cf6" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* 临空覆盖波束（自上而下的半透明锥） */}
      <group ref={beamRef}>
        {[
          { x: 0, z: 0, r: 0.95 },
          { x: -0.55, z: 0.42, r: 0.5 },
          { x: 0.58, z: -0.36, r: 0.44 },
        ].map((b, i) => (
          <mesh
            key={`beam-${i}`}
            position={[b.x * 0.4, 0.82, b.z * 0.4]}
            rotation={[0, 0, 0]}
          >
            <coneGeometry args={[b.r, 1.5, 20, 1, true]} />
            <meshBasicMaterial
              color={i === 0 ? '#5b6ce0' : '#22d3ee'}
              transparent
              opacity={0.16}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* 地面终端节点（三个小型终端） */}
      {[
        [-0.85, 0.3],
        [0.85, 0.24],
        [0.1, -0.85],
      ].map((p, i) => (
        <group key={`node-${i}`} position={[p[0], 0, p[1]]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[0.16, 0.16, 0.16]} />
            <meshStandardMaterial color="#1a2045" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
            <meshStandardMaterial color="#aab6ff" emissive="#5b6ce0" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}

      {/* 平台下方的空域标尺（分层刻度示意） */}
      {[0.4, 0.9, 1.4].map((y, i) => (
        <mesh key={`alt-${i}`} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.28, 1.3, 48]} />
          <meshBasicMaterial color="#5b6ce0" transparent opacity={0.18 - i * 0.04} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 3. 算力网络调度中枢与算力标识（F2）                                  */
/* ------------------------------------------------------------------ */
export function ComputeNetworkBrain() {
  const coreRef = useRef<THREE.Mesh>(null)
  const nodeRef = useRef<THREE.Group>(null)
  const shellRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.5
      coreRef.current.rotation.x = Math.sin(t * 0.35) * 0.25
    }
    if (nodeRef.current) nodeRef.current.rotation.y = t * 0.22
    if (shellRef.current) shellRef.current.rotation.y = -t * 0.15
  })

  return (
    <group>
      {/* 中央调度内核（八面体 + 发光外包） */}
      <mesh ref={coreRef} position={[0, 1.06, 0]}>
        <octahedronGeometry args={[0.34, 0]} />
        <meshStandardMaterial
          color="#c4a8ff"
          emissive="#8b5cf6"
          emissiveIntensity={1.8}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, 1.06, 0]}>
        <octahedronGeometry args={[0.44, 0]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.16} />
      </mesh>

      {/* 算力节点环（6 个节点，代表边缘/中心算力池） */}
      <group ref={nodeRef} position={[0, 1.06, 0]}>
        {Array.from({ length: 6 }).map((_, i) => {
          const a = (i / 6) * Math.PI * 2
          const r = 0.86
          return (
            <group key={`node-${i}`} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
              <mesh>
                <boxGeometry args={[0.2, 0.2, 0.2]} />
                <meshStandardMaterial color="#241a45" metalness={0.85} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.22, 0.045, 0.22]} />
                <meshStandardMaterial color="#c9b6ff" emissive="#8b5cf6" emissiveIntensity={1.3} />
              </mesh>
              {/* 节点到内核的调度链路 */}
              <mesh
                position={[-Math.cos(a) * r * 0.5, 0, -Math.sin(a) * r * 0.5]}
                rotation={[0, -a, 0]}
              >
                <boxGeometry args={[r, 0.008, 0.008]} />
                <meshBasicMaterial color="#8b5cf6" transparent opacity={0.42} />
              </mesh>
            </group>
          )
        })}
      </group>

      {/* 算力标识环（外圈刻度环，象征算力度量） */}
      <group ref={shellRef} position={[0, 1.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <torusGeometry args={[1.12, 0.008, 6, 72]} />
          <meshBasicMaterial color="#d5c8ff" transparent opacity={0.4} />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2
          return (
            <mesh key={`tick-${i}`} position={[Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.05, 0.008, 0.008]} />
              <meshStandardMaterial color="#e8deff" emissive="#8b5cf6" emissiveIntensity={1.1} />
            </mesh>
          )
        })}
      </group>

      {/* 底座与三根支撑柱 */}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.62, 0.7, 0.1, 28]} />
        <meshStandardMaterial color="#1a1430" metalness={0.8} roughness={0.35} />
      </mesh>
      {[0, 2.09, 4.19].map((a, i) => (
        <mesh key={`pillar-${i}`} position={[Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5]}>
          <cylinderGeometry args={[0.025, 0.03, 0.9, 10]} />
          <meshStandardMaterial color="#3a2f66" metalness={0.9} roughness={0.28} />
        </mesh>
      ))}

      {/* 上升的数据光点 */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={`packet-${i}`} position={[0.18 * Math.cos(i * 1.6), 0.4 + i * 0.22, 0.18 * Math.sin(i * 1.6)]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#ffffff" emissive="#a78bfa" emissiveIntensity={2} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 4. AI 原生空口与语义通信终端（F2）                                   */
/* ------------------------------------------------------------------ */
export function AiNativeAir() {
  const waveRef = useRef<THREE.Group>(null)
  const neuRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (waveRef.current) {
      waveRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.3 * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.8 - i * 0.5)))
      })
    }
    if (neuRef.current) neuRef.current.rotation.y = t * 0.35
  })

  return (
    <group>
      {/* 基站侧 AAU 面板（扁平矩形阵列） */}
      <group position={[-0.62, 0, 0]}>
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.05, 0.07, 1.4, 12]} />
          <meshStandardMaterial color="#221a3f" metalness={0.88} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[0.5, 0.72, 0.1]} />
          <meshStandardMaterial color="#1a1430" metalness={0.82} roughness={0.3} />
        </mesh>
        {/* 阵列振子（4×6） */}
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh
            key={`el-${i}`}
            position={[-0.18 + (i % 4) * 0.12, 1.24 + Math.floor(i / 4) * 0.105, 0.06]}
          >
            <boxGeometry args={[0.08, 0.08, 0.012]} />
            <meshStandardMaterial color="#c9b6ff" emissive="#8b5cf6" emissiveIntensity={1.1} />
          </mesh>
        ))}
      </group>

      {/* 空口语义波形（三组放大的算子波形环） */}
      <group ref={waveRef} position={[-0.12, 1.5, 0]} rotation={[0, 0, 0]}>
        {[0.2, 0.31, 0.42].map((r, i) => (
          <mesh key={`w-${i}`}>
            <torusGeometry args={[r, 0.01, 8, 40, Math.PI * 1.2]} />
            <meshBasicMaterial color="#a78bfa" transparent opacity={0.3} />
          </mesh>
        ))}
      </group>

      {/* 语义通信终端（手持式设备 + 神经网络结构） */}
      <group position={[0.66, 0, 0]}>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[0.3, 0.62, 0.1]} />
          <meshStandardMaterial color="#1a1430" metalness={0.8} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.48, 0.06]}>
          <planeGeometry args={[0.24, 0.42]} />
          <meshStandardMaterial color="#e6d9ff" emissive="#8b5cf6" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.18, 0.06, 0.08]} />
          <meshStandardMaterial color="#2a2150" metalness={0.85} roughness={0.28} />
        </mesh>

        {/* 神经网络示意（三层节点 + 连接线） */}
        <group ref={neuRef} position={[0, 0.98, 0]}>
          {[0, 1, 2].map((layer) => {
            const y = -0.16 + layer * 0.16
            return Array.from({ length: 3 - (layer === 2 ? 1 : 0) }).map((_, i) => {
              const count = 3 - (layer === 2 ? 1 : 0)
              const x = (i - (count - 1) / 2) * 0.16
              return (
                <mesh key={`n-${layer}-${i}`} position={[x, y, 0]}>
                  <sphereGeometry args={[0.032, 10, 10]} />
                  <meshStandardMaterial color="#f0e8ff" emissive="#8b5cf6" emissiveIntensity={1.4} />
                </mesh>
              )
            })
          })}
          {[-0.16, 0, 0.16].map((x, i) => (
            <mesh key={`edge-a-${i}`} position={[x * 0.5, -0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.004, 0.004, 0.2, 6]} />
              <meshBasicMaterial color="#a78bfa" transparent opacity={0.5} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 底座平台 */}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[1.9, 0.06, 1.0]} />
        <meshStandardMaterial color="#140f28" metalness={0.7} roughness={0.45} />
      </mesh>
      {/* 波束连接弧 */}
      <mesh position={[-0.02, 1.2, 0]} rotation={[0, 0, -1.35]}>
        <torusGeometry args={[0.78, 0.006, 6, 40, Math.PI * 0.55]} />
        <meshBasicMaterial color="#d5c8ff" transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 5. 全息通信舱与光场采集阵列（F3）                                    */
/* ------------------------------------------------------------------ */
export function HolographicPod() {
  const holoRef = useRef<THREE.Group>(null)
  const ringRef = useRef<THREE.Group>(null)
  const moteRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (holoRef.current) holoRef.current.rotation.y = t * 0.28
    if (ringRef.current) ringRef.current.rotation.y = -t * 0.4
    if (moteRef.current) {
      moteRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshStandardMaterial
        const y = 1.0 + ((Math.sin(t * 0.8 + i * 1.3) + 1) / 2) * 1.0
        mesh.position.y = y
      })
    }
  })

  return (
    <group>
      {/* 环形基座（双层） */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.95, 1.0, 0.12, 36]} />
        <meshStandardMaterial color="#10222b" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <torusGeometry args={[0.88, 0.035, 10, 48]} />
        <meshStandardMaterial color="#d9fbff" emissive="#22d3ee" emissiveIntensity={1.8} />
      </mesh>
      {/* 基座刻度发光点 */}
      <group ref={ringRef} position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2
          return (
            <mesh key={`dot-${i}`} position={[Math.cos(a) * 0.74, Math.sin(a) * 0.74, 0]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshStandardMaterial color="#e6feff" emissive="#22d3ee" emissiveIntensity={1.8} />
            </mesh>
          )
        })}
      </group>

      {/* 舱体立柱（三根弧形支杆） */}
      {[0, 2.09, 4.19].map((a, i) => (
        <mesh key={`post-${i}`} position={[Math.cos(a) * 0.86, 1.0, Math.sin(a) * 0.86]}>
          <cylinderGeometry args={[0.022, 0.026, 1.8, 10]} />
          <meshStandardMaterial color="#1a3340" metalness={0.9} roughness={0.28} />
        </mesh>
      ))}
      {/* 顶部环 */}
      <mesh position={[0, 1.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.86, 0.022, 8, 48]} />
        <meshStandardMaterial color="#bff4ff" emissive="#22d3ee" emissiveIntensity={1.4} />
      </mesh>

      {/* 悬浮光幕（三片半透明面，缓慢旋转） */}
      <group ref={holoRef} position={[0, 1.02, 0]}>
        {[0, Math.PI / 3, (Math.PI * 2) / 3].map((a, i) => (
          <group key={`holo-${i}`} rotation={[0, a, 0]}>
            <mesh position={[0, 0, 0]}>
              <planeGeometry args={[0.62, 0.86]} />
              <meshBasicMaterial
                color={['#22d3ee', '#5b6ce0', '#8b5cf6'][i]}
                transparent
                opacity={0.22}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* 光幕内的头部轮廓示意（球+肩部弧） */}
            <mesh position={[0, 0.14, 0]}>
              <sphereGeometry args={[0.11, 14, 12]} />
              <meshBasicMaterial color="#d9fbff" transparent opacity={0.4} />
            </mesh>
            <mesh position={[0, -0.16, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.14, 0.03, 8, 24, Math.PI]} />
              <meshBasicMaterial color="#d9fbff" transparent opacity={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 光场采集阵列（环绕相机：8 个小立方体 + 镜头） */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <group key={`cam-${i}`} position={[Math.cos(a) * 0.72, 0.62, Math.sin(a) * 0.72]} rotation={[0, -a + Math.PI, 0]}>
            <mesh>
              <boxGeometry args={[0.1, 0.09, 0.16]} />
              <meshStandardMaterial color="#17303b" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.03, 12]} />
              <meshStandardMaterial color="#0a151b" emissive="#22d3ee" emissiveIntensity={1.2} />
            </mesh>
          </group>
        )
      })}

      {/* 上升光粒 */}
      <group ref={moteRef}>
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <mesh key={`mote-${i}`} position={[Math.cos(a) * 0.5, 1.0, Math.sin(a) * 0.5]}>
              <sphereGeometry args={[0.012, 6, 6]} />
              <meshStandardMaterial color="#ffffff" emissive="#22d3ee" emissiveIntensity={2} />
            </mesh>
          )
        })}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 6. 通感一体基站与数字孪生沙盘（F3）                                  */
/* ------------------------------------------------------------------ */
export function IsacBaseStation() {
  const arrayRef = useRef<THREE.Group>(null)
  const scanRef = useRef<THREE.Mesh>(null)
  const modelCarRef = useRef<THREE.Mesh>(null)
  const modelPedRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (arrayRef.current) arrayRef.current.rotation.y = Math.sin(t * 0.5) * 0.5
    if (scanRef.current) {
      const mat = scanRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = 0.12 + Math.abs(Math.sin(t * 1.2)) * 0.14
      scanRef.current.scale.setScalar(0.96 + Math.sin(t * 1.2) * 0.04)
    }
    if (modelCarRef.current) modelCarRef.current.position.z = Math.sin(t * 0.55) * 0.5
    if (modelPedRef.current) modelPedRef.current.position.x = -0.45 + Math.sin(t * 0.4 + 2) * 0.12
  })

  return (
    <group>
      {/* 基站机柜（一侧） */}
      <group position={[-0.92, 0, -0.15]}>
        <mesh position={[0, 0.66, 0]} castShadow>
          <boxGeometry args={[0.44, 1.32, 0.5]} />
          <meshStandardMaterial color="#10222b" metalness={0.85} roughness={0.3} />
        </mesh>
        {Array.from({ length: 4 }).map((_, i) => (
          <mesh key={`slot-${i}`} position={[0, 0.34 + i * 0.24, 0.26]}>
            <boxGeometry args={[0.38, 0.16, 0.02]} />
            <meshStandardMaterial color="#0a151b" emissive="#22d3ee" emissiveIntensity={0.55} />
          </mesh>
        ))}
        {/* 顶部小型微波回传天线 */}
        <mesh position={[0, 1.42, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.04, 0.1, 18, 1, true]} />
          <meshStandardMaterial color="#cfeef5" metalness={0.65} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 塔杆与相控阵面板 */}
      <mesh position={[0.55, 0.9, -0.2]}>
        <cylinderGeometry args={[0.05, 0.07, 1.8, 12]} />
        <meshStandardMaterial color="#17303b" metalness={0.9} roughness={0.28} />
      </mesh>
      <group ref={arrayRef} position={[0.55, 1.72, -0.2]}>
        <mesh castShadow>
          <boxGeometry args={[0.56, 0.34, 0.1]} />
          <meshStandardMaterial color="#0f2029" metalness={0.85} roughness={0.3} />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh
            key={`patch-${i}`}
            position={[-0.21 + (i % 6) * 0.084, 0.11 - Math.floor(i / 6) * 0.075, 0.06]}
          >
            <boxGeometry args={[0.058, 0.052, 0.01]} />
            <meshStandardMaterial color="#c8f8ff" emissive="#22d3ee" emissiveIntensity={1.2} />
          </mesh>
        ))}
      </group>

      {/* 通信波束（向上） */}
      <mesh position={[0.55, 2.2, -0.2]}>
        <coneGeometry args={[0.5, 0.9, 18, 1, true]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.14} side={THREE.DoubleSide} />
      </mesh>

      {/* 感知扫描锥（向下，通感一体的"感"） */}
      <mesh ref={scanRef} position={[0.55, 1.05, 0.25]} rotation={[Math.PI / 2.6, 0, 0]}>
        <coneGeometry args={[0.62, 1.3, 20, 1, true]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.16} side={THREE.DoubleSide} />
      </mesh>

      {/* 数字孪生沙盘（底座 + 建筑块 + 动态目标） */}
      <group position={[0.1, 0, 0.62]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[1.5, 0.06, 0.9]} />
          <meshStandardMaterial color="#0b1a22" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* 网格路网 */}
        {[-0.3, 0, 0.3].map((z, i) => (
          <mesh key={`road-${i}`} position={[0, 0.065, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.44, 0.02]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} />
          </mesh>
        ))}
        {/* 建筑群（低多边形塔块） */}
        {[
          [-0.55, -0.2, 0.24, 0.14],
          [-0.3, 0.22, 0.18, 0.2],
          [0.42, -0.18, 0.2, 0.16],
          [0.62, 0.24, 0.16, 0.22],
          [0.02, -0.22, 0.14, 0.1],
        ].map((b, i) => (
          <mesh key={`bld-${i}`} position={[b[0], 0.06 + b[3] / 2, b[1]]} castShadow>
            <boxGeometry args={[b[2], b[3], b[2] * 0.8]} />
            <meshStandardMaterial
              color="#123240"
              emissive="#22d3ee"
              emissiveIntensity={0.28}
              metalness={0.7}
              roughness={0.4}
            />
          </mesh>
        ))}
        {/* 沙盘中被感知的车辆（红色系目标） */}
        <mesh ref={modelCarRef} position={[0.2, 0.1, 0]}>
          <boxGeometry args={[0.12, 0.06, 0.08]} />
          <meshStandardMaterial color="#ffb0c0" emissive="#e0648c" emissiveIntensity={1.4} />
        </mesh>
        {/* 沙盘中的行人目标 */}
        <mesh ref={modelPedRef} position={[-0.45, 0.12, 0.3]}>
          <boxGeometry args={[0.045, 0.11, 0.045]} />
          <meshStandardMaterial color="#fff0d0" emissive="#f0c070" emissiveIntensity={1.2} />
        </mesh>
      </group>
    </group>
  )
}

/** 未来厅模型注册表（供 models.tsx 的 MODEL_REGISTRY 合并） */
export const FUTURE_MODELS = {
  'leo-constellation': LeoConstellation,
  'haps-platform': HapsPlatform,
  'compute-network-brain': ComputeNetworkBrain,
  'ai-native-air': AiNativeAir,
  'holographic-pod': HolographicPod,
  'isac-base-station': IsacBaseStation,
} as const
