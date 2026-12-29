import fs from 'node:fs'
import path from 'node:path'

const src = path.resolve('apps/web/dist')
const dest = path.resolve('dist')

fs.rmSync(dest, { recursive: true, force: true })
fs.cpSync(src, dest, { recursive: true })
console.log(`Synced ${src} -> ${dest}`)
