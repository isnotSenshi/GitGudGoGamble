import { build } from 'esbuild'
import { copyFileSync, mkdirSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

mkdirSync(join(root, 'dist', 'renderer', 'images'), { recursive: true })

await Promise.all([
  build({
    entryPoints: [join(root, 'main.ts')],
    bundle: true,
    platform: 'node',
    external: ['electron', 'electron-reload'],
    outfile: join(root, 'dist', 'main.js'),
  }),
  build({
    entryPoints: [join(root, 'preload.ts')],
    bundle: true,
    platform: 'node',
    external: ['electron'],
    outfile: join(root, 'dist', 'preload.js'),
  }),
  build({
    entryPoints: [join(root, 'src', 'renderer', 'index.tsx')],
    bundle: true,
    outfile: join(root, 'dist', 'renderer', 'bundle.js'),
  }),
])

copyFileSync(join(root, 'src', 'renderer', 'index.html'), join(root, 'dist', 'renderer', 'index.html'))
copyFileSync(join(root, 'src', 'renderer', 'styles.css'), join(root, 'dist', 'renderer', 'styles.css'))

const imagesDir = join(root, 'src', 'assets', 'images')
for (const file of readdirSync(imagesDir)) {
  copyFileSync(join(imagesDir, file), join(root, 'dist', 'renderer', 'images', file))
}

console.log('[build] done')
