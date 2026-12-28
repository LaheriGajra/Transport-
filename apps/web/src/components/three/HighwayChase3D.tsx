import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Compass, Eye, Gauge, Moon, Sun, Sunset, Truck } from 'lucide-react'
import type { LiveTruck } from '../../lib/liveFleet'
import { HUB_BY_ID } from '../../lib/liveFleet'
import {
  createAsphaltTexture,
  createGantrySignTexture,
  createSkyGradientTexture
} from './textures'
import { buildTruckRig } from './truckBuilder'

type HighwayCam = 'chase' | 'side' | 'cockpit' | 'orbit'
type EnvMode = 'day' | 'dusk' | 'night'

export type HighwayChase3DProps = {
  truck: LiveTruck
  height?: number | string
  isMoving?: boolean
}

export default function HighwayChase3D({ truck, height = 430, isMoving = true }: HighwayChase3DProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [camMode, setCamMode] = useState<HighwayCam>('chase')
  const [envMode, setEnvMode] = useState<EnvMode>('dusk')
  const [webglError, setWebglError] = useState<string | null>(null)

  const camModeRef = useRef(camMode)
  camModeRef.current = camMode
  const envModeRef = useRef(envMode)
  envModeRef.current = envMode
  const speedRef = useRef(isMoving ? Math.max(24, truck.speedKmph) : 0)
  speedRef.current = isMoving ? Math.max(0, truck.speedKmph) : 0

  const originName = HUB_BY_ID[truck.originId]?.name ?? 'Ahmedabad'
  const destName = HUB_BY_ID[truck.destinationId]?.name ?? 'Mumbai'
  const remainingKm = Math.max(1, Math.round(truck.distanceKm * (1 - truck.progress)))

  // Rebuilds when truck identity / body changes so the livery plate matches live
  const truckIdentityKey = `${truck.id}|${truck.vehicleNumber}|${truck.bodyType}|${truck.accentColor}|${truck.cabColor}|${destName}`

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch {
      setWebglError('WebGL is unavailable.')
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.setSize(container.clientWidth || 720, container.clientHeight || 430)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const fog = new THREE.FogExp2('#2e2742', 0.0115)
    scene.fog = fog

    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || 720) / Math.max(1, container.clientHeight || 430),
      0.1,
      280
    )
    camera.position.set(5.4, 3.8, -8.5)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.maxPolarAngle = Math.PI / 2.08
    controls.minDistance = 4.2
    controls.maxDistance = 24
    controls.target.set(0, 1.5, 1.5)

    // —— Sky Dome ——
    const skyTexDay = createSkyGradientTexture('day')
    const skyTexDusk = createSkyGradientTexture('dusk')
    const skyTexNight = createSkyGradientTexture('night')
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTexDusk, side: THREE.BackSide, fog: false })
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), skyMat))

    // Glowing Sun/Moon orb ahead on horizon
    const orbMat = new THREE.MeshBasicMaterial({ color: '#fdba74', fog: false })
    const orb = new THREE.Mesh(new THREE.CircleGeometry(14, 32), orbMat)
    orb.position.set(-22, 22, 130)
    orb.lookAt(0, 0, 0)
    scene.add(orb)

    // —— Lighting ——
    const hemi = new THREE.HemisphereLight('#fda4af', '#1f2937', 0.8)
    scene.add(hemi)
    const dir = new THREE.DirectionalLight('#fed7aa', 1.6)
    dir.position.set(-18, 22, 28)
    dir.castShadow = true
    dir.shadow.mapSize.set(2048, 2048)
    const sd = 18
    dir.shadow.camera.left = -sd
    dir.shadow.camera.right = sd
    dir.shadow.camera.top = sd
    dir.shadow.camera.bottom = -sd
    scene.add(dir)

    // —— Endless Scrolling Asphalt Highway ——
    const asphaltTex = createAsphaltTexture()
    asphaltTex.repeat.set(1, 14)
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 260),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.08 })
    )
    road.rotation.x = -Math.PI / 2
    road.position.z = 55
    road.receiveShadow = true
    scene.add(road)

    // Shoulder / countryside ground
    const terrainMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.96 })
    const terrain = new THREE.Mesh(new THREE.PlaneGeometry(260, 280), terrainMat)
    terrain.rotation.x = -Math.PI / 2
    terrain.position.set(0, -0.05, 55)
    terrain.receiveShadow = true
    scene.add(terrain)

    // Raised curb & metallic W-beam guardrails
    const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4, metalness: 0.72 })
    const postMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.65, metalness: 0.5 })
    ;[-8.25, 8.25].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 240), railMat)
      rail.position.set(rx, 0.72, 55)
      scene.add(rail)
    })

    // Scrolling roadside props group (posts, streetlights, trees, km markers)
    const SCROLL_LEN = 160
    const propItems: THREE.Object3D[] = []
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 2.2
    })
    const lampPoolMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    })
    const treeTrunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.95 })
    const treeLeafMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.85 })
    const treeLeafAltMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 })
    const poolMeshes: THREE.Mesh[] = []

    for (let z = -30; z < 130; z += 16) {
      // Guardrail posts
      ;[-8.4, 8.4].forEach((px) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), postMat)
        post.position.set(px, 0.45, z)
        scene.add(post)
        propItems.push(post)
      })

      // Streetlights alternating sides
      const side = Math.round(z / 16) % 2 === 0 ? -1 : 1
      const lamp = new THREE.Group()
      lamp.position.set(side * 9.2, 0, z)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 7.6, 8), postMat)
      pole.position.y = 3.8
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.12), postMat)
      arm.position.set(-side * 1.2, 7.5, 0)
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.34), lampBulbMat)
      bulb.position.set(-side * 2.3, 7.38, 0)
      const poolGeo = new THREE.CircleGeometry(3.2, 16)
      poolGeo.rotateX(-Math.PI / 2)
      const pool = new THREE.Mesh(poolGeo, lampPoolMat)
      pool.position.set(-side * 2.4, 0.03, 0)
      poolMeshes.push(pool)
      lamp.add(pole, arm, bulb, pool)
      scene.add(lamp)
      propItems.push(lamp)

      // Stylized roadside trees for strong speed sensation
      ;[-1, 1].forEach((ts) => {
        const tree = new THREE.Group()
        tree.position.set(ts * (13 + (Math.abs(z * 1.7) % 10)), 0, z + 6)
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7), treeTrunkMat)
        trunk.position.y = 1.1
        const crown = new THREE.Mesh(
          new THREE.ConeGeometry(1.6 + (Math.abs(z) % 3) * 0.28, 4.2, 7),
          (z + ts) % 2 === 0 ? treeLeafMat : treeLeafAltMat
        )
        crown.position.y = 3.9
        crown.castShadow = true
        tree.add(trunk, crown)
        scene.add(tree)
        propItems.push(tree)
      })
    }

    // Distant mountain silhouettes on both horizons
    const mountainMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 1 })
    for (let i = 0; i < 16; i += 1) {
      const side = i % 2 === 0 ? -1 : 1
      const h = 14 + (i % 4) * 7
      const m = new THREE.Mesh(new THREE.ConeGeometry(16 + (i % 3) * 6, h, 5), mountainMat)
      m.position.set(side * (42 + (i % 3) * 14), h / 2 - 1, -20 + i * 11)
      scene.add(m)
      propItems.push(m)
    }

    // —— Emerald Green Indian NH Overhead Gantry Sign ——
    const gantry = new THREE.Group()
    gantry.position.set(0, 0, 52)
    const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 10), postMat)
    gL.position.set(-8.8, 3.8, 0)
    const gR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.6, 10), postMat)
    gR.position.set(8.8, 3.8, 0)
    const gBar = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.42, 0.42), postMat)
    gBar.position.set(0, 7.4, 0)
    const signTex = createGantrySignTexture('NH-48', destName, remainingKm)
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 2.5, 0.22),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
    )
    sign.position.set(0, 7.2, -0.22)
    gantry.add(gL, gR, gBar, sign)
    scene.add(gantry)
    propItems.push(gantry)

    // —— Detailed Hero 3D Truck in Right-Hand Express Lane ——
    const rig = buildTruckRig({
      bodyType: truck.bodyType,
      accentColor: truck.accentColor,
      cabColor: truck.cabColor,
      plateLabel: truck.vehicleNumber,
      subLabel: `${originName} → ${destName}`,
      scale: 1,
      castShadow: true,
      withHeadlightBeams: true,
      detailed: true
    })
    rig.group.position.set(2.4, 0, 0)
    scene.add(rig.group)

    // Live GPS Telemetry Signal Cone rising from truck roof beacon
    const gpsConeGeo = new THREE.ConeGeometry(1.15, 7.5, 24, 1, true)
    const gpsConeMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    })
    const gpsCone = new THREE.Mesh(gpsConeGeo, gpsConeMat)
    gpsCone.position.set(2.4, 6.4, 2.45)
    scene.add(gpsCone)

    // Pulsing ground GPS halo ring
    const haloGeo = new THREE.RingGeometry(2.5, 2.85, 42)
    haloGeo.rotateX(-Math.PI / 2)
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide
    })
    const halo = new THREE.Mesh(haloGeo, haloMat)
    halo.position.set(2.4, 0.04, 0)
    scene.add(halo)

    // Passing AI ambient highway traffic (for live road realism!)
    const aiTruck = buildTruckRig({
      bodyType: 'container32',
      accentColor: '#f59e0b',
      cabColor: '#e2e8f0',
      plateLabel: 'MH-04-LP-8812',
      subLabel: 'HIGHWAY EXPRESS',
      scale: 0.94,
      castShadow: true,
      withHeadlightBeams: true,
      detailed: false
    })
    aiTruck.group.position.set(-3.1, 0, 48)
    aiTruck.group.rotation.y = Math.PI
    scene.add(aiTruck.group)

    let lastEnv: EnvMode | null = null
    const applyEnv = (mode: EnvMode) => {
      if (lastEnv === mode) return
      lastEnv = mode
      if (mode === 'day') {
        skyMat.map = skyTexDay
        fog.color.set('#cde0f5')
        fog.density = 0.008
        hemi.color.set('#ffffff')
        hemi.groundColor.set('#64748b')
        hemi.intensity = 1.25
        dir.color.set('#fff7ed')
        dir.intensity = 2.1
        terrainMat.color.set('#4d7c47')
        mountainMat.color.set('#475569')
        orbMat.color.set('#fef08a')
        lampBulbMat.emissiveIntensity = 0.1
        poolMeshes.forEach((p) => { p.visible = false })
        renderer.toneMappingExposure = 1.05
      } else if (mode === 'dusk') {
        skyMat.map = skyTexDusk
        fog.color.set('#2e2742')
        fog.density = 0.011
        hemi.color.set('#fda4af')
        hemi.groundColor.set('#1f2937')
        hemi.intensity = 0.85
        dir.color.set('#fb923c')
        dir.intensity = 1.7
        terrainMat.color.set('#2a313c')
        mountainMat.color.set('#1f2436')
        orbMat.color.set('#fdba74')
        lampBulbMat.emissiveIntensity = 2.2
        poolMeshes.forEach((p) => { p.visible = true })
        renderer.toneMappingExposure = 1.2
      } else {
        skyMat.map = skyTexNight
        fog.color.set('#050b18')
        fog.density = 0.0125
        hemi.color.set('#60a5fa')
        hemi.groundColor.set('#020617')
        hemi.intensity = 0.55
        dir.color.set('#cbd5e1')
        dir.intensity = 0.75
        terrainMat.color.set('#0f172a')
        mountainMat.color.set('#091020')
        orbMat.color.set('#e2e8f0')
        lampBulbMat.emissiveIntensity = 3.2
        poolMeshes.forEach((p) => { p.visible = true })
        renderer.toneMappingExposure = 1.32
      }
      skyMat.needsUpdate = true
    }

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
    let lastTime = performance.now()
    let prevCam: HighwayCam = camModeRef.current
    const desiredCamPos = new THREE.Vector3()
    const desiredTarget = new THREE.Vector3()

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      applyEnv(envModeRef.current)
      const speedKmph = speedRef.current
      const worldSpeed = speedKmph * 0.28 // responsive visual road speed

      // Scroll asphalt texture
      asphaltTex.offset.y -= dt * worldSpeed * 0.064

      // Scroll roadside props seamlessly
      propItems.forEach((item) => {
        item.position.z -= dt * worldSpeed
        if (item.position.z < -30) {
          item.position.z += SCROLL_LEN
        }
      })

      // Opposing lane AI truck rushing past
      aiTruck.group.position.z -= dt * (worldSpeed + 18)
      if (aiTruck.group.position.z < -42) {
        aiTruck.group.position.z = 118
      }
      aiTruck.wheels.forEach((w) => { w.rotation.x += dt * 16 })

      // Spin hero truck wheels & subtle road suspension bounce
      rig.wheels.forEach((w) => {
        w.rotation.x += dt * worldSpeed * 0.9
      })
      rig.group.position.y = speedKmph > 2 ? Math.sin(now * 0.018) * 0.025 + Math.cos(now * 0.031) * 0.012 : 0

      // Headlights beams intensity
      const beamOp = envModeRef.current === 'night' ? 0.3 : envModeRef.current === 'dusk' ? 0.16 : 0.0
      rig.headlightBeams.forEach((b) => { (b.material as THREE.MeshBasicMaterial).opacity = beamOp })
      aiTruck.headlightBeams.forEach((b) => { (b.material as THREE.MeshBasicMaterial).opacity = beamOp })

      // Pulsing GPS halo & satellite cone
      const pulse = 0.85 + Math.sin(now * 0.005) * 0.18
      halo.scale.set(pulse, pulse, 1)
      haloMat.opacity = 0.35 + Math.sin(now * 0.005) * 0.22
      gpsConeMat.opacity = 0.09 + Math.sin(now * 0.006) * 0.05

      // Smooth camera switching
      const cm = camModeRef.current
      if (cm !== prevCam) {
        prevCam = cm
      }
      if (cm === 'chase') {
        desiredCamPos.set(5.4, 3.6, -8.4)
        desiredTarget.set(2.2, 1.5, 2.2)
        camera.position.lerp(desiredCamPos, 0.08)
        controls.target.lerp(desiredTarget, 0.1)
      } else if (cm === 'side') {
        desiredCamPos.set(11.5, 2.4, 1.5)
        desiredTarget.set(2.4, 1.4, 0.2)
        camera.position.lerp(desiredCamPos, 0.08)
        controls.target.lerp(desiredTarget, 0.1)
      } else if (cm === 'cockpit') {
        desiredCamPos.set(2.4, 2.15, 2.75)
        desiredTarget.set(2.1, 1.55, 22)
        camera.position.lerp(desiredCamPos, 0.14)
        controls.target.lerp(desiredTarget, 0.14)
      }

      controls.update()
      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      rig.dispose()
      aiTruck.dispose()
      asphaltTex.dispose()
      signTex.dispose()
      skyTexDay.dispose()
      skyTexDusk.dispose()
      skyTexNight.dispose()
      renderer.dispose()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [truckIdentityKey])

  if (webglError) {
    return (
      <div className="tw3d-fallback" style={{ height }}>
        <Truck size={32} />
        <b>3D Highway View unavailable</b>
      </div>
    )
  }

  return (
    <div className="tw3d-viewport tw3d-highway" style={{ height }}>
      <div ref={mountRef} className="tw3d-canvas-host" />

      {/* Top-left route badge */}
      <div className="tw3d-badge-tl">
        <span className="tw3d-live-pill">
          <i /> {isMoving ? 'LIVE HIGHWAY 3D' : 'WAITING FOR GPS'}
        </span>
        <span className="tw3d-count-pill">
          {originName} → {destName} · {remainingKm} km left
        </span>
      </div>

      {/* Top-right lighting switch */}
      <div className="tw3d-hud-tr">
        <div className="tw3d-seg">
          <button type="button" className={envMode === 'day' ? 'on' : ''} onClick={() => setEnvMode('day')} title="Day">
            <Sun size={14} />
          </button>
          <button type="button" className={envMode === 'dusk' ? 'on' : ''} onClick={() => setEnvMode('dusk')} title="Dusk">
            <Sunset size={14} />
          </button>
          <button type="button" className={envMode === 'night' ? 'on' : ''} onClick={() => setEnvMode('night')} title="Night">
            <Moon size={14} />
          </button>
        </div>
      </div>

      {/* Bottom-left digital telemetry cluster */}
      <div className="tw3d-speedo">
        <div className="tw3d-speedo-val">
          <Gauge size={16} />
          <b>{isMoving ? Math.round(truck.speedKmph) : 0}</b>
          <small>KM/H</small>
        </div>
        <div className="tw3d-speedo-meta">
          <span><Compass size={13} /> {Math.round(truck.headingDeg)}°</span>
          <span>ODO {Math.round(truck.odometerKm).toLocaleString('en-IN')} km</span>
          <span>FUEL {Math.round(truck.fuelPct)}%</span>
          {truck.cargoTempC != null && <span className="temp">{truck.cargoTempC}°C</span>}
        </div>
      </div>

      {/* Bottom camera angle selector */}
      <div className="tw3d-hud-bc">
        {(
          [
            ['chase', 'Chase', Truck],
            ['side', 'Rolling Shot', Eye],
            ['cockpit', 'Driver POV', Eye],
            ['orbit', '360° Orbit', Compass]
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            className={camMode === id ? 'on' : ''}
            onClick={() => setCamMode(id)}
          >
            <Icon size={13} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
