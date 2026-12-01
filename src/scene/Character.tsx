import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

/**
 * KayKit Rogue humanoid, distributed as a textured, rigged GLB under CC0.
 * The character faces +Z in its source asset; the π local turn makes its
 * forward direction -Z, matching the existing controller/camera convention.
 * CharacterState positions represent the ground point; source scale is meters.
 */
export interface CharacterState {
  x: number
  z: number
  y: number
  yaw: number
  moving: boolean
  speed: number
  distance: number
  visible: boolean
}

const MODEL = "models/kaykit-rogue.glb"

export function Character({ stateRef }: { stateRef: MutableRefObject<CharacterState> }) {
  const rootRef = useRef<THREE.Group>(null)
  const yawRef = useRef(0)
  const currentNameRef = useRef('')
  const { scene, animations } = useGLTF(MODEL)
  const { actions, mixer } = useAnimations(animations, rootRef)

  useEffect(() => {
    // Source pack includes fantasy weapons on attachment bones; keep the visitor
    // unarmed and remove the cape, while retaining the authored rig and clothing.
    scene.traverse((object) => {
      if (['Knife', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Throwable', 'Rogue_Cape'].includes(object.name)) {
        object.visible = false
      }
    })
    const idle = actions.Idle
    idle?.reset().fadeIn(0.2).play()
    return () => { mixer.stopAllAction() }
  }, [actions, mixer, scene])

  useFrame((_, delta) => {
    const root = rootRef.current
    if (!root) return
    const st = stateRef.current
    const dt = Math.min(delta, 0.05)
    root.position.set(st.x, st.y, st.z)
    let dYaw = st.yaw - yawRef.current
    dYaw = Math.atan2(Math.sin(dYaw), Math.cos(dYaw))
    yawRef.current += dYaw * (1 - Math.exp(-12 * dt))
    root.rotation.y = yawRef.current
    root.visible = st.visible

    const airborne = st.y > 0.12
    const desired = airborne ? 'Jump_Full_Short' : st.moving ? 'Walking_A' : 'Idle'
    if (desired !== currentNameRef.current) {
      const next = actions[desired]
      // A jump is a one-shot; locomotion and idle loop continuously.
      for (const [name, action] of Object.entries(actions)) {
        if (name !== desired && action?.isRunning()) action.fadeOut(0.16)
      }
      if (next) {
      next.reset()
      next.setLoop(airborne ? THREE.LoopOnce : THREE.LoopRepeat, airborne ? 1 : Infinity)
      next.clampWhenFinished = airborne
      next.fadeIn(0.16).play()
      }
      currentNameRef.current = desired
    }
  })

  return (
    <group ref={rootRef}>
      <primitive object={scene} rotation-y={Math.PI} scale={0.72} />
    </group>
  )
}

useGLTF.preload(MODEL)
