import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('larkApi', {
  openLark: () => ipcRenderer.invoke('dialog:openLark') as Promise<{ filePath: string; content: string } | null>,
  readLark: (filePath: string) =>
    ipcRenderer.invoke('fs:readLark', filePath) as Promise<{ filePath: string; content: string } | null>,
  saveLark: (content: string, filePath?: string) =>
    ipcRenderer.invoke('dialog:saveLark', { content, filePath }) as Promise<{ filePath: string } | null>,
  saveJson: (content: string, defaultName: string) =>
    ipcRenderer.invoke('dialog:saveJson', { content, defaultName }) as Promise<{ filePath: string } | null>,
  saveGif: (buffer: ArrayBuffer, defaultName: string) =>
    ipcRenderer.invoke('dialog:saveGif', { buffer, defaultName }) as Promise<{ filePath: string } | null>,
  openGif: () =>
    ipcRenderer.invoke('dialog:openGif') as Promise<{
      filePath: string;
      buffer: ArrayBuffer;
      name: string;
    } | null>,
  saveVideo: (buffer: ArrayBuffer, defaultName: string) =>
    ipcRenderer.invoke('dialog:saveVideo', { buffer, defaultName }) as Promise<{ filePath: string } | null>,
});
