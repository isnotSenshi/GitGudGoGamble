import { context } from 'esbuild'
import { copyFileSync, mkdirSync, readdirSync, watch } from 'fs'
import { spawn } from 'child_process'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { createRequire } from 'module'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(pathToFileURL(join(root, 'package.json')).href)

mkdirSync(join(root, 'dist', 'renderer', 'images'), { recursive: true })

function copyImages() {
  const imagesDir = join(root, 'src', 'assets', 'images')
  for (const file of readdirSync(imagesDir)) {
    copyFileSync(join(imagesDir, file), join(root, 'dist', 'renderer', 'images', file))
  }
}

function copyStatic() {
  copyFileSync(
    join(root, 'src', 'renderer', 'index.html'),
    join(root, 'dist', 'renderer', 'index.html')
  )
  copyFileSync(
    join(root, 'src', 'renderer', 'styles.css'),
    join(root, 'dist', 'renderer', 'styles.css')
  )
}

copyStatic()
copyImages()

// Watch static files (HTML/CSS) and copy to dist on change
watch(join(root, 'src', 'renderer'), (_, filename) => {
  if (filename?.match(/\.(html|css)$/)) {
    copyStatic()
    console.log(`[static] copied ${filename}`)
  }
})

const sharedOpts = { bundle: true }

const [mainCtx, preloadCtx, rendererCtx] = await Promise.all([
  context({
    ...sharedOpts,
    entryPoints: [join(root, 'main.ts')],
    platform: 'node',
    external: ['electron', 'electron-reload'],
    outfile: join(root, 'dist', 'main.js'),
  }),
  context({
    ...sharedOpts,
    entryPoints: [join(root, 'preload.ts')],
    platform: 'node',
    external: ['electron'],
    outfile: join(root, 'dist', 'preload.js'),
  }),
  context({
    ...sharedOpts,
    entryPoints: [join(root, 'src', 'renderer', 'index.tsx')],
    outfile: join(root, 'dist', 'renderer', 'bundle.js'),
  }),
])

// Initial build before starting Electron
await Promise.all([mainCtx.rebuild(), preloadCtx.rebuild(), rendererCtx.rebuild()])
console.log('[build] initial build complete')

await Promise.all([mainCtx.watch(), preloadCtx.watch(), rendererCtx.watch()])
console.log('[watch] watching for changes...')

// Get electron binary path via require('electron')
const electronBin = require('electron')

const proc = spawn(String(electronBin), ['.', '--dev'], {
  stdio: 'inherit',
  cwd: root,
})

proc.on('close', () => {
  mainCtx.dispose()
  preloadCtx.dispose()
  rendererCtx.dispose()
  process.exit(0)
})
