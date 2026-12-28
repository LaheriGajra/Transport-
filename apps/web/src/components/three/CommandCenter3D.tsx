import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  Camera,
  Eye,
  Moon,
  Pause,
  Play,
  Sun,
  Sunset,
  Truck
} from 'lucide-react'
import {
  HIGHWAY_CORRIDORS,
  HUB_BY_ID,
  INDIA_HUBS,
  INDIA_OUTLINE_LNG_LAT,
  SRI_LANKA_OUTLINE_LNG_LAT,
  getRoutePoints,
  latLngToWorld,
  sampleQuadCurve,
  type HubCity,
  type LiveTruck
} from '../../lib/liveFleet'
import { createGridGroundTexture, createSkyGradientTexture } from './textures'
import { buildTruckRig, type TruckRig } from './truckBuilder'

export type CameraMode = 'overview' | 'west' | 'follow' | 'cockpit' | 'top'
export type EnvMode = 'day' | 'dusk' | 'night'

type ProjectedLabel = {
  id: string
  text: string
  sub?: string
  x: number
  y: number
  visible: boolean
  kind: 'hub' | 'truck'
  active?: boolean
  color?: string
}

export type CommandCenter3DProps = {
  fleet: LiveTruck[]
  selectedTruckId: string | null
  onSelectTruck: (truckId: string) => void
  onSelectHub?: (hub: HubCity) => void
  cameraMode?: CameraMode
  onCameraModeChange?: (mode: CameraMode) => void
  envMode?: EnvMode
  onEnvModeChange?: (mode: EnvMode) => void
  paused?: boolean
  onPausedChange?: (paused: boolean) => void
  simSpeed?: number
  onSimSpeedChange?: (speed: number) => void
  height?: number | string
  compact?: boolean
  showControls?: boolean
}

function makeLandGeometry(outline: Array<[number, number]>, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  outline.forEach(([lng, lat], i) => {
    const [x, z] = latLngToWorld(lat, lng)
    // Shape uses (x, y); after rotateX(-PI/2), shape y maps to world -z
    if (i === 0) shape.moveTo(x, -z)
    else shape.lineTo(x, -z)
  })
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 3
  })
  geo.rotateX(-Math.PI / 2)
  return geo
}

const LAND_TOP_Y = 0.56

export default function CommandCenter3D({
  fleet,
  selectedTruckId,
  onSelectTruck,
  onSelectHub,
  cameraMode: controlledCam,
  onCameraModeChange,
  envMode: controlledEnv,
  onEnvModeChange,
  paused: controlledPaused,
  onPausedChange,
  simSpeed: controlledSpeed,
  onSimSpeedChange,
  height = 520,
  compact = false,
  showControls = true
}: CommandCenter3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [internalCam, setInternalCam] = useState<CameraMode>('overview')
  const [internalEnv, setInternalEnv] = useState<EnvMode>('night')
  const [internalPaused, setInternalPaused] = useState(false)
  const [internalSpeed, setInternalSpeed] = useState(1)
  const [labels, setLabels] = useState<ProjectedLabel[]>([])
  const [webglError, setWebglError] = useState<string | null>(null)

  const cameraMode = controlledCam ?? internalCam
  const envMode = controlledEnv ?? internalEnv
  const paused = controlledPaused ?? internalPaused
  const simSpeed = controlledSpeed ?? internalSpeed

  const setCameraMode = (m: CameraMode) => {
    setInternalCam(m)
    onCameraModeChange?.(m)
  }
  const setEnvMode = (m: EnvMode) => {
    setInternalEnv(m)
    onEnvModeChange?.(m)
  }
  const setPaused = (p: boolean) => {
    setInternalPaused(p)
    onPausedChange?.(p)
  }
  const setSimSpeed = (s: number) => {
    setInternalSpeed(s)
    onSimSpeedChange?.(s)
  }

  // Mutable refs read inside the rAF loop so React re-renders never recreate WebGL context
  const fleetRef = useRef(fleet)
  fleetRef.current = fleet
  const selectedIdRef = useRef(selectedTruckId)
  selectedIdRef.current = selectedTruckId
  const cameraModeRef = useRef(cameraMode)
  cameraModeRef.current = cameraMode
  const envModeRef = useRef(envMode)
  envModeRef.current = envMode
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const simSpeedRef = useRef(simSpeed)
  simSpeedRef.current = simSpeed
  const onSelectTruckRef = useRef(onSelectTruck)
  onSelectTruckRef.current = onSelectTruck
  const onSelectHubRef = useRef(onSelectHub)
  onSelectHubRef.current = onSelectHub

  const userDraggingRef = useRef(false)
  const lastEnvAppliedRef = useRef<EnvMode | null>(null)
  const transitionGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)
  const prevCamModeRef = useRef<CameraMode>(cameraMode)

  useEffect(() => {
    if (prevCamModeRef.current !== cameraMode) {
      prevCamModeRef.current = cameraMode
      userDraggingRef.current = false
      if (cameraMode === 'overview') {
        transitionGoalRef.current = {
          pos: new THREE.Vector3(-4, 21, 24),
          target: new THREE.Vector3(0.5, 0.6, 1.5)
        }
      } else if (cameraMode === 'west') {
        transitionGoalRef.current = {
          pos: new THREE.Vector3(-12.5, 8.2, 8.8),
          target: new THREE.Vector3(-6.2, 0.7, 0.8)
        }
      } else if (cameraMode === 'top') {
        transitionGoalRef.current = {
          pos: new THREE.Vector3(0.2, 31, 0.6),
          target: new THREE.Vector3(0.2, 0, 0.5)
        }
      } else {
        transitionGoalRef.current = null
      }
    }
  }, [cameraMode])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      setWebglError('WebGL is unavailable on this browser.')
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const fog = new THREE.FogExp2('#071124', 0.012)
    scene.fog = fog

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 800) / Math.max(1, container.clientHeight || 520),
      0.1,
      200
    )
    camera.position.set(-4, 21, 24)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.maxPolarAngle = Math.PI / 2.12
    controls.minDistance = 2.6
    controls.maxDistance = 48
    controls.target.set(0.5, 0.6, 1.5)
    controls.addEventListener('start', () => {
      userDraggingRef.current = true
      transitionGoalRef.current = null
    })

    // —— Sky Dome ——
    const skyGeo = new THREE.SphereGeometry(95, 24, 16)
    const skyTexDay = createSkyGradientTexture('day')
    const skyTexDusk = createSkyGradientTexture('dusk')
    const skyTexNight = createSkyGradientTexture('night')
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTexNight, side: THREE.BackSide, fog: false })
    const skyDome = new THREE.Mesh(skyGeo, skyMat)
    scene.add(skyDome)

    // Starfield visible in night/dusk
    const starCount = 450
    const starPos = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i += 1) {
      const r = 68 + Math.random() * 18
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI * 0.44
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      starPos[i * 3 + 1] = r * Math.cos(phi)
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.35, transparent: true, opacity: 0.75, fog: false })
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)

    // —— Lighting Rig ——
    const hemiLight = new THREE.HemisphereLight('#7dd3fc', '#0f172a', 0.65)
    scene.add(hemiLight)

    const sunLight = new THREE.DirectionalLight('#f8fafc', 1.45)
    sunLight.position.set(18, 28, 16)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.set(2048, 2048)
    sunLight.shadow.camera.near = 2
    sunLight.shadow.camera.far = 75
    const d = 22
    sunLight.shadow.camera.left = -d
    sunLight.shadow.camera.right = d
    sunLight.shadow.camera.top = d
    sunLight.shadow.camera.bottom = -d
    sunLight.shadow.bias = -0.0005
    scene.add(sunLight)

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.6)
    rimLight.position.set(-18, 10, -14)
    scene.add(rimLight)

    // —— Tactical Ocean / Grid Base ——
    const groundTexDark = createGridGroundTexture(true)
    const groundTexLight = createGridGroundTexture(false)
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTexDark,
      roughness: 0.85,
      metalness: 0.15
    })
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), groundMat)
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.02
    ground.receiveShadow = true
    scene.add(ground)

    // Radar range rings around central India
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide
    })
    ;[9.5, 14.5, 19.5].forEach((radius) => {
      const rGeo = new THREE.RingGeometry(radius - 0.04, radius + 0.04, 72)
      rGeo.rotateX(-Math.PI / 2)
      const rMesh = new THREE.Mesh(rGeo, ringMat)
      rMesh.position.y = 0.02
      scene.add(rMesh)
    })

    // —— 3D Extruded India Landmass + Coast Glow ——
    const indiaGeo = makeLandGeometry(INDIA_OUTLINE_LNG_LAT, 0.42)
    const indiaSideMat = new THREE.MeshStandardMaterial({
      color: '#0e7490',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.45,
      roughness: 0.45,
      metalness: 0.5
    })
    const indiaTopMat = new THREE.MeshStandardMaterial({
      color: '#13263d',
      roughness: 0.78,
      metalness: 0.22
    })
    const indiaMesh = new THREE.Mesh(indiaGeo, [indiaTopMat, indiaSideMat])
    indiaMesh.receiveShadow = true
    indiaMesh.castShadow = true
    scene.add(indiaMesh)

    const slGeo = makeLandGeometry(SRI_LANKA_OUTLINE_LNG_LAT, 0.34)
    const slMesh = new THREE.Mesh(slGeo, [indiaTopMat, indiaSideMat])
    slMesh.receiveShadow = true
    scene.add(slMesh)

    // Glowing shoreline rim
    const coastPts = INDIA_OUTLINE_LNG_LAT.map(([lng, lat]) => {
      const [x, z] = latLngToWorld(lat, lng)
      return new THREE.Vector3(x, LAND_TOP_Y + 0.02, z)
    })
    const coastGeo = new THREE.BufferGeometry().setFromPoints(coastPts)
    const coastMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.85 })
    scene.add(new THREE.Line(coastGeo, coastMat))

    // —— Highway Corridors & Animated Light Pulses ——
    const pulseParticles: Array<{
      curve: THREE.QuadraticBezierCurve3
      mesh: THREE.Mesh
      offset: number
      speed: number
    }> = []
    const pulseGeo = new THREE.SphereGeometry(0.095, 10, 10)
    const pulseMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc' })

    HIGHWAY_CORRIDORS.forEach((corridor, idx) => {
      const [p0, p1, p2] = corridor.waypoints
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p0[0], LAND_TOP_Y + 0.06, p0[1]),
        new THREE.Vector3(p1[0], LAND_TOP_Y + 0.14, p1[1]),
        new THREE.Vector3(p2[0], LAND_TOP_Y + 0.06, p2[1])
      )
      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.055, 6, false)
      const tubeMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        emissive: '#0284c7',
        emissiveIntensity: 0.65,
        roughness: 0.5
      })
      const tube = new THREE.Mesh(tubeGeo, tubeMat)
      tube.receiveShadow = true
      scene.add(tube)

      // Subtle glowing arc line slightly above
      const arcCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p0[0], LAND_TOP_Y + 0.1, p0[1]),
        new THREE.Vector3(p1[0], LAND_TOP_Y + 0.95 + (idx % 3) * 0.18, p1[1]),
        new THREE.Vector3(p2[0], LAND_TOP_Y + 0.1, p2[1])
      )
      const arcPts = arcCurve.getPoints(32)
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts)
      const arcMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28 })
      scene.add(new THREE.Line(arcGeo, arcMat))

      const pulse = new THREE.Mesh(pulseGeo, pulseMat)
      scene.add(pulse)
      pulseParticles.push({ curve: arcCurve, mesh: pulse, offset: Math.random(), speed: 0.12 + (idx % 4) * 0.03 })
    })

    // —— 3D Hub Towers & Pulsing Radar Rings ——
    const hubPickMeshes: THREE.Object3D[] = []
    const hubRings: Array<{ mesh: THREE.Mesh; phase: number }> = []
    const hubGroupMap = new Map<string, THREE.Group>()

    INDIA_HUBS.forEach((hub, i) => {
      const g = new THREE.Group()
      g.position.set(hub.x, LAND_TOP_Y, hub.z)
      g.userData = { hub }

      const isHq = hub.role === 'hq'
      const isPort = hub.role === 'port'
      const color = isHq ? '#f59e0b' : isPort ? '#10b981' : '#38bdf8'

      // Concrete warehouse pad
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.56, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, metalness: 0.4 })
      )
      pad.position.y = 0.06
      pad.receiveShadow = true
      g.add(pad)

      // Stylized logistics tower
      const towerH = isHq ? 0.92 : isPort ? 0.68 : 0.48
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, towerH, 0.34),
        new THREE.MeshStandardMaterial({
          color: '#0f172a',
          emissive: color,
          emissiveIntensity: 0.55,
          roughness: 0.3,
          metalness: 0.6
        })
      )
      tower.position.y = 0.12 + towerH / 2
      tower.castShadow = true
      tower.userData = { hub }
      g.add(tower)
      hubPickMeshes.push(tower)

      // Glowing beacon sphere on roof
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(isHq ? 0.14 : 0.1, 14, 14),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: color, emissiveIntensity: 2.4 })
      )
      beacon.position.y = 0.16 + towerH + 0.12
      g.add(beacon)

      // Animated expanding pulse ring
      const rGeo = new THREE.RingGeometry(0.35, 0.48, 28)
      rGeo.rotateX(-Math.PI / 2)
      const rMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide
      })
      const pRing = new THREE.Mesh(rGeo, rMat)
      pRing.position.y = 0.09
      g.add(pRing)
      hubRings.push({ mesh: pRing, phase: i * 0.65 })

      scene.add(g)
      hubGroupMap.set(hub.id, g)
    })

    // —— Selection Highlight Ring for Active Truck ——
    const selRingGeo = new THREE.RingGeometry(0.58, 0.72, 32)
    selRingGeo.rotateX(-Math.PI / 2)
    const selRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    })
    const selRing = new THREE.Mesh(selRingGeo, selRingMat)
    selRing.visible = false
    scene.add(selRing)

    // —— Active Route Highlight Tube ——
    let activeRouteMesh: THREE.Mesh | null = null
    let lastActiveRouteKey = ''

    // —— Dynamic Pool of 3D Trucks synced to fleetRef ——
    const truckRigs = new Map<string, { rig: TruckRig; pickTarget: THREE.Object3D }>()

    const syncTruckMeshes = () => {
      const currentIds = new Set(fleetRef.current.map((t) => t.id))
      for (const [id, entry] of truckRigs.entries()) {
        if (!currentIds.has(id)) {
          scene.remove(entry.rig.group)
          entry.rig.dispose()
          truckRigs.delete(id)
        }
      }
      for (const truck of fleetRef.current) {
        if (!truckRigs.has(truck.id)) {
          const rig = buildTruckRig({
            bodyType: truck.bodyType,
            accentColor: truck.accentColor,
            cabColor: truck.cabColor,
            plateLabel: truck.vehicleNumber,
            subLabel: `${HUB_BY_ID[truck.originId]?.name ?? ''} → ${HUB_BY_ID[truck.destinationId]?.name ?? ''}`,
            scale: 0.19,
            castShadow: true,
            withHeadlightBeams: true,
            detailed: false
          })
          rig.group.traverse((child) => {
            child.userData = { truckId: truck.id }
          })
          scene.add(rig.group)
          truckRigs.set(truck.id, { rig, pickTarget: rig.group })
        }
      }
    }

    const applyEnv = (mode: EnvMode) => {
      if (lastEnvAppliedRef.current === mode) return
      lastEnvAppliedRef.current = mode
      if (mode === 'day') {
        skyMat.map = skyTexDay
        fog.color.set('#cfe2f3')
        fog.density = 0.0085
        hemiLight.color.set('#ffffff')
        hemiLight.groundColor.set('#94a3b8')
        hemiLight.intensity = 1.15
        sunLight.color.set('#fff7ed')
        sunLight.intensity = 2.0
        sunLight.position.set(22, 32, 18)
        rimLight.intensity = 0.35
        groundMat.map = groundTexLight
        indiaTopMat.color.set('#cbd5e1')
        indiaSideMat.color.set('#64748b')
        indiaSideMat.emissiveIntensity = 0.08
        coastMat.color.set('#0284c7')
        stars.visible = false
        renderer.toneMappingExposure = 1.05
      } else if (mode === 'dusk') {
        skyMat.map = skyTexDusk
        fog.color.set('#2c2541')
        fog.density = 0.011
        hemiLight.color.set('#fda4af')
        hemiLight.groundColor.set('#1e293b')
        hemiLight.intensity = 0.78
        sunLight.color.set('#fb923c')
        sunLight.intensity = 1.75
        sunLight.position.set(-24, 14, 12)
        rimLight.color.set('#38bdf8')
        rimLight.intensity = 0.55
        groundMat.map = groundTexDark
        indiaTopMat.color.set('#1e293b')
        indiaSideMat.color.set('#0284c7')
        indiaSideMat.emissiveIntensity = 0.28
        coastMat.color.set('#f59e0b')
        stars.visible = true
        starMat.opacity = 0.45
        renderer.toneMappingExposure = 1.18
      } else {
        skyMat.map = skyTexNight
        fog.color.set('#071124')
        fog.density = 0.011
        hemiLight.color.set('#60a5fa')
        hemiLight.groundColor.set('#020617')
        hemiLight.intensity = 0.62
        sunLight.color.set('#cbd5e1')
        sunLight.intensity = 1.05
        sunLight.position.set(16, 28, 16)
        rimLight.color.set('#38bdf8')
        rimLight.intensity = 0.85
        groundMat.map = groundTexDark
        indiaTopMat.color.set('#10233a')
        indiaSideMat.color.set('#0284c7')
        indiaSideMat.emissiveIntensity = 0.52
        coastMat.color.set('#38bdf8')
        stars.visible = true
        starMat.opacity = 0.85
        renderer.toneMappingExposure = 1.25
      }
      skyMat.needsUpdate = true
      groundMat.needsUpdate = true
    }

    // —— Pointer Picking (Click truck or city hub!) ——
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downX = 0
    let downY = 0

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX
      downY = e.clientY
    }

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)

      const truckObjects = Array.from(truckRigs.values()).map((v) => v.pickTarget)
      const truckHits = raycaster.intersectObjects(truckObjects, true)
      if (truckHits.length > 0) {
        const hitId = truckHits[0].object.userData?.truckId as string | undefined
        if (hitId) {
          onSelectTruckRef.current(hitId)
          return
        }
      }

      const hubHits = raycaster.intersectObjects(hubPickMeshes, true)
      if (hubHits.length > 0) {
        const hub = hubHits[0].object.userData?.hub as HubCity | undefined
        if (hub) {
          onSelectHubRef.current?.(hub)
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    // —— ResizeObserver ——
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

    // —— Main Animation Loop ——
    const tempVec = new THREE.Vector3()
    const tempTarget = new THREE.Vector3()
    const desiredPos = new THREE.Vector3()
    const desiredTarget = new THREE.Vector3()
    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let lastLabelPush = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      if (!pausedRef.current) elapsed += dt * simSpeedRef.current

      applyEnv(envModeRef.current)
      syncTruckMeshes()

      // Animate highway light pulses
      pulseParticles.forEach((p) => {
        const t = (elapsed * p.speed + p.offset) % 1
        p.curve.getPoint(t, p.mesh.position)
      })

      // Animate hub pulsing radar rings
      hubRings.forEach((r) => {
        const s = 0.7 + ((elapsed * 0.65 + r.phase) % 1.8)
        r.mesh.scale.set(s, s, 1)
        const mat = r.mesh.material as THREE.MeshBasicMaterial
        mat.opacity = Math.max(0, 0.72 * (1 - (s - 0.7) / 1.8))
      })

      const currentFleet = fleetRef.current
      const selId = selectedIdRef.current
      const selTruck = currentFleet.find((t) => t.id === selId) ?? currentFleet[0] ?? null
      const beamOpacity = envModeRef.current === 'night' ? 0.34 : envModeRef.current === 'dusk' ? 0.2 : 0.0

      // Update each 3D truck position, rotation, wheels, headlights
      let selPos: THREE.Vector3 | null = null
      let selDir: THREE.Vector3 | null = null

      currentFleet.forEach((truck) => {
        const entry = truckRigs.get(truck.id)
        if (!entry) return
        const [p0, p1, p2] = getRoutePoints(truck.originId, truck.destinationId)
        const { x, z, dx, dz } = sampleQuadCurve(p0, p1, p2, truck.progress)
        tempTarget.set(x, LAND_TOP_Y + 0.04, z)
        // Smooth 60fps interpolation between telemetry ticks so trucks glide effortlessly
        if (entry.rig.group.position.lengthSq() < 0.001 || entry.rig.group.position.distanceTo(tempTarget) > 2.5) {
          entry.rig.group.position.copy(tempTarget)
        } else {
          entry.rig.group.position.lerp(tempTarget, Math.min(1, dt * 9.5))
        }
        const yaw = Math.atan2(dx, dz)
        const currentYaw = entry.rig.group.rotation.y
        const diff = ((yaw - currentYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI
        entry.rig.group.rotation.y = currentYaw + diff * Math.min(1, dt * 8)

        if (!pausedRef.current && truck.speedKmph > 0) {
          const spin = dt * simSpeedRef.current * (truck.speedKmph / 18)
          entry.rig.wheels.forEach((w) => {
            w.rotation.x += spin
          })
        }

        entry.rig.headlightBeams.forEach((beam) => {
          const m = beam.material as THREE.MeshBasicMaterial
          m.opacity = beamOpacity
        })

        // Pulse roof telemetry beacon
        const bm = entry.rig.beaconLight.material as THREE.MeshStandardMaterial
        bm.emissiveIntensity = truck.status === 'DELAYED'
          ? 1.5 + Math.sin(now * 0.012) * 1.4
          : 1.2 + Math.sin(now * 0.005 + truck.weightTons) * 0.7
        bm.emissive.set(truck.status === 'DELAYED' ? '#ef4444' : truck.id === selId ? '#facc15' : '#0ea5e9')

        if (selTruck && truck.id === selTruck.id) {
          selPos = entry.rig.group.position.clone()
          selDir = new THREE.Vector3(dx, 0, dz).normalize()
        }
      })

      // Selection ring + highlighted route ribbon for active truck
      if (selTruck && selPos) {
        selRing.visible = true
        selRing.position.set((selPos as THREE.Vector3).x, LAND_TOP_Y + 0.05, (selPos as THREE.Vector3).z)
        const pulseScale = 1 + Math.sin(now * 0.006) * 0.14
        selRing.scale.set(pulseScale, pulseScale, 1)

        const routeKey = `${selTruck.originId}->${selTruck.destinationId}`
        if (routeKey !== lastActiveRouteKey) {
          lastActiveRouteKey = routeKey
          if (activeRouteMesh) {
            scene.remove(activeRouteMesh)
            activeRouteMesh.geometry.dispose()
            ;(activeRouteMesh.material as THREE.Material).dispose()
            activeRouteMesh = null
          }
          const [p0, p1, p2] = getRoutePoints(selTruck.originId, selTruck.destinationId)
          const rCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(p0[0], LAND_TOP_Y + 0.1, p0[1]),
            new THREE.Vector3(p1[0], LAND_TOP_Y + 0.22, p1[1]),
            new THREE.Vector3(p2[0], LAND_TOP_Y + 0.1, p2[1])
          )
          const rGeo = new THREE.TubeGeometry(rCurve, 44, 0.09, 8, false)
          const rMat = new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.9 })
          activeRouteMesh = new THREE.Mesh(rGeo, rMat)
          scene.add(activeRouteMesh)
        }
      } else {
        selRing.visible = false
      }

      // Smooth camera modes
      const mode = cameraModeRef.current
      if (mode === 'follow' && selPos && selDir) {
        const sp = selPos as THREE.Vector3
        const sd = selDir as THREE.Vector3
        desiredTarget.copy(sp).add(new THREE.Vector3(0, 0.35, 0))
        desiredPos.copy(sp).addScaledVector(sd, -4.4).add(new THREE.Vector3(0, 2.35, 0))
        if (!userDraggingRef.current) {
          camera.position.lerp(desiredPos, 0.06)
        }
        controls.target.lerp(desiredTarget, 0.09)
      } else if (mode === 'cockpit' && selPos && selDir) {
        const sp = selPos as THREE.Vector3
        const sd = selDir as THREE.Vector3
        desiredPos.copy(sp).addScaledVector(sd, 0.3).add(new THREE.Vector3(0, 0.62, 0))
        desiredTarget.copy(sp).addScaledVector(sd, 4.8).add(new THREE.Vector3(0, 0.38, 0))
        camera.position.lerp(desiredPos, 0.12)
        controls.target.lerp(desiredTarget, 0.12)
      } else if (transitionGoalRef.current && !userDraggingRef.current) {
        camera.position.lerp(transitionGoalRef.current.pos, 0.065)
        controls.target.lerp(transitionGoalRef.current.target, 0.065)
        if (camera.position.distanceTo(transitionGoalRef.current.pos) < 0.08) {
          transitionGoalRef.current = null
        }
      }

      controls.update()
      renderer.render(scene, camera)

      // Throttle projected HTML label updates (~16fps) for silky UI without React overhead
      if (now - lastLabelPush > 62) {
        lastLabelPush = now
        const w = container.clientWidth || 1
        const h = container.clientHeight || 1
        const nextLabels: ProjectedLabel[] = []

        const hideDense = camera.position.distanceTo(controls.target) > 40
        if (!hideDense) {
          INDIA_HUBS.forEach((hub) => {
            if (compact && hub.role === 'depot') return
            tempVec.set(hub.x, LAND_TOP_Y + 1.25, hub.z)
            tempVec.project(camera)
            if (tempVec.z < 1 && tempVec.z > -1) {
              nextLabels.push({
                id: `hub-${hub.id}`,
                text: hub.name,
                x: (tempVec.x * 0.5 + 0.5) * w,
                y: (-tempVec.y * 0.5 + 0.5) * h,
                visible: tempVec.x > -0.96 && tempVec.x < 0.96 && tempVec.y > -0.94 && tempVec.y < 0.94,
                kind: 'hub',
                active: hub.role === 'hq'
              })
            }
          })
        }

        currentFleet.forEach((truck) => {
          const entry = truckRigs.get(truck.id)
          if (!entry) return
          const isSel = truck.id === selTruck?.id
          if (compact && !isSel) return
          tempVec.copy(entry.rig.group.position)
          tempVec.y += 0.95
          tempVec.project(camera)
          if (tempVec.z < 1 && tempVec.z > -1) {
            nextLabels.push({
              id: `trk-${truck.id}`,
              text: truck.vehicleNumber,
              sub: `${truck.speedKmph} km/h`,
              x: (tempVec.x * 0.5 + 0.5) * w,
              y: (-tempVec.y * 0.5 + 0.5) * h,
              visible: tempVec.x > -0.96 && tempVec.x < 0.96 && tempVec.y > -0.94 && tempVec.y < 0.94,
              kind: 'truck',
              active: isSel,
              color: truck.status === 'DELAYED' ? '#ef4444' : truck.accentColor
            })
          }
        })

        setLabels(nextLabels)
      }
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      truckRigs.forEach((entry) => entry.rig.dispose())
      skyTexDay.dispose()
      skyTexDusk.dispose()
      skyTexNight.dispose()
      groundTexDark.dispose()
      groundTexLight.dispose()
      renderer.dispose()
    }
  }, [])

  if (webglError) {
    return (
      <div className="tw3d-fallback" style={{ height }}>
        <Truck size={32} />
        <b>3D Live View unavailable</b>
        <span>{webglError}</span>
      </div>
    )
  }

  return (
    <div className="tw3d-viewport" style={{ height }}>
      <div ref={mountRef} className="tw3d-canvas-host" />

      {/* Projected crisp 3D labels */}
      <div className="tw3d-labels" aria-hidden>
        {labels.map((l) =>
          l.visible ? (
            <div
              key={l.id}
              className={`tw3d-pin ${l.kind} ${l.active ? 'active' : ''}`}
              style={{
                transform: `translate3d(${l.x}px, ${l.y}px, 0) translate(-50%, -100%)`
              }}
            >
              {l.kind === 'truck' && (
                <i className="tw3d-pin-dot" style={{ background: l.color || '#38bdf8' }} />
              )}
              <span>{l.text}</span>
              {l.sub && <em>{l.sub}</em>}
            </div>
          ) : null
        )}
      </div>

      {/* Live indicator badge */}
      <div className="tw3d-badge-tl">
        <span className={`tw3d-live-pill ${paused ? 'paused' : ''}`}>
          <i /> {paused ? 'PAUSED' : 'LIVE 3D'}
        </span>
        <span className="tw3d-count-pill">
          {fleet.length} Trucks · {INDIA_HUBS.length} Hubs
        </span>
      </div>

      {/* Top-right lighting & playback controls */}
      {showControls && (
        <div className="tw3d-hud-tr">
          <div className="tw3d-seg">
            <button
              type="button"
              className={envMode === 'day' ? 'on' : ''}
              onClick={() => setEnvMode('day')}
              title="Day lighting"
            >
              <Sun size={14} />
            </button>
            <button
              type="button"
              className={envMode === 'dusk' ? 'on' : ''}
              onClick={() => setEnvMode('dusk')}
              title="Golden dusk"
            >
              <Sunset size={14} />
            </button>
            <button
              type="button"
              className={envMode === 'night' ? 'on' : ''}
              onClick={() => setEnvMode('night')}
              title="Night ops"
            >
              <Moon size={14} />
            </button>
          </div>
          <div className="tw3d-seg">
            <button
              type="button"
              className={paused ? '' : 'on'}
              onClick={() => setPaused(!paused)}
              title={paused ? 'Resume live simulation' : 'Pause simulation'}
            >
              {paused ? <Play size={14} /> : <Pause size={14} />}
            </button>
            {[1, 3, 8].map((spd) => (
              <button
                key={spd}
                type="button"
                className={simSpeed === spd && !paused ? 'on' : ''}
                onClick={() => {
                  setPaused(false)
                  setSimSpeed(spd)
                }}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom camera preset bar */}
      {showControls && (
        <div className="tw3d-hud-bc">
          {(
            [
              ['overview', 'Overview', Camera],
              ['west', 'West Corridor', Eye],
              ['follow', 'Chase Truck', Truck],
              ['cockpit', 'Driver POV', Eye],
              ['top', 'Top-Down', Camera]
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              className={cameraMode === id ? 'on' : ''}
              onClick={() => setCameraMode(id)}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
