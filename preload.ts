import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron'

contextBridge.exposeInMainWorld('api', {
  send: (channel: string, data: unknown): void => {
    ipcRenderer.send(channel, data)
  },
  invoke: (channel: string, data: unknown): Promise<unknown> => {
    return ipcRenderer.invoke(channel, data)
  },
  on: (channel: string, callback: (...args: unknown[]) => void): void => {
    ipcRenderer.on(channel, (_event: IpcRendererEvent, ...args: unknown[]) =>
      callback(...args)
    )
  },
  off: (channel: string, callback: (...args: unknown[]) => void): void => {
    ipcRenderer.off(channel, callback as (...args: unknown[]) => void)
  },
})
