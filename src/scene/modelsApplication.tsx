import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * 应用厅（第三展厅）程序化展品模型库
 * ------------------------------------------------------------
 * 与 models.tsx / modelsNetwork.tsx 一致：仅使用 Box / Cylinder / Sphere / Torus /
 * Ring / Cone / Plane 等基础几何体，不加载任何外部 glTF、贴图或字体。
 * 模型以展台台面为原点，整体尺度控制在半径 2m 内，最高不超过 2.8m。
 * 配色以应用厅三展区的强调色为主：Y1 暖橙金 #e08b3c、Y2 青绿 #35c08a、Y3 玫红 #e0648c。
 */

/* ------------------------------------------------------------------ */
/* 1. 工业以太网交换机与 TSN 产线（Y1）                                 */
/* ------------------------------------------------------------------ */
export function IndustrialTsnLine() {
  const productRef = useRef<THREE.Group>(null)
  const ledRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    // 产线工件沿输送带循环移动
    if (productRef.current) {
      productRef.current.children.forEach((child, i) => {
        const offset = ((t * 0.45 + i * 0.5) % 1.6) - 0.8
        child.position.z = offset
      })
    }
    // 交换机端口指示灯呼吸闪烁
    if (ledRef.current) {
      ledRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh
        const mat = mesh.material as THREE.MeshStandardMaterial
        mat.emissiveIntensity = Math.sin(t * 3.2 + i * 1.1) > 0 ? 2.2 : 0.4
      })
    }
  })

  return (
    <group>
      {/* 输送带基座 */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[0.78, 0.5, 1.9]} />
        <meshStandardMaterial color="#3a2a18" metalness={0.72} roughness={0.45} />
      </mesh>
      {/* 输送带台面（金属） */}
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[0.74, 0.04, 1.84]} />
        <meshStandardMaterial color="#6b5236" metalness={0.9} roughness={0.3} />
      </mesh>
      {/* 输送带滚轮 */}
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh
          key={`roller-${i}`}
          position={[0, 0.5, -0.78 + i * 0.26]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.055, 0.055, 0.7, 12]} />
          <meshStandardMaterial color="#8a6a42" metalness={0.95} roughness={0.25} />
        </mesh>
      ))}
      {/* 沿线工件（6 件，循环运动） */}
      <group ref={productRef}>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={`part-${i}`} position={[0, 0.63, 0]} castShadow>
            <boxGeometry args={[0.34, 0.14, 0.22]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#c88a4a' : '#9a7040'}
              emissive="#e08b3c"
              emissiveIntensity={0.18}
              metalness={0.8}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>

      {/* TSN 交换机机箱（立于产线一侧） */}
      <group position={[0.82, 0, -0.15]}>
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[0.4, 0.08, 0.34]} />
          <meshStandardMaterial color="#2a1c0e" metalness={0.85} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[0.5, 0.98, 0.4]} />
          <meshStandardMaterial color="#241708" metalness={0.86} roughness={0.32} />
        </mesh>
        {/* 前面板与端口 */}
        <mesh position={[0, 0.95, 0.21]}>
          <boxGeometry args={[0.44, 0.9, 0.02]} />
          <meshStandardMaterial color="#100a04" metalness={0.6} roughness={0.6} />
        </mesh>
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={`port-${i}`} position={[-0.15 + (i % 4) * 0.1, 1.22 - Math.floor(i / 4) * 0.14, 0.225]}>
            <boxGeometry args={[0.075, 0.07, 0.012]} />
            <meshStandardMaterial color="#2d1d0c" metalness={0.7} roughness={0.5} />
          </mesh>
        ))}
        <group ref={ledRef}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={`led-${i}`} position={[-0.17 + i * 0.068, 0.68, 0.228]}>
              <sphereGeometry args={[0.019, 8, 8]} />
              <meshStandardMaterial color="#ffd7a0" emissive="#e08b3c" emissiveIntensity={1.8} />
            </mesh>
          ))}
        </group>
        {/* 确定性时隙光带（TSN 时间片可视化） */}
        <mesh position={[0, 1.56, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.3, 24, 1, 0, Math.PI * 1.4]} />
          <meshBasicMaterial color="#ffb066" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* 产线与交换机之间的橙色光纤链路 */}
      {[-0.55, 0, 0.55].map((z, i) => (
        <mesh key={`link-${i}`} position={[0.42, 0.58, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.42, 6]} />
          <meshStandardMaterial
            color="#ffc98a"
            emissive="#e08b3c"
            emissiveIntensity={1.6}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 2. AGV 与工业无线接入（Y1）                                         */
/* ------------------------------------------------------------------ */
export function AgvWireless() {
  const agvRef = useRef<THREE.Group>(null)
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (agvRef.current) {
      agvRef.current.position.z = Math.sin(t * 0.6) * 0.62
    }
    wheelRefs.current.forEach((wheel, i) => {
      if (wheel) wheel.rotation.x = t * (i % 2 === 0 ? 2.6 : -2.6)
    })
  })

  return (
    <group>
      {/* 地面导引标识（磁条/二维码阵列示意） */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 1.9]} />
        <meshBasicMaterial color="#e08b3c" transparent opacity={0.35} />
      </mesh>

      {/* AGV 车体（随动） */}
      <group ref={agvRef}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.86, 0.3, 1.22]} />
          <meshStandardMaterial color="#c8762c" metalness={0.72} roughness={0.36} />
        </mesh>
        {/* 顶升回转平台 */}
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[0.32, 0.34, 0.1, 20]} />
          <meshStandardMaterial color="#3a2614" metalness={0.85} roughness={0.32} />
        </mesh>
        {/* 载货托盘 */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[0.6, 0.14, 0.86]} />
          <meshStandardMaterial color="#8c6a3c" metalness={0.6} roughness={0.5} />
        </mesh>
        {/* 车体四周安全激光雷达与避障传感器 */}
        {[-1, 1].map((dir) => (
          <mesh key={`lidar-${dir}`} position={[dir * 0.44, 0.34, 0.4]}>
            <cylinderGeometry args={[0.06, 0.06, 0.12, 14]} />
            <meshStandardMaterial color="#1c1208" emissive="#35c08a" emissiveIntensity={0.8} />
          </mesh>
        ))}
        {/* 车轮 */}
        {[-0.42, 0.42].map((z, i) =>
          [-1, 1].map((dir) => (
            <mesh
              key={`wheel-${i}-${dir}`}
              ref={(el) => {
                wheelRefs.current[i * 2 + (dir > 0 ? 1 : 0)] = el
              }}
              position={[dir * 0.46, 0.14, z]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.14, 0.14, 0.1, 16]} />
              <meshStandardMaterial color="#15100a" metalness={0.5} roughness={0.7} />
            </mesh>
          )),
        )}
        {/* 车载无线终端天线 */}
        <mesh position={[0.3, 0.72, -0.4]}>
          <cylinderGeometry args={[0.012, 0.012, 0.32, 6]} />
          <meshStandardMaterial color="#ffd0a0" emissive="#e08b3c" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* 车间侧工业无线接入点（立柱 + 定向天线） */}
      <group position={[-0.92, 0, -0.45]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.055, 0.075, 1.0, 12]} />
          <meshStandardMaterial color="#2c1d0d" metalness={0.85} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.06, 0]} castShadow>
          <boxGeometry args={[0.26, 0.22, 0.16]} />
          <meshStandardMaterial color="#1a1208" metalness={0.8} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.06, 0.1]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.22, 0.16, 0.02]} />
          <meshStandardMaterial color="#ff9a45" emissive="#e08b3c" emissiveIntensity={1.5} />
        </mesh>
        {/* 无线覆盖示意波前（三层同心环） */}
        {[0.28, 0.46, 0.64].map((r, i) => (
          <mesh key={`wave-${i}`} position={[0, 1.06 - i * 0.02, 0.14]} rotation={[0, 0, 0]}>
            <ringGeometry args={[r, r + 0.012, 32]} />
            <meshBasicMaterial
              color="#35c08a"
              transparent
              opacity={0.32 - i * 0.08}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 3. 城市多功能智慧灯杆与感知网（Y2）                                  */
/* ------------------------------------------------------------------ */
export function SmartPole() {
  const sensorRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    // 摄像头云台缓慢巡检
    if (sensorRef.current) {
      sensorRef.current.rotation.y = Math.sin(t * 0.5) * 0.7
    }
  })

  return (
    <group>
      {/* 灯杆基础与立杆 */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.22, 0.26, 0.12, 18]} />
        <meshStandardMaterial color="#1c2a22" metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.095, 2.4, 16]} />
        <meshStandardMaterial color="#2b3c33" metalness={0.9} roughness={0.28} />
      </mesh>

      {/* 顶部灯臂与灯头 */}
      <mesh position={[0.34, 2.44, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.72, 12]} />
        <meshStandardMaterial color="#2b3c33" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0.68, 2.38, 0]} rotation={[0, 0, 0.12]} castShadow>
        <boxGeometry args={[0.42, 0.07, 0.24]} />
        <meshStandardMaterial color="#22302a" metalness={0.85} roughness={0.35} />
      </mesh>
      <mesh position={[0.68, 2.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.36, 0.18]} />
        <meshStandardMaterial color="#fff3e0" emissive="#eef7ff" emissiveIntensity={2.2} />
      </mesh>

      {/* 摄像头模块（云台可转动） */}
      <group position={[-0.2, 2.16, 0]}>
        <mesh rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.3, 0.06, 0.06]} />
          <meshStandardMaterial color="#2b3c33" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh ref={sensorRef} position={[-0.32, -0.02, 0]}>
          <boxGeometry args={[0.18, 0.12, 0.12]} />
          <meshStandardMaterial color="#151f1a" metalness={0.75} roughness={0.4} />
        </mesh>
        <mesh position={[-0.42, -0.02, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.03, 14]} />
          <meshStandardMaterial color="#0b120e" emissive="#35c08a" emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* 环境传感器盒（温湿度 / 噪声 / PM2.5） */}
      {[1.55, 1.32].map((y, i) => (
        <mesh key={`env-${i}`} position={[0.11, y, 0]}>
          <boxGeometry args={[0.12, 0.1, 0.16]} />
          <meshStandardMaterial
            color="#1a2620"
            emissive="#35c08a"
            emissiveIntensity={i === 0 ? 0.55 : 0.3}
            metalness={0.7}
            roughness={0.45}
          />
        </mesh>
      ))}

      {/* 通信微站（杆体中部挂载） */}
      <group position={[0, 1.02, 0]}>
        <mesh>
          <boxGeometry args={[0.16, 0.42, 0.16]} />
          <meshStandardMaterial color="#1d2a24" metalness={0.8} roughness={0.36} />
        </mesh>
        <mesh position={[0.09, 0.1, 0]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.02, 0.3, 0.12]} />
          <meshStandardMaterial color="#7ff0c0" emissive="#35c08a" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* 覆盖波束示意（自杆顶扩散） */}
      {[0.5, 0.78, 1.06].map((r, i) => (
        <mesh key={`beam-${i}`} position={[0, 2.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + 0.015, 40]} />
          <meshBasicMaterial
            color="#35c08a"
            transparent
            opacity={0.22 - i * 0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* 路侧人行道底座 */}
      <mesh position={[0, 0, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 28]} />
        <meshStandardMaterial color="#16211c" roughness={0.85} metalness={0.2} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 4. C-V2X 路侧单元与车载终端（Y2）                                    */
/* ------------------------------------------------------------------ */
export function CV2xRsu() {
  const carRef = useRef<THREE.Group>(null)
  const antennaGlow = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (carRef.current) {
      carRef.current.position.z = Math.sin(t * 0.35) * 0.75
      carRef.current.position.x = -0.35 + Math.sin(t * 0.35 + 1.2) * 0.08
    }
    if (antennaGlow.current) {
      const mat = antennaGlow.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.1 + Math.sin(t * 4) * 0.7
    }
  })

  return (
    <group>
      {/* RSU 立柱 */}
      <mesh position={[0.85, 0.6, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 1.2, 14]} />
        <meshStandardMaterial color="#20302a" metalness={0.88} roughness={0.3} />
      </mesh>
      <mesh position={[0.85, 0.04, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.08, 16]} />
        <meshStandardMaterial color="#16241f" metalness={0.6} roughness={0.55} />
      </mesh>

      {/* 路侧单元主体机箱 */}
      <mesh position={[0.85, 1.34, 0]} castShadow>
        <boxGeometry args={[0.3, 0.36, 0.26]} />
        <meshStandardMaterial color="#1b2a24" metalness={0.82} roughness={0.34} />
      </mesh>
      {/* 斜置天线罩（正面朝向来车方向） */}
      <mesh position={[0.85, 1.4, 0.19]} rotation={[0.42, 0, 0]}>
        <boxGeometry args={[0.26, 0.3, 0.05]} />
        <meshStandardMaterial color="#26403a" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh ref={antennaGlow} position={[0.85, 1.4, 0.22]} rotation={[0.42, 0, 0]}>
        <planeGeometry args={[0.2, 0.24]} />
        <meshStandardMaterial color="#8fffd8" emissive="#35c08a" emissiveIntensity={1.4} />
      </mesh>

      {/* 侧向补盲天线 */}
      <mesh position={[0.68, 1.34, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.06, 0.02, 0.18]} />
        <meshStandardMaterial color="#35c08a" emissive="#35c08a" emissiveIntensity={1.2} />
      </mesh>

      {/* 车载终端（沿道路方向缓慢移动） */}
      <group ref={carRef}>
        {/* 车身 */}
        <mesh position={[-0.35, 0.2, 0]} castShadow>
          <boxGeometry args={[0.42, 0.2, 0.86]} />
          <meshStandardMaterial color="#1d3a30" metalness={0.78} roughness={0.32} />
        </mesh>
        {/* 座舱 */}
        <mesh position={[-0.35, 0.34, 0.04]}>
          <boxGeometry args={[0.36, 0.14, 0.44]} />
          <meshStandardMaterial color="#0f2019" metalness={0.6} roughness={0.3} />
        </mesh>
        {/* 车顶 OBU 天线 */}
        <mesh position={[-0.35, 0.44, -0.06]}>
          <cylinderGeometry args={[0.014, 0.014, 0.16, 8]} />
          <meshStandardMaterial color="#9fffd8" emissive="#35c08a" emissiveIntensity={1.6} />
        </mesh>
        {/* 车轮 */}
        {[-0.3, 0.3].map((z, i) =>
          [-1, 1].map((dir) => (
            <mesh
              key={`carwheel-${i}-${dir}`}
              position={[-0.35 + dir * 0.22, 0.1, z]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.1, 0.1, 0.07, 14]} />
              <meshStandardMaterial color="#0d1512" metalness={0.4} roughness={0.75} />
            </mesh>
          )),
        )}
      </group>

      {/* RSU 与车之间的 V2X 直连链路（虚线状光点） */}
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={`v2x-${i}`} position={[0.4 - i * 0.12, 0.9 - i * 0.06, 0.06]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#b6ffe4" emissive="#35c08a" emissiveIntensity={1.8} />
        </mesh>
      ))}

      {/* 路面基板 */}
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshStandardMaterial color="#111b17" roughness={0.9} metalness={0.15} />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 5. 远程医疗会诊终端与超声机械臂（Y3）                                */
/* ------------------------------------------------------------------ */
export function TelemedicineCart() {
  const screenRef = useRef<THREE.Mesh>(null)
  const armRef = useRef<THREE.Group>(null)
  const probeRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (screenRef.current) {
      const mat = screenRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = 1.1 + Math.sin(t * 1.6) * 0.35
    }
    // 机械臂缓慢扫查
    if (armRef.current) armRef.current.rotation.y = Math.sin(t * 0.4) * 0.22
    if (probeRef.current) probeRef.current.position.y = -0.26 + Math.sin(t * 1.1) * 0.04
  })

  return (
    <group>
      {/* 会诊推车主体 */}
      <mesh position={[-0.5, 0.5, 0]} castShadow>
        <boxGeometry args={[0.62, 1.0, 0.5]} />
        <meshStandardMaterial color="#2a1620" metalness={0.72} roughness={0.38} />
      </mesh>
      {/* 推车抽屉层 */}
      {[0.3, 0.56, 0.82].map((y, i) => (
        <mesh key={`drawer-${i}`} position={[-0.5, y, 0.26]}>
          <boxGeometry args={[0.56, 0.2, 0.02]} />
          <meshStandardMaterial color="#3a1e2b" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* 主会诊显示屏 */}
      <mesh position={[-0.5, 1.34, 0.02]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[0.78, 0.46, 0.04]} />
        <meshStandardMaterial color="#1a0d14" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh ref={screenRef} position={[-0.5, 1.34, 0.05]}>
        <planeGeometry args={[0.7, 0.38]} />
        <meshStandardMaterial color="#ffd0e0" emissive="#e0648c" emissiveIntensity={1.2} />
      </mesh>
      {/* 摄像与拾音模块 */}
      <mesh position={[-0.5, 1.62, 0.02]}>
        <boxGeometry args={[0.14, 0.08, 0.08]} />
        <meshStandardMaterial color="#2a1620" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-0.5, 1.62, 0.07]}>
        <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
        <meshStandardMaterial color="#12060b" emissive="#8fb0ff" emissiveIntensity={1.1} />
      </mesh>
      {/* 推车脚轮 */}
      {[-0.72, -0.28].map((x, i) =>
        [-1, 1].map((dir) => (
          <mesh key={`castor-${i}-${dir}`} position={[x, 0.05, dir * 0.22]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 12]} />
            <meshStandardMaterial color="#120a0e" metalness={0.5} roughness={0.7} />
          </mesh>
        )),
      )}

      {/* 超声机械臂（多关节） */}
      <group ref={armRef} position={[0.55, 0, 0]}>
        {/* 底座 */}
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.26, 0.32, 0.2, 20]} />
          <meshStandardMaterial color="#2a1620" metalness={0.82} roughness={0.34} />
        </mesh>
        {/* 第一关节 */}
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.62, 14]} />
          <meshStandardMaterial color="#4a2634" metalness={0.88} roughness={0.28} />
        </mesh>
        {/* 第二段臂（前伸） */}
        <mesh position={[0, 0.84, 0.22]} rotation={[Math.PI / 2.4, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.56, 14]} />
          <meshStandardMaterial color="#e0648c" emissive="#e0648c" emissiveIntensity={0.35} metalness={0.75} roughness={0.32} />
        </mesh>
        {/* 第三段臂（下探至检查床） */}
        <group ref={probeRef} position={[0, 0.28, 0.62]}>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.045, 0.045, 0.36, 12]} />
            <meshStandardMaterial color="#3a1f2a" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* 超声探头 */}
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[0.1, 0.16, 0.08]} />
            <meshStandardMaterial color="#f0e6ea" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.15, 0]}>
            <boxGeometry args={[0.08, 0.03, 0.06]} />
            <meshStandardMaterial color="#8fffdf" emissive="#35c08a" emissiveIntensity={1.3} />
          </mesh>
        </group>
      </group>

      {/* 检查床示意 */}
      <mesh position={[0.85, 0.34, 0.72]} castShadow>
        <boxGeometry args={[0.6, 0.08, 1.0]} />
        <meshStandardMaterial color="#221620" metalness={0.5} roughness={0.55} />
      </mesh>
      {[
        [0.6, 0.16, 0.26],
        [1.1, 0.16, 0.26],
        [0.6, 0.16, 1.18],
        [1.1, 0.16, 1.18],
      ].map((p, i) => (
        <mesh key={`bedleg-${i}`} position={[p[0], p[1], p[2]]}>
          <cylinderGeometry args={[0.028, 0.028, 0.32, 10]} />
          <meshStandardMaterial color="#2a1620" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}

      {/* 远程链路（会诊信号上行） */}
      {[0.9, 1.16, 1.42].map((r, i) => (
        <mesh key={`link-${i}`} position={[-0.5, 1.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r * 0.24, r * 0.24 + 0.01, 28]} />
          <meshBasicMaterial color="#ff9ec0" transparent opacity={0.35 - i * 0.09} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* 6. 应急通信车与卫星便携站（Y3）                                      */
/* ------------------------------------------------------------------ */
export function EmergencyCommsTruck() {
  const beaconRef = useRef<THREE.Mesh>(null)
  const dishRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = Math.sin(t * 5) > 0 ? 2.6 : 0.5
    }
    if (dishRef.current) dishRef.current.rotation.y = Math.sin(t * 0.3) * 0.4
  })

  return (
    <group>
      {/* 车体（厢式） */}
      <mesh position={[0, 0.62, 0.1]} castShadow>
        <boxGeometry args={[0.92, 0.62, 1.5]} />
        <meshStandardMaterial color="#3a1a26" metalness={0.75} roughness={0.34} />
      </mesh>
      {/* 驾驶室 */}
      <mesh position={[0, 0.52, 0.98]} castShadow>
        <boxGeometry args={[0.86, 0.5, 0.5]} />
        <meshStandardMaterial color="#5a2434" metalness={0.72} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.58, 1.22]}>
        <boxGeometry args={[0.76, 0.22, 0.02]} />
        <meshStandardMaterial color="#0e1a22" metalness={0.6} roughness={0.25} />
      </mesh>
      {/* 车顶警示灯与云台摄像机 */}
      <mesh ref={beaconRef} position={[0, 0.97, 0.9]}>
        <cylinderGeometry args={[0.06, 0.06, 0.08, 12]} />
        <meshStandardMaterial color="#ff7aa8" emissive="#e0648c" emissiveIntensity={2} />
      </mesh>
      <mesh position={[0, 0.95, 0.42]}>
        <cylinderGeometry args={[0.045, 0.055, 0.14, 12]} />
        <meshStandardMaterial color="#241018" metalness={0.8} roughness={0.35} />
      </mesh>
      {/* 车身侧板（应急标识色带） */}
      <mesh position={[0.465, 0.62, 0.1]}>
        <boxGeometry args={[0.01, 0.2, 1.4]} />
        <meshStandardMaterial color="#ffd0de" emissive="#e0648c" emissiveIntensity={0.7} />
      </mesh>
      {/* 车轮 */}
      {[-0.5, 0.55, 1.0].map((z, i) =>
        [-1, 1].map((dir) => (
          <mesh key={`twheel-${i}-${dir}`} position={[dir * 0.47, 0.16, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 0.1, 16]} />
            <meshStandardMaterial color="#0d090b" metalness={0.45} roughness={0.75} />
          </mesh>
        )),
      )}

      {/* 升起的天线桅杆（多节套筒） */}
      <mesh position={[0, 1.34, -0.4]}>
        <cylinderGeometry args={[0.055, 0.075, 0.72, 14]} />
        <meshStandardMaterial color="#2a1a20" metalness={0.9} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.92, -0.4]}>
        <cylinderGeometry args={[0.035, 0.05, 0.5, 12]} />
        <meshStandardMaterial color="#3a242c" metalness={0.9} roughness={0.28} />
      </mesh>
      {/* 桅杆顶部的微波/卫星终端 */}
      <group ref={dishRef} position={[0, 2.24, -0.4]}>
        <mesh rotation={[Math.PI / 2.6, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.06, 0.12, 20, 1, true]} />
          <meshStandardMaterial color="#e8d7dd" metalness={0.65} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.06, 0.14]} rotation={[Math.PI / 2.6, 0, 0]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#fff0f5" emissive="#e0648c" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* 卫星便携站（车旁小天线 + 便携终端箱） */}
      <group position={[-0.95, 0, 0.5]}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.34, 0.3, 0.26]} />
          <meshStandardMaterial color="#2a1620" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.33, 0]}>
          <boxGeometry args={[0.3, 0.02, 0.22]} />
          <meshStandardMaterial color="#1a0d14" emissive="#e0648c" emissiveIntensity={0.9} />
        </mesh>
        <mesh position={[0.18, 0.5, 0]} rotation={[0, 0, -0.4]}>
          <cylinderGeometry args={[0.018, 0.024, 0.7, 10]} />
          <meshStandardMaterial color="#3a242c" metalness={0.88} roughness={0.3} />
        </mesh>
        <mesh position={[0.3, 0.86, 0]} rotation={[0.6, 0, -0.4]}>
          <cylinderGeometry args={[0.19, 0.05, 0.08, 18, 1, true]} />
          <meshStandardMaterial color="#efe0e6" metalness={0.6} roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* 卫星链路示意点 */}
        {[0.06, 0.14, 0.22].map((y, i) => (
          <mesh key={`sat-${i}`} position={[0.3, 0.92 + y, 0]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#ffd6e4" emissive="#e0648c" emissiveIntensity={1.8} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** 应用厅模型注册表（供 models.tsx 的 MODEL_REGISTRY 合并） */
export const APPLICATION_MODELS = {
  'industrial-tsn-line': IndustrialTsnLine,
  'agv-wireless': AgvWireless,
  'smart-pole': SmartPole,
  'c-v2x-rsu': CV2xRsu,
  'telemedicine-cart': TelemedicineCart,
  'emergency-comms-truck': EmergencyCommsTruck,
} as const
