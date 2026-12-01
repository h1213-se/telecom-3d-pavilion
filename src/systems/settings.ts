/**
 * 展厅可调参数集中配置
 * ------------------------------------------------------------
 * 视角灵敏度、相机高度、第三人称跟随距离等易调参数集中在此，
 * 顶部工具栏/操作说明面板会同步展示其中的灵敏度数值，便于后续调整。
 */

/**
 * 鼠标转视角灵敏度（弧度 / 像素）。
 * three 内置基准为 0.002（弧度/像素），原项目沿用 1 倍基准；
 * 现下调到 0.0009，约为原来的 45%（≈ 一半），360° 转身需要更大的鼠标位移。
 */
export const MOUSE_SENSITIVITY = 0.0009

/** three PointerLockControls 内部基准灵敏度，仅用于把上面的值换算成 pointerSpeed */
export const BASE_MOUSE_SENSITIVITY = 0.002

/** 传给 PointerLockControls 的速度倍率（0.45 倍） */
export const POINTER_SPEED = MOUSE_SENSITIVITY / BASE_MOUSE_SENSITIVITY

/** 相机/眼睛高度（米），第一人称与第三人称共用，切换时不产生高度突跳 */
export const EYE_HEIGHT = 1.62

/** 第三人称跟随距离（米） */
export const THIRD_PERSON_DISTANCE = 3.3

/** 第三人称相机因墙体/展台收缩后的最小距离 */
export const THIRD_PERSON_MIN_DISTANCE = 0.6

/** 第三人称“过肩”横向偏移（米），避免角色正好挡住屏幕中心的展品 */
export const THIRD_PERSON_SHOULDER_OFFSET = 0.62

/** 第三人称相机的碰撞探测半径（米） */
export const CAMERA_COLLISION_RADIUS = 0.26

/** 第一/第三人称切换的平滑插值速度（越大越快） */
export const VIEW_BLEND_SPEED = 5.5

/** 第三人称下相机距离小于该值时隐藏人物，避免镜头穿模 */
export const CHARACTER_HIDE_DISTANCE = 0.9

/** 环境音乐基准音量（0~1） */
export const MUSIC_VOLUME = 0.16
