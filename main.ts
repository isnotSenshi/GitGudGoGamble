import { app, BrowserWindow, Menu, ipcMain } from 'electron'
import path from 'path'
import fs from 'fs'
import { execFile, spawn } from 'child_process'
import { initStore, getState, setState, onStateChange, newShoe, getShoeList, switchShoe, deleteShoe, reloadStore, getKellySystem, setKellySystem, resetShoes, initSession, getSessionConfig } from './src/db/store'
import type { App_State, SessionConfig } from './src/db/types'

let win: BrowserWindow
let liveChild: ReturnType<typeof spawn> | null = null
let liveQueuePaused = false
let liveRestartQueue: (() => void) | null = null

function createWindow(): void {
  win = new BrowserWindow({
    width: 1500,
    height: 1000,
    resizable: false,
    icon: path.join(__dirname, 'renderer', 'images', 'logo.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'GitGudGoGambling',
  })

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'))

  win.webContents.on('did-finish-load', () => {
    win.webContents.send('state-update', getState())
  })

  win.webContents.on('before-input-event', (_, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') {
      if (win.webContents.isDevToolsOpened()) {
        win.webContents.closeDevTools()
      } else {
        win.webContents.openDevTools()
      }
    }
  })
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)

  initStore(app.getAppPath())

  onStateChange((newState) => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('state-update', newState)
    }
  })

  ipcMain.handle('set-state', (_event, patch: Partial<App_State>) => {
    setState(patch)
  })

  ipcMain.handle('get-state', () => getState())
  ipcMain.handle('new-shoe', () => newShoe())
  ipcMain.handle('get-shoe-list', () => getShoeList())
  ipcMain.handle('switch-shoe', (_, key: string) => switchShoe(key))
  ipcMain.handle('delete-shoe', (_, key: string) => deleteShoe(key))
  ipcMain.handle('reset-shoes', () => resetShoes())
  ipcMain.handle('pause-live', () => {
    liveQueuePaused = true
  })

  ipcMain.handle('resume-live', () => {
    liveQueuePaused = false
    if (liveRestartQueue) liveRestartQueue()
  })

  ipcMain.handle('stop-live', () => {
    liveQueuePaused = false
    liveRestartQueue = null
    if (liveChild) { liveChild.kill(); liveChild = null }
  })

  ipcMain.handle('simulate-live', () => {
    liveQueuePaused = false
    const scriptPath = path.join(app.getAppPath(), 'scripts', 'simulate_live.js')
    return new Promise<void>((resolve, reject) => {
      const child = spawn('node', [scriptPath], { cwd: app.getAppPath() })
      liveChild = child
      let buffer = ''
      const DELAY = 80
      const queue: string[] = []
      let processing = false

      function processNext() {
        if (queue.length === 0) { processing = false; return }
        if (liveQueuePaused) { processing = false; return }
        processing = true
        const line = queue.shift()!
        try {
          const state = JSON.parse(line)
          if (win && !win.isDestroyed()) win.webContents.send('state-update', state)
        } catch {}
        setTimeout(processNext, DELAY)
      }
      liveRestartQueue = processNext

      child.stdout.on('data', (chunk: Buffer) => {
        buffer += chunk.toString()
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          const t = line.trim()
          if (t.startsWith('{')) {
            queue.push(t)
            if (!processing) processNext()
          }
        }
      })

      child.on('close', () => {
        liveChild = null
        const wait = () => {
          if (!processing && queue.length === 0) {
            liveRestartQueue = null
            reloadStore()
            resolve()
          } else setTimeout(wait, 50)
        }
        wait()
      })

      child.on('error', (err: Error) => reject(err.message))
    })
  })

  ipcMain.handle('get-kelly', () => getKellySystem())
  ipcMain.handle('set-kelly', (_, system: string) => setKellySystem(system as 'quarter' | 'half' | 'full'))
  ipcMain.handle('init-session', (_, config: SessionConfig) => initSession(config))
  ipcMain.handle('get-session-config', () => getSessionConfig())
  ipcMain.handle('simulate-shoe', () => {
    const scriptPath = path.join(app.getAppPath(), 'scripts', 'simulate_shoe.js')
    return new Promise<void>((resolve, reject) => {
      execFile('node', [scriptPath], { cwd: app.getAppPath() }, (err) => {
        if (err) { reject(err.message); return }
        reloadStore()
        resolve()
      })
    })
  })

  if (process.argv.includes('--dev')) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('electron-reload')(__dirname, {
      electron: process.execPath,
      hardResetMethod: 'exit',
      ignored: /data\.json/,
    })
  }

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
