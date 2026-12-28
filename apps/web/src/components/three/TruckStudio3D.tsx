import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { DoorOpen, Moon, RotateCw, Sun, Truck } from 'lucide-react'
import type { TruckBodyType } from '../../lib/liveFleet'
import { buildTruckRig } from './truckBuilder'

export type TruckStudio3DProps = {
  plateLabel: string
  bodyType: TruckBodyType
  accentColor: string
  cabColor?: string
  subLabel?: string
  height?: number
}

export default function TruckStudio3D({
  plateLabel,
  bodyType,
  accentColor,
  cabColor = '#f8fafc',
  subLabel = 'TRANSWEB FLEET STUDIO',
  height = 380
}: TruckStudio3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [doorsOpen, setDoorsOpen] = useState(false)
  const [autoSpin, setAutoSpin] = useState(true)
  const [nightMode, setNightMode] = useState(false)
  const [webglError, setWebglError] = useState(false)

  const doorsOpenRef = useRef(doorsOpen)
  doorsOpenRef.current = doorsOpen
  const autoSpinRef = useRef(autoSpin)
  autoSpinRef.current = autoSpin
  const nightModeRef = useRef(nightMode)
  nightModeRef.current = nightMode

  const supportsDoors = bodyType === 'container32' || bodyType === 'reefer20'

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglError(true)
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.setSize(container.clientWidth || 720, container.clientHeight || height)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0f172a')
    scene.fog = new THREE.Fog('#0f172a', 18, 42)

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 720) / Math.max(1, container.clientHeight || height),
      0.1,
      80
    )
    camera.position.set(7.4, 3.7, 7.6)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.04
    controls.minDistance = 4.5
    controls.maxDistance = 16
    controls.target.set(0, 1.4, -0.2)

    // Studio three-point lighting
    const hemi = new THREE.HemisphereLight('#e2e8f0', '#0f172a', 0.9)
    scene.add(hemi)

    const key = new THREE.DirectionalLight('#ffffff', 1.9)
    key.position.set(10, 14, 10)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    const sd = 8
    key.shadow.camera.left = -sd
    key.shadow.camera.right = sd
    key.shadow.camera.top = sd
    key.shadow.camera.bottom = -sd
    scene.add(key)

    const rim = new THREE.DirectionalLight('#38bdf8', 0.95)
    rim.position.set(-9, 6, -8)
    scene.add(rim)

    // Showroom turntable platform
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(5.2, 5.6, 0.24, 64),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.65 })
    )
    stage.position.y = -0.12
    stage.receiveShadow = true
    scene.add(stage)

    // Glowing cyan turntable ring
    const ringGeo = new THREE.RingGeometry(5.05, 5.2, 64)
    ringGeo.rotateX(-Math.PI / 2)
    const ringMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.position.y = 0.01
    scene.add(ring)

    // Endless studio floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ color: '#0b1220', roughness: 0.6, metalness: 0.4 })
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.24
    floor.receiveShadow = true
    scene.add(floor)

    // Hero truck on turntable
    const rig = buildTruckRig({
      bodyType,
      accentColor,
      cabColor,
      plateLabel,
      subLabel,
      scale: 1,
      castShadow: true,
      withHeadlightBeams: true,
      detailed: true
    })
    scene.add(rig.group)

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width)
        const h = Math.max(100, entry.contentRect.height)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    ro.observe(container)

    let rafId = 0
    let last = performance.now()
    let doorAngle = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      if (autoSpinRef.current) {
        rig.group.rotation.y += dt * 0.28
        ring.rotation.z -= dt * 0.1
      }

      // Smooth rear cargo door swing animation
      const targetAngle = doorsOpenRef.current ? Math.PI * 0.72 : 0
      doorAngle += (targetAngle - doorAngle) * Math.min(1, dt * 6)
      if (rig.leftDoor && rig.rightDoor) {
        rig.leftDoor.rotation.y = -doorAngle
        rig.rightDoor.rotation.y = doorAngle
      }

      // Studio light mode
      const isNight = nightModeRef.current
      scene.background = new THREE.Color(isNight ? '#040814' : '#111d30')
      ;(scene.fog as THREE.Fog).color.set(isNight ? '#040814' : '#111d30')
      key.intensity = isNight ? 0.5 : 1.9
      hemi.intensity = isNight ? 0.42 : 0.9
      rig.headlightBeams.forEach((b) => {
        ;(b.material as THREE.MeshBasicMaterial).opacity = isNight ? 0.34 : 0
      })

      controls.update()
      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      rig.dispose()
      renderer.dispose()
    }
  }, [plateLabel, bodyType, accentColor, cabColor, subLabel, height])

  if (webglError) {
    return (
      <div className="tw3d-fallback" style={{ height }}>
        <Truck size={32} />
        <b>3D Truck Studio unavailable</b>
      </div>
    )
  }

  return (
    <div className="tw3d-viewport tw3d-studio" style={{ height }}>
      <div ref={mountRef} className="tw3d-canvas-host" />
      <div className="tw3d-badge-tl">
        <span className="tw3d-live-pill"><i /> 3D FLEET INSPECTOR</span>
        <span className="tw3d-count-pill">{plateLabel}</span>
      </div>
      <div className="tw3d-hud-tr">
        <div className="tw3d-seg">
          <button type="button" className={!nightMode ? 'on' : ''} onClick={() => setNightMode(false)} title="Studio light">
            <Sun size={14} />
          </button>
          <button type="button" className={nightMode ? 'on' : ''} onClick={() => setNightMode(true)} title="Night headlights test">
            <Moon size={14} />
          </button>
        </div>
        <button
          type="button"
          className={`tw3d-pill-btn ${autoSpin ? 'on' : ''}`}
          onClick={() => setAutoSpin((v) => !v)}
        >
          <RotateCw size={13} /> Spin
        </button>
        {supportsDoors && (
          <button
            type="button"
            className={`tw3d-pill-btn ${doorsOpen ? 'on' : ''}`}
            onClick={() => setDoorsOpen((v) => !v)}
          >
            <DoorOpen size={13} /> {doorsOpen ? 'Close doors' : 'Open doors'}
          </button>
        )}
      </div>
      <div className="tw3d-studio-hint">Drag to rotate 360° · Scroll to zoom</div>
    </div>
  )
}
