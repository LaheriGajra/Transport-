import * as THREE from 'three'

/** Generates crisp procedural CanvasTextures with zero network requests */

export function createAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  // Base asphalt grain
  ctx.fillStyle = '#252a33'
  ctx.fillRect(0, 0, 512, 512)

  for (let i = 0; i < 18000; i += 1) {
    const x = Math.random() * 512
    const y = Math.random() * 512
    const shade = 28 + Math.floor(Math.random() * 28)
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`
    ctx.fillRect(x, y, 2, 2)
  }

  // Subtle tire wear strips in lanes
  const wear = [110, 170, 342, 402]
  wear.forEach((wx) => {
    const grad = ctx.createLinearGradient(wx - 24, 0, wx + 24, 0)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(0.5, 'rgba(12,14,18,0.28)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(wx - 24, 0, 48, 512)
  })

  // Solid edge shoulder lines
  ctx.fillStyle = '#f5f5f4'
  ctx.fillRect(18, 0, 10, 512)
  ctx.fillRect(484, 0, 10, 512)

  // Yellow median double line
  ctx.fillStyle = '#f59e0b'
  ctx.fillRect(247, 0, 6, 512)
  ctx.fillRect(259, 0, 6, 512)

  // Dashed lane dividers
  ctx.fillStyle = 'rgba(241,245,249,0.92)'
  for (let y = 0; y < 512; y += 96) {
    ctx.fillRect(134, y + 12, 7, 50)
    ctx.fillRect(371, y + 12, 7, 50)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function createContainerSideTexture(
  label: string,
  sublabel: string,
  accentColor: string,
  isReefer = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')!

  // Clean metallic corrugated panel base
  ctx.fillStyle = isReefer ? '#f8fafc' : '#f1f5f9'
  ctx.fillRect(0, 0, 512, 256)

  // Corrugation ribs
  for (let x = 0; x < 512; x += 14) {
    const grad = ctx.createLinearGradient(x, 0, x + 14, 0)
    grad.addColorStop(0, 'rgba(15,23,42,0.08)')
    grad.addColorStop(0.45, 'rgba(255,255,255,0.22)')
    grad.addColorStop(1, 'rgba(15,23,42,0.10)')
    ctx.fillStyle = grad
    ctx.fillRect(x, 10, 14, 236)
  }

  // Top & bottom trim rails
  ctx.fillStyle = '#334155'
  ctx.fillRect(0, 0, 512, 12)
  ctx.fillRect(0, 244, 512, 12)

  // Diagonal brand livery band
  ctx.save()
  ctx.fillStyle = accentColor
  ctx.beginPath()
  ctx.moveTo(0, 148)
  ctx.lineTo(512, 120)
  ctx.lineTo(512, 198)
  ctx.lineTo(0, 220)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Crisp subtle dark stripe
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 222, 512, 22)

  // Brand headline
  ctx.fillStyle = '#0f172a'
  ctx.font = '800 44px system-ui, -apple-system, sans-serif'
  ctx.fillText('TRANSWEB', 28, 78)

  ctx.fillStyle = accentColor
  ctx.font = '800 18px system-ui, -apple-system, sans-serif'
  ctx.fillText(isReefer ? 'COLD CHAIN · REEFER' : 'EXPRESS LOGISTICS', 30, 106)

  // Dynamic plate / route text on band
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 30px system-ui, -apple-system, sans-serif'
  ctx.fillText(label, 28, 182)

  ctx.fillStyle = '#cbd5e1'
  ctx.font = '600 14px system-ui, -apple-system, sans-serif'
  ctx.fillText(sublabel.toUpperCase(), 28, 238)

  // Reflective DOT safety tape segments at bottom
  for (let x = 320; x < 495; x += 28) {
    ctx.fillStyle = (x / 28) % 2 === 0 ? '#ef4444' : '#f8fafc'
    ctx.fillRect(x, 228, 18, 9)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createGantrySignTexture(routeCode: string, destination: string, distanceKm: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')!

  // Classic Indian National Highway emerald green gantry signboard
  ctx.fillStyle = '#065f46'
  ctx.fillRect(0, 0, 512, 160)

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 8
  ctx.strokeRect(10, 10, 492, 140)

  // Route badge
  ctx.fillStyle = '#facc15'
  ctx.fillRect(28, 30, 118, 44)
  ctx.fillStyle = '#0f172a'
  ctx.font = '800 24px system-ui, sans-serif'
  ctx.fillText(routeCode, 44, 60)

  ctx.fillStyle = '#ffffff'
  ctx.font = '800 36px system-ui, sans-serif'
  ctx.fillText(destination.toUpperCase(), 168, 66)

  ctx.fillStyle = '#a7f3d0'
  ctx.font = '700 24px system-ui, sans-serif'
  ctx.fillText(`↑ ${distanceKm} KM  ·  EXPRESS CORRIDOR`, 32, 122)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createGridGroundTexture(dark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = dark ? '#081220' : '#dbe7f3'
  ctx.fillRect(0, 0, 512, 512)

  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.12)' : 'rgba(15,23,42,0.06)'
  ctx.lineWidth = 1
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  ctx.strokeStyle = dark ? 'rgba(56,189,248,0.22)' : 'rgba(37,99,235,0.12)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i, 512)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, i)
    ctx.lineTo(512, i)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(16, 16)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createSkyGradientTexture(mode: 'day' | 'dusk' | 'night'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 4
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  if (mode === 'day') {
    grad.addColorStop(0, '#1e4e8c')
    grad.addColorStop(0.45, '#5b9bd5')
    grad.addColorStop(0.78, '#c8dff4')
    grad.addColorStop(1, '#e8f1fa')
  } else if (mode === 'dusk') {
    grad.addColorStop(0, '#0f172a')
    grad.addColorStop(0.38, '#3b2c5c')
    grad.addColorStop(0.7, '#c2593f')
    grad.addColorStop(1, '#f4b06f')
  } else {
    grad.addColorStop(0, '#020617')
    grad.addColorStop(0.55, '#071124')
    grad.addColorStop(1, '#0f2342')
  }
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 4, 256)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
