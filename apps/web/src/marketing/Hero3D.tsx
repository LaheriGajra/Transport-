import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  HIGHWAY_CORRIDORS,
  HUB_BY_ID,
  INDIA_HUBS,
  INDIA_OUTLINE_LNG_LAT,
  getRoutePoints,
  latLngToWorld,
  sampleQuadCurve
} from '../lib/liveFleet'
import { buildTruckRig, type TruckRig } from '../components/three/truckBuilder'

/** Live interactive WebGL 3D India logistics diorama for the public hero */
export default function Hero3D() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    renderer.setSize(container.clientWidth || 560, container.clientHeight || 420)
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 560) / Math.max(1, container.clientHeight || 420),
      0.1,
      120
    )
    camera.position.set(-10, 17, 23)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.enableZoom = false
    controls.enablePan = false
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.55
    controls.maxPolarAngle = Math.PI / 2.2
    controls.minPolarAngle = Math.PI / 5
    controls.target.set(0, 0.8, 0.5)

    // Lighting
    scene.add(new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.9))
    const key = new THREE.DirectionalLight('#f8fafc', 1.8)
    key.position.set(16, 22, 14)
    scene.add(key)
    const rim = new THREE.DirectionalLight('#fbbf24', 0.85)
    rim.position.set(-16, 8, -12)
    scene.add(rim)

    // Extruded glowing India silhouette
    const shape = new THREE.Shape()
    INDIA_OUTLINE_LNG_LAT.forEach(([lng, lat], i) => {
      const [x, z] = latLngToWorld(lat, lng)
      if (i === 0) shape.moveTo(x, -z)
      else shape.lineTo(x, -z)
    })
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.14,
      bevelSegments: 2
    })
    geo.rotateX(-Math.PI / 2)
    const india = new THREE.Mesh(geo, [
      new THREE.MeshStandardMaterial({ color: '#102922', roughness: 0.72, metalness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.42, roughness: 0.4 })
    ])
    scene.add(india)

    // Base radar ring
    const ringGeo = new THREE.RingGeometry(11.8, 12.0, 64)
    ringGeo.rotateX(-Math.PI / 2)
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.28, side: THREE.DoubleSide }))
    ring.position.y = -0.1
    scene.add(ring)

    // Highway arcs + pulses
    const pulses: Array<{ curve: THREE.QuadraticBezierCurve3; mesh: THREE.Mesh; offset: number }> = []
    const pGeo = new THREE.SphereGeometry(0.11, 8, 8)
    const pMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' })
    HIGHWAY_CORRIDORS.forEach((c, idx) => {
      const [p0, p1, p2] = c.waypoints
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p0[0], 0.65, p0[1]),
        new THREE.Vector3(p1[0], 1.55 + (idx % 3) * 0.2, p1[1]),
        new THREE.Vector3(p2[0], 0.65, p2[1])
      )
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28))
      scene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: idx % 2 === 0 ? '#34d399' : '#fbbf24', transparent: true, opacity: 0.58 })))
      const m = new THREE.Mesh(pGeo, pMat)
      scene.add(m)
      pulses.push({ curve, mesh: m, offset: Math.random() })
    })

    // City towers
    INDIA_HUBS.forEach((hub) => {
      const isHq = hub.role === 'hq'
      const h = isHq ? 0.9 : 0.55
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, h, 0.32),
        new THREE.MeshStandardMaterial({
          color: '#0f172a',
          emissive: isHq ? '#f59e0b' : '#38bdf8',
          emissiveIntensity: 0.9
        })
      )
      tower.position.set(hub.x, 0.56 + h / 2, hub.z)
      scene.add(tower)
    })

    // 4 miniature live trucks cruising across India
    const demoRoutes: Array<{ from: string; to: string; color: string; p: number }> = [
      { from: 'ahmedabad', to: 'mumbai', color: '#0ea5e9', p: 0.2 },
      { from: 'delhi', to: 'mumbai', color: '#ef4444', p: 0.5 },
      { from: 'hyderabad', to: 'bengaluru', color: '#10b981', p: 0.3 },
      { from: 'delhi', to: 'kolkata', color: '#f59e0b', p: 0.65 }
    ]
    const rigs: Array<{ rig: TruckRig; from: string; to: string; p: number }> = demoRoutes.map((r) => {
      const rig = buildTruckRig({
        bodyType: 'container32',
        accentColor: r.color,
        cabColor: '#ffffff',
        plateLabel: HUB_BY_ID[r.from]?.name.toUpperCase() ?? 'LIVE',
        subLabel: 'TRANSWEB 3D',
        scale: 0.24,
        castShadow: false,
        withHeadlightBeams: true,
        detailed: false
      })
      rig.headlightBeams.forEach((b) => { ;(b.material as THREE.MeshBasicMaterial).opacity = 0.28 })
      scene.add(rig.group)
      return { rig, from: r.from, to: r.to, p: r.p }
    })

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, entry.contentRect.width)
        const h = Math.max(120, entry.contentRect.height)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    })
    ro.observe(container)

    let rafId = 0
    let last = performance.now()
    let elapsed = 0
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += dt

      pulses.forEach((p) => {
        p.curve.getPoint((elapsed * 0.18 + p.offset) % 1, p.mesh.position)
      })

      rigs.forEach((item) => {
        item.p = (item.p + dt * 0.06) % 1
        const [p0, p1, p2] = getRoutePoints(item.from, item.to)
        const { x, z, dx, dz } = sampleQuadCurve(p0, p1, p2, item.p)
        item.rig.group.position.set(x, 0.62, z)
        item.rig.group.rotation.y = Math.atan2(dx, dz)
        item.rig.wheels.forEach((w) => { w.rotation.x += dt * 10 })
      })

      controls.update()
      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      rigs.forEach((r) => r.rig.dispose())
      renderer.dispose()
    }
  }, [])

  return (
    <div className="tw-hero3d-stage" aria-label="Interactive 3D India freight network">
      <div ref={mountRef} className="tw3d-canvas-host" />
      <div className="tw-hero3d-caption">
        <i /> Live 3D Freight Twin · Drag to orbit
      </div>
    </div>
  )
}
