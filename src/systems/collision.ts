/**
 * 简易 2D 碰撞系统（XZ 平面）
 * ------------------------------------------------------------
 * 说明：
 * 1. 玩家抽象为半径 PLAYER_RADIUS 的圆，展台/立柱抽象为轴对齐矩形（AABB）。
 * 2. 房间四壁通过 bounds 边界约束实现，玩家无法穿墙；bounds 由所在展厅提供，
 *    因此同一套碰撞逻辑可服务多个展厅。
 * 3. 移动采用"分轴推进"策略：X、Z 分别试算，任一轴被阻挡则只保留另一轴，
 *    这样贴墙滑行不会卡死，也不会穿过障碍物。
 */

import type { HallBounds } from '../types'
import { EVOLUTION_LAYOUT } from '../data/halls'

export interface AABB {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/** 玩家碰撞半径（米） */
export const PLAYER_RADIUS = 0.45

/** 默认房间可行走范围（第一展厅演进厅，已扣除墙体厚度） */
export const ROOM: HallBounds = EVOLUTION_LAYOUT.bounds

/** 参观动线中轴两侧的安全走道宽度提示（用于布展，不参与碰撞） */
export const CORRIDOR_HALF_WIDTH = 3.2

/** 以展台中心与半边长生成碰撞盒 */
export function makeStandBox(x: number, z: number, half = 1.8): AABB {
  return {
    minX: x - half,
    maxX: x + half,
    minZ: z - half,
    maxZ: z + half,
  }
}

/** 判断坐标点（玩家圆）是否与边界或障碍物重叠 */
export function isBlocked(
  x: number,
  z: number,
  boxes: AABB[],
  radius = PLAYER_RADIUS,
  bounds: HallBounds = ROOM,
): boolean {
  if (
    x < bounds.minX + radius ||
    x > bounds.maxX - radius ||
    z < bounds.minZ + radius ||
    z > bounds.maxZ - radius
  ) {
    return true
  }

  for (let i = 0; i < boxes.length; i += 1) {
    const box = boxes[i]
    // 圆心到矩形的最近点
    const cx = Math.max(box.minX, Math.min(x, box.maxX))
    const cz = Math.max(box.minZ, Math.min(z, box.maxZ))
    const dx = x - cx
    const dz = z - cz
    if (dx * dx + dz * dz < radius * radius) {
      return true
    }
  }
  return false
}

/** 分轴推进：返回本次移动后允许到达的位置 */
export function tryMove(
  x: number,
  z: number,
  dx: number,
  dz: number,
  boxes: AABB[],
  radius = PLAYER_RADIUS,
  bounds: HallBounds = ROOM,
): { x: number; z: number } {
  let nextX = x
  let nextZ = z

  if (dx !== 0 && !isBlocked(x + dx, z, boxes, radius, bounds)) {
    nextX = x + dx
  }
  if (dz !== 0 && !isBlocked(nextX, z + dz, boxes, radius, bounds)) {
    nextZ = z + dz
  }
  return { x: nextX, z: nextZ }
}
