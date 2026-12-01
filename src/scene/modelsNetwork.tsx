import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * 组网厅（第二展厅）程序化展品模型库
 * ------------------------------------------------------------
 * 与 models.tsx 一致：仅使用 Box / Cylinder / Sphere / Torus / Ring / Cone 等基础几何体，
 * 不加载任何外部 glTF、贴图或字体。模型以展台台面为原点，整体尺度控制在 2m 半径内。
 */

/* ------------------------------------------------------------------ */
/* 1. 核心路由器与骨干光纤链路                                          */
/* ------------------------------------------------------------------ */
export function CoreRouter() {
  const ledsRef = useRef<THREE.Group>(null)
  const fanA = useRef<THREE.Mesh>(null)
  const fanB = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (fanA.current) fanA.current.rotation.y = t * 6
    if (fanB.current) fanB.current.rotation.y = -t * 6
    if (ledsRef.current) {
      ledsRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshStandardMaterial
        const phase = Math.sin(t * (2.2 + (i % 5) * 0.7) + i * 1.7)
        mat.emissiveIntensity = phase > 0.2 ? 2.4 : 0.35
      })
    }
  })

  return (
    <group>
      {/* 机柜主体 */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[1.42, 1.86, 0.78]} />
        <meshStandardMaterial color="#18222f" metalness={0.82} roughness={0.34} />
      </mesh>
      {/* 机柜上下边框（拉丝金属） */}
      {[0.09, 1.81].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[1.48, 0.06, 0.84]} />
          <meshStandardMaterial color="#3c4a5c" metalness={0.95} roughness={0.22} />
        </mesh>
      ))}
      {/* 顶部散热风扇 */}
      {[-0.34, 0.34].map((x, i) => (
        <mesh
          key={i}
          ref={i === 0 ? fanA : fanB}
          position={[x, 1.87, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.2, 0.2, 0.03, 16]} />
          <meshStandardMaterial color="#0e1621" metalness={0.7} roughness={0.5} />
        </mesh>
      ))}

      {/* 前面板业务板卡（横向槽位） */}
      {Array.from({ length: 6 }).map((_, i) => {
        const y = 0.28 + i * 0.24
        return (
          <group key={`blade-${i}`}>
            <mesh position={[0, y, 0.4]}>
              <boxGeometry args={[1.26, 0.19, 0.02]} />
              <meshStandardMaterial color="#0c141d" metalness={0.6} roughness={0.6} />
            </mesh>
            {/* 板卡端口 */}
            {Array.from({ length: 6 }).map((__, j) => (
              <mesh key={j} position={[-0.46 + j * 0.185, y, 0.415]}>
                <boxGeometry args={[0.11, 0.09, 0.012]} />
                <meshStandardMaterial color="#1d2c3c" metalness={0.7} roughness={0.45} />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* 端口状态指示灯（闪烁） */}
      <group ref={ledsRef}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh
            key={`led-${i}`}
            position={[-0.62 + (i % 6) * 0.25, 0.235 + Math.floor(i / 6) * 0.72, 0.425]}
          >
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#5ef0e0" emissive="#26c6da" emissiveIntensity={1.8} />
          </mesh>
        ))}
      </group>

      {/* 前部光纤跳线（弧形） */}
      {[-0.5, -0.18, 0.14, 0.46].map((x, i) => (
        <mesh key={`patch-${i}`} position={[x, 0.62, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.014, 8, 24, Math.PI]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#ffb347' : '#5ef0e0'}
            emissive={i % 2 === 0 ? '#ff9c1a' : '#26c6da'}
            emissiveIntensity={1.2}
          />
        </mesh>
      ))}

      {/* 骨干光纤出局链路（向两侧延伸的发光光缆 + 脉冲光点） */}
      {[-1, 1].map((dir, i) => (
        <group key={`link-${i}`} position={[dir * 0.72, 1.24, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[dir * 0.55, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 1.1, 12]} />
            <meshStandardMaterial color="#26333f" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[dir * 0.55, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 1.16, 8]} />
            <meshStandardMaterial color="#8ff7ff" emissive="#26c6da" emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 2. 城域网交换中心                                                    */
/* ------------------------------------------------------------------ */
export function MetroExchange() {
  const ringRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (ringRef.current) ringRef.current.rotation.y = state.clock.elapsedTime * 0.45
  })

  const nodes = [0, 1, 2, 3, 4]

  return (
    <group>
      {/* 底座平台 */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[1.24, 1.32, 0.12, 48]} />
        <meshStandardMaterial color="#111c28" metalness={0.78} roughness={0.36} />
      </mesh>

      {/* 中心交换核心 */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.46, 1.5, 32]} />
        <meshStandardMaterial color="#16283a" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.44, 0.44, 0.08, 32]} />
        <meshStandardMaterial color="#7ff0ff" emissive="#26c6da" emissiveIntensity={2.6} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <sphereGeometry args={[0.16, 20, 20]} />
        <meshStandardMaterial color="#bffcff" emissive="#3fd6ff" emissiveIntensity={2.4} />
      </mesh>

      {/* 环形城域拓扑：5 个节点 + 连接光管 */}
      <group ref={ringRef}>
        {nodes.map((n) => {
          const a = (n / nodes.length) * Math.PI * 2
          const r = 1.02
          const x = Math.sin(a) * r
          const z = Math.cos(a) * r
          return (
            <group key={n} position={[x, 0, z]}>
              {/* 节点机箱 */}
              <mesh position={[0, 0.62, 0]} castShadow>
                <boxGeometry args={[0.3, 0.52, 0.3]} />
                <meshStandardMaterial color="#1b2c3e" metalness={0.8} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <boxGeometry args={[0.32, 0.05, 0.32]} />
                <meshStandardMaterial color="#5ef0e0" emissive="#26c6da" emissiveIntensity={1.6} />
              </mesh>
              {/* 到中心的连接光管 */}
              <mesh
                position={[-x / 2, 1.0, -z / 2]}
                rotation={[Math.PI / 2, 0, -a]}
              >
                <cylinderGeometry args={[0.016, 0.016, 1.02, 8]} />
                <meshStandardMaterial color="#a8f6ff" emissive="#3fd6ff" emissiveIntensity={1.8} />
              </mesh>
            </group>
          )
        })}
        {/* 环间连接（多边形边） */}
        {nodes.map((n) => {
          const a = (n / nodes.length) * Math.PI * 2
          const nextA = ((n + 1) / nodes.length) * Math.PI * 2
          const x1 = Math.sin(a) * 1.02
          const z1 = Math.cos(a) * 1.02
          const x2 = Math.sin(nextA) * 1.02
          const z2 = Math.cos(nextA) * 1.02
          const mx = (x1 + x2) / 2
          const mz = (z1 + z2) / 2
          const len = Math.hypot(x2 - x1, z2 - z1)
          const ang = Math.atan2(x2 - x1, z2 - z1)
          return (
            <mesh key={`edge-${n}`} position={[mx, 0.35, mz]} rotation={[Math.PI / 2, 0, -ang]}>
              <cylinderGeometry args={[0.012, 0.012, len, 8]} />
              <meshStandardMaterial color="#6fd8ff" emissive="#2f9fe8" emissiveIntensity={1.2} />
            </mesh>
          )
        })}
      </group>

      {/* 地面拓扑光晕 */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.3, 1.44, 64]} />
        <meshBasicMaterial color="#3f9fe8" transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 3. 移动接入网基站与天线                                              */
/* ------------------------------------------------------------------ */
export function AccessNode() {
  const beamRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (beamRef.current) {
      beamRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.1 + (Math.sin(t * 1.8 + i * 2.1) * 0.5 + 0.5) * 0.18
      })
    }
  })

  const sectors = [0, 1, 2]

  return (
    <group>
      {/* 落地机柜 */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[0.52, 0.64, 0.44]} />
        <meshStandardMaterial color="#1a2735" metalness={0.8} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.5, 0.23]}>
        <boxGeometry args={[0.3, 0.06, 0.02]} />
        <meshStandardMaterial color="#5ef0e0" emissive="#26c6da" emissiveIntensity={1.8} />
      </mesh>

      {/* 抱杆 */}
      <mesh position={[0, 1.3, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 1.9, 16]} />
        <meshStandardMaterial color="#5b6a7c" metalness={0.9} roughness={0.28} />
      </mesh>

      {/* 三扇区天线 + RRU */}
      {sectors.map((s) => {
        const a = (s / 3) * Math.PI * 2
        const r = 0.2
        return (
          <group key={s} position={[Math.sin(a) * r, 1.98, Math.cos(a) * r]} rotation={[0, a, 0]}>
            {/* 天线罩 */}
            <mesh castShadow>
              <boxGeometry args={[0.3, 0.78, 0.1]} />
              <meshStandardMaterial color="#c9d6e4" metalness={0.35} roughness={0.55} />
            </mesh>
            {/* 天线顶端指示灯 */}
            <mesh position={[0, 0.42, 0]}>
              <sphereGeometry args={[0.026, 10, 10]} />
              <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={2.2} />
            </mesh>
            {/* RRU 射频单元 */}
            <mesh position={[0, -0.52, 0.06]}>
              <boxGeometry args={[0.22, 0.28, 0.12]} />
              <meshStandardMaterial color="#243446" metalness={0.82} roughness={0.32} />
            </mesh>
          </group>
        )
      })}

      {/* 扇区波束（半透明锥体） */}
      <group ref={beamRef}>
        {sectors.map((s) => {
          const a = (s / 3) * Math.PI * 2
          return (
            <mesh
              key={`beam-${s}`}
              position={[Math.sin(a) * 0.52, 1.7, Math.cos(a) * 0.52]}
              rotation={[Math.PI / 2, 0, -a]}
            >
              <coneGeometry args={[0.42, 0.9, 18, 1, true]} />
              <meshBasicMaterial
                color="#5ef0e0"
                transparent
                opacity={0.12}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )
        })}
      </group>

      {/* 微波回传小圆盘 */}
      <mesh position={[0, 2.52, 0]}>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshStandardMaterial color="#9fabbd" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0.22, 2.42, 0]} rotation={[0, 0, Math.PI / 2.4]}>
        <cylinderGeometry args={[0.16, 0.16, 0.04, 24]} />
        <meshStandardMaterial color="#8b98a8" metalness={0.88} roughness={0.3} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 4. 家庭光接入（光猫与入户光纤）                                      */
/* ------------------------------------------------------------------ */
export function FtthOnt() {
  const wifiRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (wifiRef.current) {
      wifiRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshBasicMaterial
        mat.opacity = 0.14 + (Math.sin(t * 2 - i * 0.9) * 0.5 + 0.5) * 0.2
      })
    }
  })

  return (
    <group>
      {/* 桌面托板 */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[1.5, 0.08, 1.0]} />
        <meshStandardMaterial color="#2a2118" metalness={0.2} roughness={0.75} />
      </mesh>

      {/* 光猫主体 */}
      <mesh position={[-0.16, 0.19, 0]} castShadow>
        <boxGeometry args={[0.74, 0.14, 0.44]} />
        <meshStandardMaterial color="#e6ecf3" metalness={0.15} roughness={0.62} />
      </mesh>
      {/* 前面板指示灯 */}
      {['#3ce07a', '#5ef0e0', '#ffb347', '#3f9fe8'].map((color, i) => (
        <mesh key={color} position={[-0.44 + i * 0.13, 0.235, 0.225]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
        </mesh>
      ))}
      {/* 光猫天线 */}
      {[-1, 1].map((dir) => (
        <mesh key={dir} position={[-0.16 + dir * 0.24, 0.36, -0.16]} rotation={[0.22 * -dir, 0, 0.2 * dir]}>
          <cylinderGeometry args={[0.012, 0.016, 0.32, 8]} />
          <meshStandardMaterial color="#c2ccd8" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {/* WiFi 扩散弧 */}
      <group ref={wifiRef} position={[-0.16, 0.6, 0]}>
        {[0.26, 0.42, 0.58].map((r, i) => (
          <mesh key={r} position={[0, i * 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r, r + 0.035, 40, 1, 0.15, Math.PI - 0.3]} />
            <meshBasicMaterial
              color="#7ff0ff"
              transparent
              opacity={0.2}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* 入户光纤（墙面光插座 + 弧形入户皮线） */}
      <group position={[0.62, 0, -0.18]}>
        <mesh position={[0, 0.5, -0.12]}>
          <boxGeometry args={[0.2, 0.26, 0.08]} />
          <meshStandardMaterial color="#d8e0e8" metalness={0.2} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.5, -0.07]}>
          <boxGeometry args={[0.09, 0.12, 0.02]} />
          <meshStandardMaterial color="#3f9fe8" emissive="#2f8fd0" emissiveIntensity={0.9} />
        </mesh>
        {/* 弧线光缆 */}
        <mesh position={[0, 0.26, 0.1]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
          <torusGeometry args={[0.28, 0.012, 8, 28, Math.PI]} />
          <meshStandardMaterial color="#ffcf6b" emissive="#ffb347" emissiveIntensity={0.7} />
        </mesh>
      </group>

      {/* 分光器 */}
      <mesh position={[0.42, 0.14, 0.26]} castShadow>
        <boxGeometry args={[0.3, 0.12, 0.22]} />
        <meshStandardMaterial color="#cfd8e2" metalness={0.25} roughness={0.55} />
      </mesh>
      <mesh position={[0.42, 0.205, 0.26]}>
        <boxGeometry args={[0.16, 0.01, 0.1]} />
        <meshStandardMaterial color="#5ef0e0" emissive="#26c6da" emissiveIntensity={1.4} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 5. 网络协议分层示意台                                                */
/* ------------------------------------------------------------------ */
export function ProtocolStack() {
  const packetRef = useRef<THREE.Mesh>(null)
  const orbitRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (packetRef.current) {
      // 数据包自下而上逐层封装上行，循环往复
      const p = (t * 0.35) % 1
      packetRef.current.position.y = 0.16 + p * 1.86
      const mat = packetRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.4 + Math.sin(p * Math.PI) * 1.6
    }
    if (orbitRef.current) orbitRef.current.rotation.y = t * 0.5
  })

  const layers = [
    { name: 'physical', color: '#8ff7ff', w: 1.3, d: 1.3 },
    { name: 'link', color: '#5ef0e0', w: 1.16, d: 1.16 },
    { name: 'network', color: '#4fd8a0', w: 1.02, d: 1.02 },
    { name: 'transport', color: '#3f9fe8', w: 0.88, d: 0.88 },
    { name: 'application', color: '#7a9ff0', w: 0.74, d: 0.74 },
  ]

  return (
    <group>
      {/* 基座 */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.94, 1.0, 0.12, 40]} />
        <meshStandardMaterial color="#111c28" metalness={0.78} roughness={0.36} />
      </mesh>

      {/* 五层协议栈 */}
      {layers.map((layer, i) => {
        const y = 0.16 + i * 0.38
        return (
          <group key={layer.name}>
            <mesh position={[0, y, 0]} castShadow>
              <boxGeometry args={[layer.w, 0.3, layer.d]} />
              <meshStandardMaterial
                color={layer.color}
                emissive={layer.color}
                emissiveIntensity={0.45}
                transparent
                opacity={0.42}
                metalness={0.4}
                roughness={0.3}
              />
            </mesh>
            {/* 层间发光边框 */}
            <mesh position={[0, y + 0.155, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[layer.w * 0.36, layer.w * 0.4, 4, 1]} />
              <meshBasicMaterial
                color={layer.color}
                transparent
                opacity={0.9}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {/* 侧面接口点 */}
            {[-1, 1].map((dir) => (
              <mesh key={dir} position={[dir * layer.w * 0.5, y, 0]}>
                <sphereGeometry args={[0.028, 10, 10]} />
                <meshStandardMaterial color="#ffffff" emissive={layer.color} emissiveIntensity={1.8} />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* 贯穿各层的封装通道 */}
      <mesh position={[0, 1.14, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 2.0, 10]} />
        <meshStandardMaterial color="#bfefff" emissive="#3fd6ff" emissiveIntensity={1.4} transparent opacity={0.55} />
      </mesh>

      {/* 上行数据包 */}
      <mesh ref={packetRef} position={[0, 0.3, 0]}>
        <boxGeometry args={[0.12, 0.1, 0.12]} />
        <meshStandardMaterial color="#ffffff" emissive="#7ff0ff" emissiveIntensity={1.8} />
      </mesh>

      {/* 环绕的协议环 */}
      <group ref={orbitRef} position={[0, 2.06, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.44, 0.008, 6, 48]} />
          <meshBasicMaterial color="#7ff0ff" transparent opacity={0.5} />
        </mesh>
        <mesh position={[0.44, 0, 0]}>
          <sphereGeometry args={[0.03, 10, 10]} />
          <meshStandardMaterial color="#7ff0ff" emissive="#26c6da" emissiveIntensity={2} />
        </mesh>
      </group>
    </group>
  )
}
