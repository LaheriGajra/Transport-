import * as THREE from 'three'
import type { TruckBodyType } from '../../lib/liveFleet'
import { createContainerSideTexture } from './textures'

export type TruckRig = {
  group: THREE.Group
  wheels: THREE.Object3D[]
  headlightBeams: THREE.Mesh[]
  beaconLight: THREE.Mesh
  leftDoor?: THREE.Group
  rightDoor?: THREE.Group
  dispose: () => void
}

export type TruckBuilderOptions = {
  bodyType?: TruckBodyType
  accentColor?: string
  cabColor?: string
  plateLabel?: string
  subLabel?: string
  scale?: number
  castShadow?: boolean
  withHeadlightBeams?: boolean
  detailed?: boolean
}

/**
 * Procedural 3D Indian highway freight truck oriented along +Z (front = +Z).
 * Ground contact is at y = 0.
 */
export function buildTruckRig(options: TruckBuilderOptions = {}): TruckRig {
  const {
    bodyType = 'container32',
    accentColor = '#2563eb',
    cabColor = '#f8fafc',
    plateLabel = 'GJ-01-AQ-4821',
    subLabel = 'TRANSWEB LIVE',
    scale = 1,
    castShadow = true,
    withHeadlightBeams = true,
    detailed = true
  } = options

  const group = new THREE.Group()
  const wheels: THREE.Object3D[] = []
  const headlightBeams: THREE.Mesh[] = []
  const disposables: Array<{ dispose: () => void }> = []

  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(item: T): T => {
    disposables.push(item)
    return item
  }

  const chassisMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.55 }))
  const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.7 }))
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.18, metalness: 0.92 }))
  const tireMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92, metalness: 0.05 }))
  const cabMat = track(new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.32, metalness: 0.25 }))
  const accentMat = track(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.3 }))
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#0c1f38',
      roughness: 0.08,
      metalness: 0.2,
      transmission: 0.2,
      transparent: true,
      opacity: 0.88
    })
  )
  const headlightMat = track(
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 2.2, roughness: 0.1 })
  )
  const taillightMat = track(
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.8, roughness: 0.2 })
  )

  const enableShadow = (mesh: THREE.Mesh) => {
    mesh.castShadow = castShadow
    mesh.receiveShadow = true
    return mesh
  }

  // —— Chassis frame ——
  const chassis = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.22, 6.2)), chassisMat))
  chassis.position.set(0, 0.62, 0)
  group.add(chassis)

  // Side fuel tanks (detailed)
  if (detailed) {
    const tankGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 16))
    tankGeo.rotateX(Math.PI / 2)
    const leftTank = enableShadow(new THREE.Mesh(tankGeo, chromeMat))
    leftTank.position.set(-0.92, 0.62, 0.85)
    const rightTank = enableShadow(new THREE.Mesh(tankGeo, chromeMat))
    rightTank.position.set(0.92, 0.62, 0.85)
    group.add(leftTank, rightTank)

    // Rear underrun bumper bar
    const rearBumper = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.14, 0.14)), chromeMat))
    rearBumper.position.set(0, 0.48, -3.14)
    group.add(rearBumper)
  }

  // —— Cab (forward control Indian commercial truck style) ——
  const cabBase = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.06, 1.55, 1.72)), cabMat))
  cabBase.position.set(0, 1.48, 2.34)
  group.add(cabBase)

  // Aerodynamic cab roof fairing
  const fairingGeo = track(new THREE.BoxGeometry(2.0, 0.56, 1.55))
  const fairing = enableShadow(new THREE.Mesh(fairingGeo, accentMat))
  fairing.position.set(0, 2.46, 2.22)
  fairing.rotation.x = 0.2
  group.add(fairing)

  // Front windshield
  const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(1.86, 0.66, 0.08)), glassMat)
  windshield.position.set(0, 1.82, 3.19)
  windshield.rotation.x = -0.06
  group.add(windshield)

  // Side cab windows
  const sideWinGeo = track(new THREE.BoxGeometry(0.06, 0.56, 0.86))
  const leftWin = new THREE.Mesh(sideWinGeo, glassMat)
  leftWin.position.set(-1.02, 1.82, 2.52)
  const rightWin = new THREE.Mesh(sideWinGeo, glassMat)
  rightWin.position.set(1.02, 1.82, 2.52)
  group.add(leftWin, rightWin)

  // Front grille & bumper
  const grille = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.48, 0.1)), darkMetalMat))
  grille.position.set(0, 1.12, 3.21)
  group.add(grille)

  // Chrome slats on grille
  if (detailed) {
    for (let i = 0; i < 3; i += 1) {
      const slat = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 0.04, 0.12)), chromeMat)
      slat.position.set(0, 1.0 + i * 0.12, 3.21)
      group.add(slat)
    }
  }

  const frontBumper = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.34, 0.24)), darkMetalMat))
  frontBumper.position.set(0, 0.68, 3.18)
  group.add(frontBumper)

  // Headlights
  const hlGeo = track(new THREE.BoxGeometry(0.32, 0.15, 0.08))
  const hlLeft = new THREE.Mesh(hlGeo, headlightMat)
  hlLeft.position.set(-0.76, 0.94, 3.22)
  const hlRight = new THREE.Mesh(hlGeo, headlightMat)
  hlRight.position.set(0.76, 0.94, 3.22)
  group.add(hlLeft, hlRight)

  // Side mirrors
  if (detailed) {
    const mirrorGeo = track(new THREE.BoxGeometry(0.14, 0.42, 0.08))
    const mLeft = enableShadow(new THREE.Mesh(mirrorGeo, darkMetalMat))
    mLeft.position.set(-1.18, 1.8, 2.95)
    const mRight = enableShadow(new THREE.Mesh(mirrorGeo, darkMetalMat))
    mRight.position.set(1.18, 1.8, 2.95)
    group.add(mLeft, mRight)
  }

  // Headlight volumetric cones (visible in dusk/night mode)
  if (withHeadlightBeams) {
    const beamGeo = track(new THREE.ConeGeometry(0.95, 5.2, 20, 1, true))
    beamGeo.translate(0, -2.6, 0)
    beamGeo.rotateX(-Math.PI / 2)
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    )
    const bL = new THREE.Mesh(beamGeo, beamMat)
    bL.position.set(-0.72, 0.88, 3.25)
    const bR = new THREE.Mesh(beamGeo, beamMat)
    bR.position.set(0.72, 0.88, 3.25)
    group.add(bL, bR)
    headlightBeams.push(bL, bR)
  }

  // Roof GPS / Telemetry Beacon
  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.8,
      roughness: 0.2
    })
  )
  const beaconLight = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 12)), beaconMat)
  beaconLight.position.set(0, 2.78, 2.45)
  group.add(beaconLight)

  // —— Cargo Body Variants ——
  let leftDoor: THREE.Group | undefined
  let rightDoor: THREE.Group | undefined

  if (bodyType === 'tanker') {
    const tankGeo = track(new THREE.CylinderGeometry(0.98, 0.98, 4.35, 24))
    tankGeo.rotateX(Math.PI / 2)
    const tank = enableShadow(new THREE.Mesh(tankGeo, chromeMat))
    tank.position.set(0, 1.72, -0.95)
    group.add(tank)

    // Accent collar bands
    ;[-2.4, -0.95, 0.5].forEach((bz) => {
      const bandGeo = track(new THREE.CylinderGeometry(1.01, 1.01, 0.16, 24))
      bandGeo.rotateX(Math.PI / 2)
      const band = new THREE.Mesh(bandGeo, accentMat)
      band.position.set(0, 1.72, bz)
      group.add(band)
    })

    // Top dome hatches
    const hatchGeo = track(new THREE.CylinderGeometry(0.22, 0.24, 0.14, 14))
    const h1 = new THREE.Mesh(hatchGeo, darkMetalMat)
    h1.position.set(0, 2.72, -1.8)
    const h2 = new THREE.Mesh(hatchGeo, darkMetalMat)
    h2.position.set(0, 2.72, -0.1)
    group.add(h1, h2)
  } else if (bodyType === 'flatbed') {
    const deck = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.18, 4.5)), chassisMat))
    deck.position.set(0, 0.86, -0.95)
    group.add(deck)

    // Steel beams / cargo strapped on flatbed
    const beamMat = track(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.78 }))
    for (let i = 0; i < 3; i += 1) {
      const load = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.42, 1.1)), i === 1 ? accentMat : beamMat))
      load.position.set(0, 1.16 + (i === 1 ? 0.36 : 0), -2.0 + i * 1.1)
      group.add(load)
    }

    // Front bulkhead
    const bulkhead = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.3, 0.12)), darkMetalMat))
    bulkhead.position.set(0, 1.56, 1.24)
    group.add(bulkhead)
  } else if (bodyType === 'openbody') {
    const sideMat = track(new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.52, metalness: 0.2 }))
    const bed = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.2, 4.45)), chassisMat))
    bed.position.set(0, 0.86, -0.95)
    group.add(bed)

    // Open side rails
    const railL = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.05, 4.45)), sideMat))
    railL.position.set(-1.02, 1.44, -0.95)
    const railR = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.05, 4.45)), sideMat))
    railR.position.set(1.02, 1.44, -0.95)
    const railBack = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 1.05, 0.1)), sideMat))
    railBack.position.set(0, 1.44, -3.12)
    const railFront = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 1.45, 0.1)), sideMat))
    railFront.position.set(0, 1.64, 1.22)
    group.add(railL, railR, railBack, railFront)

    // Cargo sacks / crates inside
    const crateMat1 = track(new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.8 }))
    const crateMat2 = track(new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 }))
    for (let i = 0; i < 6; i += 1) {
      const crate = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.72, 1.22)), i % 2 === 0 ? crateMat1 : crateMat2))
      crate.position.set(i % 2 === 0 ? -0.45 : 0.45, 1.32, -2.2 + Math.floor(i / 2) * 1.3)
      group.add(crate)
    }
  } else {
    // Enclosed 32ft container or 20ft Reefer with crisp livery CanvasTexture
    const isReefer = bodyType === 'reefer20'
    const sideTex = track(createContainerSideTexture(plateLabel, subLabel, accentColor, isReefer))
    const plainSideMat = track(
      new THREE.MeshStandardMaterial({
        color: isReefer ? '#f8fafc' : '#e2e8f0',
        roughness: 0.42,
        metalness: 0.28
      })
    )
    const liveryMat = track(
      new THREE.MeshStandardMaterial({
        map: sideTex,
        roughness: 0.4,
        metalness: 0.22
      })
    )

    const bodyMats = [liveryMat, liveryMat, plainSideMat, darkMetalMat, plainSideMat, darkMetalMat]
    if (detailed) {
      // Hollow-feeling container with real animated rear doors + interior cargo boxes!
      const cLen = 4.45
      const cW = 2.14
      const cH = 2.15
      const wallThick = 0.08
      const centerZ = -0.95
      const baseY = 0.78

      const floor = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(cW, wallThick, cLen)), darkMetalMat))
      floor.position.set(0, baseY + wallThick / 2, centerZ)
      const roof = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(cW, wallThick, cLen)), plainSideMat))
      roof.position.set(0, baseY + cH - wallThick / 2, centerZ)
      const frontWall = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(cW, cH, wallThick)), plainSideMat))
      frontWall.position.set(0, baseY + cH / 2, centerZ + cLen / 2 - wallThick / 2)

      const sideWallGeo = track(new THREE.BoxGeometry(wallThick, cH, cLen))
      const leftWall = enableShadow(new THREE.Mesh(sideWallGeo, liveryMat))
      leftWall.position.set(-cW / 2 + wallThick / 2, baseY + cH / 2, centerZ)
      const rightWall = enableShadow(new THREE.Mesh(sideWallGeo, liveryMat))
      rightWall.position.set(cW / 2 - wallThick / 2, baseY + cH / 2, centerZ)

      group.add(floor, roof, frontWall, leftWall, rightWall)

      // Cargo pallets visible inside when rear doors open!
      const palletMat = track(new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.9 }))
      const boxColors = ['#d6b88e', '#cbd5e1', accentColor, '#e2b580']
      const boxGeo = track(new THREE.BoxGeometry(0.84, 0.72, 1.05))
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          const px = col === 0 ? -0.46 : 0.46
          const pz = centerZ - 1.35 + row * 1.3
          const pallet = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.1, 1.1)), palletMat)
          pallet.position.set(px, baseY + 0.13, pz)
          group.add(pallet)

          const bMat = track(new THREE.MeshStandardMaterial({ color: boxColors[(row + col) % boxColors.length], roughness: 0.72 }))
          const box1 = new THREE.Mesh(boxGeo, bMat)
          box1.position.set(px, baseY + 0.54, pz)
          const box2 = new THREE.Mesh(boxGeo, bMat)
          box2.position.set(px, baseY + 1.28, pz)
          group.add(box1, box2)
        }
      }

      // Animated rear doors hinged at outer rear corners
      const doorMat = track(new THREE.MeshStandardMaterial({ color: isReefer ? '#f1f5f9' : '#cbd5e1', roughness: 0.36, metalness: 0.45 }))
      const doorW = cW / 2 - 0.02
      const doorGeo = track(new THREE.BoxGeometry(doorW, cH - 0.1, 0.07))

      leftDoor = new THREE.Group()
      leftDoor.position.set(-cW / 2 + 0.01, baseY + cH / 2, centerZ - cLen / 2)
      const ldMesh = enableShadow(new THREE.Mesh(doorGeo, doorMat))
      ldMesh.position.set(doorW / 2, 0, 0)
      const ldBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, cH - 0.25, 8)), chromeMat)
      ldBar.position.set(doorW - 0.14, 0, -0.06)
      leftDoor.add(ldMesh, ldBar)

      rightDoor = new THREE.Group()
      rightDoor.position.set(cW / 2 - 0.01, baseY + cH / 2, centerZ - cLen / 2)
      const rdMesh = enableShadow(new THREE.Mesh(doorGeo, doorMat))
      rdMesh.position.set(-doorW / 2, 0, 0)
      const rdBar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, cH - 0.25, 8)), chromeMat)
      rdBar.position.set(-doorW + 0.14, 0, -0.06)
      rightDoor.add(rdMesh, rdBar)

      group.add(leftDoor, rightDoor)
    } else {
      // Lightweight single mesh for fleet map instances
      const box = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 2.15, 4.45)), bodyMats))
      box.position.set(0, 1.86, -0.95)
      group.add(box)
    }

    // Reefer refrigeration unit mounted on front of container
    if (isReefer) {
      const unit = enableShadow(new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.78, 0.42)), darkMetalMat))
      unit.position.set(0, 2.55, 1.38)
      const grill = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.42, 0.06)), chromeMat)
      grill.position.set(0, 2.56, 1.6)
      group.add(unit, grill)
    }
  }

  // Rear taillights
  const tlGeo = track(new THREE.BoxGeometry(0.28, 0.12, 0.06))
  const tlLeft = new THREE.Mesh(tlGeo, taillightMat)
  tlLeft.position.set(-0.76, 0.62, -3.14)
  const tlRight = new THREE.Mesh(tlGeo, taillightMat)
  tlRight.position.set(0.76, 0.62, -3.14)
  group.add(tlLeft, tlRight)

  // —— Wheels (3 axles: front steer + dual rear tandem) ——
  const wheelGeo = track(new THREE.CylinderGeometry(0.42, 0.42, 0.28, detailed ? 20 : 12))
  wheelGeo.rotateZ(Math.PI / 2)
  const rimGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.3, detailed ? 14 : 8))
  rimGeo.rotateZ(Math.PI / 2)

  const axlePositions = [2.25, -1.35, -2.38]
  axlePositions.forEach((az) => {
    ;[-0.98, 0.98].forEach((ax) => {
      const wGroup = new THREE.Group()
      wGroup.position.set(ax, 0.42, az)
      const tire = enableShadow(new THREE.Mesh(wheelGeo, tireMat))
      const rim = new THREE.Mesh(rimGeo, chromeMat)
      wGroup.add(tire, rim)
      // Lug spokes so wheel rotation is visibly unmistakable
      if (detailed) {
        const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.38, 0.05)), darkMetalMat)
        wGroup.add(spoke)
      }
      group.add(wGroup)
      wheels.push(wGroup)
    })
  })

  group.scale.setScalar(scale)

  return {
    group,
    wheels,
    headlightBeams,
    beaconLight,
    leftDoor,
    rightDoor,
    dispose: () => {
      disposables.forEach((d) => d.dispose())
    }
  }
}
