'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { Suspense, useEffect, useRef, type MutableRefObject } from 'react'
import * as THREE from 'three'
import type { LiveryDesign } from '@/lib/games/livery'
import { F1Car, CAR_YAW } from './F1Car'

// Registers a capture() on the parent ref so the toolbar can export a PNG.
// preserveDrawingBuffer (set on the Canvas gl) keeps the framebuffer readable.
function CaptureBridge({ captureRef }: { captureRef: MutableRefObject<(() => string) | null> }) {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    captureRef.current = () => gl.domElement.toDataURL('image/png')
    return () => { captureRef.current = null }
  }, [gl, captureRef])
  return null
}

// Photo-studio cyclorama: a soft vertical gradient set as the scene background,
// so it is part of the rendered frame (PNG export + garage thumbnails included).
function StudioBackdrop() {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 512
    const ctx = c.getContext('2d')!
    const g = ctx.createLinearGradient(0, 0, 0, 512)
    g.addColorStop(0, '#f6f3ec')
    g.addColorStop(0.55, '#e8e2d5')
    g.addColorStop(1, '#d6cebd')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 4, 512)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    scene.background = tex
    return () => { scene.background = null; tex.dispose() }
  }, [scene])
  return null
}

// Keeps the whole car in frame for any stage shape: a wide desktop studio sits
// close, a tall phone viewport backs the camera off. Runs on resize only, so it
// never fights the user's own orbit / zoom in between.
const ORBIT_TARGET = new THREE.Vector3(0, 0.1, 0)
function frameDistance(width: number, height: number): number {
  return THREE.MathUtils.clamp(10 / Math.min(width / height, 1.8), 6.4, 15)
}
function AutoFrame() {
  const camera = useThree((s) => s.camera)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  useEffect(() => {
    if (!width || !height) return
    const dist = frameDistance(width, height)
    const dir = camera.position.clone().sub(ORBIT_TARGET).normalize()
    camera.position.copy(ORBIT_TARGET).addScaledVector(dir, dist)
    camera.lookAt(ORBIT_TARGET)
  }, [camera, width, height])
  return null
}

// ── Camera views ──────────────────────────────────────────────────────────────
export type CameraView = 'threeQuarter' | 'side' | 'front' | 'top'

// Directions in car space (nose = +z), rotated by CAR_YAW at use. 'top' leans
// slightly to the car's side so the car lies flat across the stage, the same
// way round as the side view.
const VIEW_DIRS: Record<CameraView, THREE.Vector3> = {
  threeQuarter: new THREE.Vector3(1, 0.45, 1.2),
  side: new THREE.Vector3(1, 0.12, 0),
  front: new THREE.Vector3(0, 0.25, 1),
  top: new THREE.Vector3(0.2, 1, 0),
}
// Framing per view, relative to the stage's auto-framed distance: the car is
// long, so side-on and overhead shots need to stand further back.
const VIEW_ZOOM: Record<CameraView, number> = { threeQuarter: 1, side: 1.3, front: 0.9, top: 1.3 }
const MIN_POLAR = 0.2
const MAX_POLAR = Math.PI / 2 - 0.02
const VIEW_MS = 600
const UP = new THREE.Vector3(0, 1, 0)

// Target camera direction for a view, kept inside the orbit limits so the
// controls never snap it at the end of the move.
function viewDirection(name: CameraView): THREE.Vector3 {
  const dir = VIEW_DIRS[name].clone().normalize().applyAxisAngle(UP, CAR_YAW)
  const s = new THREE.Spherical().setFromVector3(dir)
  s.phi = THREE.MathUtils.clamp(s.phi, MIN_POLAR + 0.001, MAX_POLAR - 0.001)
  return new THREE.Vector3().setFromSpherical(s)
}

type Controls = { update: () => void } | null

// Moves the camera to a requested, framed view: a 600 ms
// ease-in-out glide, or a jump for people who prefer reduced motion.
function CameraRig({ view }: { view?: { name: CameraView; nonce: number } }) {
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as unknown as Controls
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; fromDist: number; dist: number; start: number } | null>(null)

  useEffect(() => {
    if (!view || !width || !height) return
    const dist = frameDistance(width, height) * VIEW_ZOOM[view.name]
    const to = viewDirection(view.name)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      anim.current = null
      camera.position.copy(ORBIT_TARGET).addScaledVector(to, dist)
      camera.lookAt(ORBIT_TARGET)
      controls?.update()
      return
    }
    const fromVec = camera.position.clone().sub(ORBIT_TARGET)
    anim.current = { from: fromVec.clone().normalize(), to, fromDist: fromVec.length(), dist, start: performance.now() }
    // Size changes are AutoFrame's job; only a new view request starts a move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, camera, controls])

  useFrame(() => {
    const a = anim.current
    if (!a) return
    const t = Math.min(1, (performance.now() - a.start) / VIEW_MS)
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    const dir = a.from.clone().lerp(a.to, e)
    if (dir.lengthSq() < 1e-6) dir.copy(a.to)
    camera.position.copy(ORBIT_TARGET).addScaledVector(dir.normalize(), a.fromDist + (a.dist - a.fromDist) * e)
    camera.lookAt(ORBIT_TARGET)
    controls?.update()
    if (t >= 1) anim.current = null
  })
  return null
}

export interface SceneProps {
  design: LiveryDesign
  autoRotate: boolean
  captureRef: MutableRefObject<(() => string) | null>
  /** Requested camera view; a new nonce re-applies the same view. */
  view?: { name: CameraView; nonce: number }
}

export default function Scene({ design, autoRotate, captureRef, view }: SceneProps) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ position: [4.6, 2.1, 5.6], fov: 32 }}
    >
      <CaptureBridge captureRef={captureRef} />
      <StudioBackdrop />
      <AutoFrame />
      <CameraRig view={view} />

      {/* Key + fill lighting */}
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#ffffff', '#8c856f', 0.5]} />
      <directionalLight
        position={[5, 9, 5]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.5} color="#cfd6ff" />

      {/* Studio environment map — drives the clearcoat reflections.
          Built entirely from in-scene Lightformers (no external HDR / CDN, CSP-safe). */}
      <Environment resolution={256} frames={1} background={false}>
        <color attach="background" args={['#15151b']} />
        <Lightformer intensity={2.4} position={[0, 5, 1]} scale={[10, 6, 1]} rotation-x={Math.PI / 2} />
        <Lightformer intensity={1.2} position={[0, 1, 6]} scale={[8, 4, 1]} color="#fff6e8" />
        <Lightformer intensity={1.4} position={[-6, 2, 1]} scale={[2, 6, 1]} rotation-y={Math.PI / 2} color="#cfe0ff" />
        <Lightformer intensity={1.4} position={[6, 2, 1]} scale={[2, 6, 1]} rotation-y={-Math.PI / 2} color="#fff0d6" />
        <Lightformer intensity={1.0} position={[0, 2, -6]} scale={[8, 5, 1]} rotation-y={Math.PI} />
      </Environment>

      {/* The car is a self-hosted GLB; suspend until it has loaded. */}
      <Suspense fallback={null}>
        <F1Car design={design} />
      </Suspense>

      <ContactShadows position={[0, -0.4, 0]} opacity={0.5} scale={9} blur={2.6} far={4} resolution={1024} color="#332f22" />

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={3}
        maxDistance={16}
        minPolarAngle={MIN_POLAR}
        maxPolarAngle={MAX_POLAR}
        autoRotate={autoRotate}
        autoRotateSpeed={1.1}
        target={ORBIT_TARGET}
      />
    </Canvas>
  )
}
