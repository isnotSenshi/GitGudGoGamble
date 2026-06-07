import { execSync } from 'child_process'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

console.log('Bundling with esbuild...')
execSync('node scripts/build.mjs', { cwd: root, stdio: 'inherit' })

console.log('Packaging with electron-builder...')
execSync('npx electron-builder --win --publish never', { cwd: root, stdio: 'inherit' })

console.log('Done! Files in /release')
