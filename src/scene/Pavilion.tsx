import { useMemo, useRef } from 'react'
import { Html, MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { HallId, HallLayout } from '../types'
import { getHallExhibits } from '../data/exhibits'

/**
 * 展厅建筑与环境（按展厅参数化）
 * ------------------------------------------------------------
 * 包含：反射地面、四面墙体、墙面发光线条、顶部灯带与灯光、
 *       展区地面色带与区标牌、参观动线引导线、入口门框。
 * 四个展厅共用同一套结构，通过 HallLayout 的尺寸/展区与主题色区分：
 *   演进厅（evolution）：暖金 + 天蓝，8m 层高，纵向主灯带；
 *   组网厅（network）：青蓝冷色系，6.6m 层高，天花网格灯带体现网络结构感。
 * 全部为程序化几何体，不依赖外部模型与贴图。
 */

/** 默认房间尺寸（演进厅，与 systems/collision.ts 的 ROOM 保持一致） */
export const ROOM_SIZE = {
  width: 35.2,
  depth: 67.2,
  height: 8,
}

interface HallTheme {
  floorColor: string
  floorMetalness: number
  floorRoughness: number
  gridMajor: string
  gridMinor: string
  routeColor: string
  tickColor: string
  wallColor: string
  wallEmissive: string
  wallEmissiveIntensity: number
  lineColorA: string
  lineColorB: string
  ribColor: string
  ribEmissive: string
  ceilingColor: string
  lampPrimary: string
  lampWarm: string
  fillColor: string
  aisleColors: [string, string]
  ambientColor: string
  entryColor: string
}

const EVOLUTION_THEME: HallTheme = {
  floorColor: '#050b16',
  floorMetalness: 0.62,
  floorRoughness: 0.78,
  gridMajor: '#123a63',
  gridMinor: '#0a1c30',
  routeColor: '#ffcf6b',
  tickColor: '#c9922f',
  wallColor: '#0a1526',
  wallEmissive: '#0d2038',
  wallEmissiveIntensity: 0.55,
  lineColorA: '#2f8fd0',
  lineColorB: '#c9922f',
  ribColor: '#123a5e',
  ribEmissive: '#0f3f6b',
  ceilingColor: '#04080f',
  lampPrimary: '#bcd9ff',
  lampWarm: '#ffd27a',
  fillColor: '#dbe9ff',
  aisleColors: ['#8fb6e0', '#d8b073'],
  ambientColor: '#6b8cb8',
  entryColor: '#c9922f',
}

const NETWORK_THEME: HallTheme = {
  floorColor: '#03101a',
  floorMetalness: 0.58,
  floorRoughness: 0.7,
  gridMajor: '#0f4a58',
  gridMinor: '#07232e',
  routeColor: '#4fe3f0',
  tickColor: '#1f8fa3',
  wallColor: '#061620',
  wallEmissive: '#0a2a36',
  wallEmissiveIntensity: 0.62,
  lineColorA: '#22d3e8',
  lineColorB: '#38a9d6',
  ribColor: '#0e3a48',
  ribEmissive: '#0d4a5c',
  ceilingColor: '#030c13',
  lampPrimary: '#a8f2ff',
  lampWarm: '#7fe3f0',
  fillColor: '#d6f7ff',
  aisleColors: ['#6fdcf0', '#3fa9c9'],
  ambientColor: '#5fb6cc',
  entryColor: '#2fd0e0',
}

/**
 * 应用厅（第三展厅）：暖橙金 + 青绿 + 玫红的暖色体系，
 * 墙面以暖色洗墙灯带为主，天花补充点阵光斑，从色温上与前一厅的青蓝冷调明确区分。
 */
const APPLICATION_THEME: HallTheme = {
  floorColor: '#120a04',
  floorMetalness: 0.52,
  floorRoughness: 0.74,
  gridMajor: '#5c3413',
  gridMinor: '#2a1808',
  routeColor: '#e08b3c',
  tickColor: '#a85f22',
  wallColor: '#1a1108',
  wallEmissive: '#3a2008',
  wallEmissiveIntensity: 0.7,
  lineColorA: '#e08b3c',
  lineColorB: '#35c08a',
  ribColor: '#4a2c12',
  ribEmissive: '#6b3c12',
  ceilingColor: '#0a0603',
  lampPrimary: '#ffd9a8',
  lampWarm: '#ff9f4a',
  fillColor: '#ffe8cc',
  aisleColors: ['#e08b3c', '#35c08a'],
  ambientColor: '#c79a6a',
  entryColor: '#e0648c',
}

/**
 * 未来厅（第四展厅）：深空蓝紫 + 霓虹紫 + 冷青，
 * 墙面做渐变光幕、空间内漂浮光粒，层高最高，整体最"未来感"。
 */
const FUTURE_THEME: HallTheme = {
  floorColor: '#050312',
  floorMetalness: 0.72,
  floorRoughness: 0.55,
  gridMajor: '#2a2a6e',
  gridMinor: '#12102e',
  routeColor: '#8b5cf6',
  tickColor: '#5b6ce0',
  wallColor: '#070518',
  wallEmissive: '#140f38',
  wallEmissiveIntensity: 0.78,
  lineColorA: '#8b5cf6',
  lineColorB: '#22d3ee',
  ribColor: '#1a1746',
  ribEmissive: '#2a2270',
  ceilingColor: '#03020a',
  lampPrimary: '#dcd6ff',
  lampWarm: '#a78bfa',
  fillColor: '#e8e2ff',
  aisleColors: ['#8b5cf6', '#22d3ee'],
  ambientColor: '#8e86d8',
  entryColor: '#5b6ce0',
}

const HALL_THEMES: Record<HallId, HallTheme> = {
  evolution: EVOLUTION_THEME,
  network: NETWORK_THEME,
  application: APPLICATION_THEME,
  future: FUTURE_THEME,
}

/** 入口门框铭牌文案（随展厅切换） */
const ENTRY_LABEL: Record<HallId, { title: string; sub: string }> = {
  evolution: { title: '参观起点', sub: '正对动线，沿金色引导线向北参观' },
  network: { title: '组网厅起点', sub: '正对动线，沿青蓝引导线向北参观' },
  application: { title: '应用厅起点', sub: '正对动线，沿暖橙引导线向北参观' },
  future: { title: '未来厅起点', sub: '正对动线，沿紫色光幕通道向北参观' },
}

/** 应用厅天花点阵光斑（程序化小圆点阵列，模拟暖色筒灯阵列） */
function ApplicationDotCeiling({ width, depth, height }: { width: number; depth: number; height: number }) {
  const xs = useMemo(() => {
    const count = Math.max(5, Math.round(width / 3.2))
    const step = (width - 4) / Math.max(1, count - 1)
    return Array.from({ length: count }, (_, i) => -width / 2 + 2 + i * step)
  }, [width])
  const zs = useMemo(() => {
    const count = Math.max(8, Math.round(depth / 3.6))
    const step = (depth - 6) / Math.max(1, count - 1)
    return Array.from({ length: count }, (_, i) => -depth / 2 + 3 + i * step)
  }, [depth])

  return (
    <group position={[0, height - 0.12, 0]}>
      {xs.map((x, i) =>
        zs.map((z, j) => (
          <mesh key={`dot-${i}-${j}`} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[(i + j) % 3 === 0 ? 0.16 : 0.1, 12]} />
            <meshStandardMaterial
              color={(i + j) % 3 === 0 ? '#ffd08a' : '#ffb066'}
              emissive={(i + j) % 3 === 0 ? '#ffb35c' : '#ff8c3a'}
              emissiveIntensity={(i + j) % 3 === 0 ? 2.2 : 1.3}
            />
          </mesh>
        )),
      )}
    </group>
  )
}

/** 未来厅墙面渐变光幕（东西墙各一片，越靠上越亮，模拟"墙体发光"） */
function FutureLightCurtains({ width, depth, height }: { width: number; depth: number; height: number }) {
  const halfW = width / 2
  return (
    <group>
      {[halfW - 0.12, -halfW + 0.12].map((x, i) => (
        <group key={`curtain-${i}`}>
          {[0, 0.34, 0.68].map((ratio, k) => {
            const segH = (height - 0.6) / 3
            return (
              <mesh
                key={`seg-${k}`}
                position={[x, 0.3 + segH * (k + 0.5), 0]}
                rotation={[0, (i === 0 ? -1 : 1) * (Math.PI / 2), 0]}
              >
                <planeGeometry args={[depth - 3, segH - 0.06]} />
                <meshBasicMaterial
                  color={k === 2 ? '#22d3ee' : k === 1 ? '#8b5cf6' : '#5b6ce0'}
                  transparent
                  opacity={0.05 + ratio * 0.09}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

/** 未来厅漂浮光粒（单一 BufferGeometry 点集，缓慢上浮，性能开销极小） */
function FloatingMotes({ width, depth, height }: { width: number; depth: number; height: number }) {
  const ref = useRef<THREE.Points>(null)
  const geometry = useMemo(() => {
    const count = 260
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * (width - 3)
      positions[i * 3 + 1] = 0.6 + Math.random() * (height - 1.6)
      positions[i * 3 + 2] = (Math.random() - 0.5) * (depth - 3)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [width, depth, height])

  useFrame((_, delta) => {
    if (!ref.current) return
    const positions = ref.current.geometry.getAttribute('position') as THREE.BufferAttribute
    const array = positions.array as Float32Array
    const step = Math.min(delta, 0.05)
    for (let i = 1; i < array.length; i += 3) {
      array[i] += step * 0.22
      if (array[i] > height - 0.9) array[i] = 0.6
    }
    positions.needsUpdate = true
  })

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        size={0.075}
        color="#a8b4ff"
        transparent
        opacity={0.55}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export function Pavilion({ layout }: { layout: HallLayout }) {
  const theme = HALL_THEMES[layout.id]
  const room = {
    width: layout.bounds.maxX - layout.bounds.minX,
    depth: layout.bounds.maxZ - layout.bounds.minZ,
    height: layout.size.height,
  }
  const halfW = room.width / 2
  const halfD = room.depth / 2
  const zones = layout.zones
  const exhibits = getHallExhibits(layout.id)

  // 顶部灯带条数随房间进深自适应
  const longStripX = room.width >= 30 ? [-11.5, 0, 11.5] : [-9, 0, 9]
  const transverseCount = Math.max(4, Math.round(room.depth / 7))
  const ribCount = Math.max(4, Math.round(room.depth / 6))
  const tickCount = Math.max(6, Math.round(room.depth / 4.6))
  // Point lights are among the most expensive per-pixel parts of this scene;
  // keep route fill broad and overlapping instead of placing one every 4m.
  // Fewer broad lights keep the forward renderer responsive when a new hall
  // first appears during the transition, especially on integrated GPUs.
  const aisleLightCount = Math.max(4, Math.round(room.depth / 15))
  const lampZ = [-room.depth / 4, 0, room.depth / 4]

  return (
    <group>
      {/* ---------------- 地面（带反射） ---------------- */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[room.width, room.depth]} />
        <MeshReflectorMaterial
          resolution={256}
          mirror={
            layout.id === 'future' ? 0.78 : layout.id === 'network' ? 0.55 : 0.62
          }
          blur={[280, 90]}
          mixBlur={1}
          mixStrength={9}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.35}
          color={theme.floorColor}
          metalness={theme.floorMetalness}
          roughness={theme.floorRoughness}
        />
      </mesh>

      {/* 地面网格线（科技感细节） */}
      <gridHelper
        args={[Math.max(room.width, room.depth), Math.round(Math.max(room.width, room.depth) / 2), theme.gridMajor, theme.gridMinor]}
        position={[0, 0.004, 0]}
      />

      {/* ---------------- 展区地面色带 ---------------- */}
      {zones.map((zone) => {
        const z1 = Math.min(zone.zRange[0], zone.zRange[1])
        const z2 = Math.max(zone.zRange[0], zone.zRange[1])
        const center = (z1 + z2) / 2
        const depth = Math.max(1.2, z2 - z1)
        return (
          <mesh key={zone.id} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, center]}>
            <planeGeometry args={[room.width - 1.2, depth - 0.6]} />
            <meshBasicMaterial color={zone.accent} transparent opacity={0.055} depthWrite={false} />
          </mesh>
        )
      })}

      {/* ---------------- 参观动线引导线 ---------------- */}
      {[-3.4, 3.4].map((x, i) => (
        <mesh key={i} position={[x, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.07, room.depth - 2]} />
          <meshBasicMaterial color={theme.routeColor} transparent opacity={0.32} depthWrite={false} />
        </mesh>
      ))}
      {/* 动线上的横向节拍刻度 */}
      {Array.from({ length: tickCount }).map((_, i) => {
        const step = (room.depth - 3.2) / Math.max(1, tickCount - 1)
        return (
          <mesh
            key={`t-${i}`}
            position={[0, 0.012, -halfD + 1.6 + i * step]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[6.9, 0.045]} />
            <meshBasicMaterial color={theme.tickColor} transparent opacity={0.16} depthWrite={false} />
          </mesh>
        )
      })}

      {/* ---------------- 四面墙体 ---------------- */}
      {/* 北墙（-Z 尽端：两厅的时空门都设在此端墙前） */}
      <mesh position={[0, room.height / 2, -halfD - 0.2]} receiveShadow>
        <boxGeometry args={[room.width + 0.8, room.height, 0.4]} />
        <meshStandardMaterial
          color={theme.wallColor}
          emissive={theme.wallEmissive}
          emissiveIntensity={theme.wallEmissiveIntensity}
          metalness={0.35}
          roughness={0.85}
        />
      </mesh>
      {/* 南墙（+Z 入口尽端，玩家出生点一侧） */}
      <mesh position={[0, room.height / 2, halfD + 0.2]} receiveShadow>
        <boxGeometry args={[room.width + 0.8, room.height, 0.4]} />
        <meshStandardMaterial
          color={theme.wallColor}
          emissive={theme.wallEmissive}
          emissiveIntensity={theme.wallEmissiveIntensity}
          metalness={0.35}
          roughness={0.85}
        />
      </mesh>
      {/* 东墙 */}
      <mesh position={[halfW + 0.2, room.height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.4, room.height, room.depth + 0.8]} />
        <meshStandardMaterial
          color={theme.wallColor}
          emissive={theme.wallEmissive}
          emissiveIntensity={theme.wallEmissiveIntensity - 0.05}
          metalness={0.35}
          roughness={0.88}
        />
      </mesh>
      {/* 西墙 */}
      <mesh position={[-halfW - 0.2, room.height / 2, 0]} receiveShadow>
        <boxGeometry args={[0.4, room.height, room.depth + 0.8]} />
        <meshStandardMaterial
          color={theme.wallColor}
          emissive={theme.wallEmissive}
          emissiveIntensity={theme.wallEmissiveIntensity - 0.05}
          metalness={0.35}
          roughness={0.88}
        />
      </mesh>

      {/* ---------------- 墙面发光线条 ---------------- */}
      {[1.1, 2.8, 4.6].map((y, i) => (
        <group key={y}>
          {/* 东西墙 */}
          {[halfW - 0.05, -halfW + 0.05].map((x, j) => (
            <mesh key={j} position={[x, y, 0]}>
              <boxGeometry args={[0.04, 0.05, room.depth - 1]} />
              <meshStandardMaterial
                color={theme.lineColorA}
                emissive={j === 0 ? theme.lineColorA : theme.lineColorB}
                emissiveIntensity={i === 1 ? 1.5 : 0.85}
              />
            </mesh>
          ))}
          {/* 南北墙 */}
          {[halfD - 0.05, -halfD + 0.05].map((z, j) => (
            <mesh key={`z-${j}`} position={[0, y, z]}>
              <boxGeometry args={[room.width - 1, 0.05, 0.04]} />
              <meshStandardMaterial
                color={theme.lineColorA}
                emissive={theme.lineColorA}
                emissiveIntensity={0.85}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* 墙面竖向装饰肋 */}
      {Array.from({ length: ribCount }).map((_, i) => {
        const step = (room.depth - 2) / Math.max(1, ribCount - 1)
        const z = -halfD + 1 + i * step
        return (
          <group key={`rib-${i}`}>
            {[halfW - 0.06, -halfW + 0.06].map((x, j) => (
              <mesh key={j} position={[x, room.height / 2 - 0.4, z]}>
                <boxGeometry args={[0.06, room.height - 1.6, 0.06]} />
                <meshStandardMaterial
                  color={theme.ribColor}
                  emissive={theme.ribEmissive}
                  emissiveIntensity={0.6}
                />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* ---------------- 天花板 ---------------- */}
      <mesh position={[0, room.height + 0.1, 0]}>
        <boxGeometry args={[room.width + 0.8, 0.3, room.depth + 0.8]} />
        <meshStandardMaterial color={theme.ceilingColor} metalness={0.4} roughness={0.9} />
      </mesh>
      {/* 顶部纵向灯带 */}
      {longStripX.map((x, i) => (
        <mesh key={`ls-${i}`} position={[x, room.height - 0.06, 0]}>
          <boxGeometry args={[0.22, 0.06, room.depth - 4]} />
          <meshStandardMaterial
            color={theme.lampPrimary}
            emissive={i === Math.floor(longStripX.length / 2) ? theme.lampWarm : theme.lineColorA}
            emissiveIntensity={i === Math.floor(longStripX.length / 2) ? 1.9 : 1.4}
          />
        </mesh>
      ))}
      {/* 顶部横向灯带（组网厅加密，形成网格灯带） */}
      {Array.from({ length: transverseCount }).map((_, i) => {
        const step = (room.depth - 6) / Math.max(1, transverseCount - 1)
        const z = -halfD + 3 + i * step
        return (
          <mesh key={`csl-${i}`} position={[0, room.height - 0.055, z]}>
            <boxGeometry args={[room.width - 4, 0.05, 0.18]} />
            <meshStandardMaterial
              color={theme.lampPrimary}
              emissive={theme.lineColorA}
              emissiveIntensity={
                layout.id === 'network' ? 1.15 : layout.id === 'future' ? 1.3 : 0.95
              }
            />
          </mesh>
        )
      })}
      {/* 组网厅额外：天花网格细分灯带（体现网络节点结构） */}
      {layout.id === 'network' &&
        [-8, -4, 0, 4, 8].map((x, i) => (
          <mesh key={`net-grid-${i}`} position={[x, room.height - 0.09, 0]}>
            <boxGeometry args={[0.06, 0.04, room.depth - 5]} />
            <meshStandardMaterial color="#9be8f5" emissive="#26c6da" emissiveIntensity={0.85} />
          </mesh>
        ))}
      {/* 应用厅额外：天花点阵光斑 + 东西墙暖色洗墙灯带 */}
      {layout.id === 'application' && (
        <>
          <ApplicationDotCeiling width={room.width} depth={room.depth} height={room.height} />
          {[halfW - 0.18, -halfW + 0.18].map((x, i) => (
            <mesh key={`app-wash-${i}`} position={[x, room.height * 0.62, 0]}>
              <boxGeometry args={[0.06, 0.1, room.depth - 6]} />
              <meshStandardMaterial color="#ffc98a" emissive="#ff9f4a" emissiveIntensity={1.5} />
            </mesh>
          ))}
        </>
      )}
      {/* 未来厅额外：墙面渐变光幕 + 空间漂浮光粒 */}
      {layout.id === 'future' && (
        <>
          <FutureLightCurtains width={room.width} depth={room.depth} height={room.height} />
          <FloatingMotes width={room.width} depth={room.depth} height={room.height} />
        </>
      )}

      {/* ---------------- 吊装灯具 ---------------- */}
      {lampZ.map((z, i) => (
        <group key={`lamp-${i}`} position={[0, 0, z]}>
          <mesh position={[0, room.height - 1.45, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 2.4, 8]} />
            <meshStandardMaterial color="#2a3546" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh position={[0, room.height - 2.7, 0]}>
            <cylinderGeometry args={[0.85, 0.6, 0.16, 32]} />
            <meshStandardMaterial color="#0e1a2a" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, room.height - 2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.72, 32]} />
            <meshStandardMaterial
              color="#ffe6b8"
              emissive={theme.lampPrimary}
              emissiveIntensity={2.4}
            />
          </mesh>
          <pointLight
            position={[0, Math.max(2.2, room.height - 3.0), 0]}
            intensity={45}
            distance={26}
            decay={2}
            color={theme.lampPrimary}
          />
        </group>
      ))}

      {/* ---------------- 灯光 ---------------- */}
      <ambientLight intensity={0.85} color={theme.ambientColor} />
      <hemisphereLight args={[theme.lineColorA, '#0a1524', 0.95]} />

      {/* 端墙洗墙光 */}
      {[halfD - 0.9, -halfD + 0.9].map((z, i) => {
        const inward = i === 0 ? -1 : 1
        return (
          <group key={`wash-${i}`}>
            <pointLight position={[0, 2.1, z]} intensity={30} distance={16} decay={2} color={theme.lineColorA} />
            {/* 墙脚地脚灯条 */}
            <mesh position={[0, 0.07, z + inward * 0.42]}>
              <boxGeometry args={[room.width - 2.4, 0.06, 0.14]} />
              <meshStandardMaterial
                color={theme.routeColor}
                emissive={theme.routeColor}
                emissiveIntensity={1.6}
              />
            </mesh>
            {/* 端墙中部竖向洗墙灯条 */}
            {[-9.5, 9.5].map((x, j) => (
              <mesh key={`washbar-${j}`} position={[x, 2.6, z + inward * 0.28]}>
                <boxGeometry args={[0.1, 5.0, 0.06]} />
                <meshStandardMaterial
                  color={theme.lampPrimary}
                  emissive={theme.lineColorA}
                  emissiveIntensity={1.1}
                />
              </mesh>
            ))}
          </group>
        )
      })}

      {/* 通道补光：沿参观动线每 4m 一组 */}
      {Array.from({ length: aisleLightCount }).map((_, i) => {
        const step = (room.depth - 4) / Math.max(1, aisleLightCount - 1)
        const z = -halfD + 2 + i * step
        return (
          <pointLight
            key={`aisle-${i}`}
            position={[0, 1.15, z]}
            intensity={7}
            distance={9}
            decay={2}
            color={theme.aisleColors[i % 2]}
          />
        )
      })}

      {/* 各展区的主题氛围灯 */}
      {zones.map((zone) => {
        const center = (zone.zRange[0] + zone.zRange[1]) / 2
        return (
          <group key={`zone-light-${zone.id}`}>
            <pointLight
              position={[0, room.height - 2.4, center]}
              intensity={38}
              distance={24}
              decay={2}
              color={zone.accent}
            />
          </group>
        )
      })}

      {/* 展台顶部补光：按展品坐标自动布置 */}
      {exhibits.filter((_, i) => i % 2 === 0).map((exhibit, i) => (
        <pointLight
          key={`fill-${exhibit.id}-${i}`}
          position={[exhibit.position[0], 4.4, exhibit.position[2]]}
          intensity={16}
          distance={9}
          decay={2}
          color={theme.fillColor}
        />
      ))}

      {/* ---------------- 展区区标牌 ---------------- */}
      {zones.map((zone) => {
        const center = (zone.zRange[0] + zone.zRange[1]) / 2
        return (
          <Html
            key={`sign-${zone.id}`}
            position={[0, room.height - 1.6, center]}
            center
            distanceFactor={16}
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            <div className="zone-sign">
              <span className="zone-sign__period">{zone.period}</span>
              <strong className="zone-sign__name">{zone.name}</strong>
              <span className="zone-sign__sub">{zone.summary}</span>
            </div>
          </Html>
        )
      })}

      {/* ---------------- 入口门框 ---------------- */}
      <group position={[0, 0, halfD - 0.35]}>
        <mesh position={[0, 3, 0]}>
          <boxGeometry args={[7.2, 0.18, 0.18]} />
          <meshStandardMaterial
            color={theme.entryColor}
            emissive={theme.entryColor}
            emissiveIntensity={1.6}
          />
        </mesh>
        {[-3.6, 3.6].map((x, i) => (
          <mesh key={i} position={[x, 1.5, 0]}>
            <boxGeometry args={[0.18, 3, 0.18]} />
            <meshStandardMaterial
              color={theme.entryColor}
              emissive={theme.entryColor}
              emissiveIntensity={1.1}
            />
          </mesh>
        ))}
        <Html position={[0, 3.7, 0]} center distanceFactor={11} style={{ pointerEvents: 'none' }}>
          <div className="zone-sign zone-sign--entry">
            <span className="zone-sign__period">ENTRANCE</span>
            <strong className="zone-sign__name">{ENTRY_LABEL[layout.id].title}</strong>
            <span className="zone-sign__sub">{ENTRY_LABEL[layout.id].sub}</span>
          </div>
        </Html>
      </group>
    </group>
  )
}

