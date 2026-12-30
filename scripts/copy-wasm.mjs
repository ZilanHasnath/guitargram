import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../node_modules/@mediapipe/tasks-vision/wasm', import.meta.url))
const target = fileURLToPath(new URL('../public/wasm', import.meta.url))

await mkdir(target, { recursive: true })
await cp(source, target, { recursive: true })
