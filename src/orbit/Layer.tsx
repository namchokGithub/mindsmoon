import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import type { Group, Material, Mesh } from 'three'
import type { OrbitLayer } from '../modes'
import { easeStep } from '../viewer/camera-moves'

/** How visible each layer is at the moment, 0 to 1. The labels read it after each drawing. */
export type LayerShares = Partial<Record<OrbitLayer, number>>

const RATE = 9

interface LayerProps {
  name: OrbitLayer
  shown: boolean
  animate: boolean
  shares: RefObject<LayerShares>
  children: ReactNode
}

/** Fades a part of the scene in and out, and leaves it out of the drawing while hidden. A layer can have several parts. */
export function Layer({ name, shown, animate, shares, children }: LayerProps) {
  const group = useRef<Group>(null)
  const invalidate = useThree((state) => state.invalidate)
  const target = shown ? 1 : 0
  const share = useRef(target)
  useEffect(() => invalidate(), [target, invalidate])
  useFrame((_, delta) => {
    const before = share.current
    const next = Math.abs(target - before) < 0.01 ? target : before + (target - before) * easeStep(animate, delta, RATE)
    share.current = next
    shares.current[name] = next
    group.current!.visible = next > 0
    if (next !== target) invalidate()
    if (next === before) return
    group.current!.traverse((object) => {
      const material = (object as Mesh).material as Material | undefined
      if (!material) return
      const full = (material.userData.full ??= material.opacity) as number
      material.opacity = full * next
    })
  })
  return <group ref={group}>{children}</group>
}
