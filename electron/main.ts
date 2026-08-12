import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#1a1a1e',
    title: 'Lark 表情编辑器',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      devTools: false,
    },
  });

  win.setMenuBarVisibility(false);

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
    win.focus();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    // 仅 npm run dev 时使用；不自动打开开发者工具
    void win.loadURL(devUrl);
  } else {
    void win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('dialog:openLark', async () => {
  const result = await dialog.showOpenDialog({
    title: '打开 Lark 工程',
    filters: [{ name: 'Lark 工程', extensions: ['lark', 'json'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  const content = fs.readFileSync(filePath, 'utf-8');
  return { filePath, content };
});

/** 按路径直接读取（用于恢复上次工程） */
ipcMain.handle('fs:readLark', async (_e, filePath: string) => {
  if (!filePath || typeof filePath !== 'string') return null;
  try {
    if (!fs.existsSync(filePath)) return null;
    return { filePath, content: fs.readFileSync(filePath, 'utf-8') };
  } catch {
    return null;
  }
});

ipcMain.handle('dialog:saveLark', async (_e, payload: { content: string; filePath?: string }) => {
  let filePath = payload.filePath;
  if (!filePath) {
    const result = await dialog.showSaveDialog({
      title: '保存 Lark 工程',
      filters: [{ name: 'Lark 工程', extensions: ['lark'] }],
      defaultPath: 'scene.lark',
    });
    if (result.canceled || !result.filePath) return null;
    filePath = result.filePath.endsWith('.lark') ? result.filePath : `${result.filePath}.lark`;
  }
  fs.writeFileSync(filePath, payload.content, 'utf-8');
  return { filePath };
});

ipcMain.handle('dialog:saveJson', async (_e, payload: { content: string; defaultName: string }) => {
  const result = await dialog.showSaveDialog({
    title: '导出模板',
    filters: [{ name: 'JSON 模板', extensions: ['json'] }],
    defaultPath: payload.defaultName || 'template.json',
  });
  if (result.canceled || !result.filePath) return null;
  const filePath = result.filePath.endsWith('.json') ? result.filePath : `${result.filePath}.json`;
  fs.writeFileSync(filePath, payload.content, 'utf-8');
  return { filePath };
});

ipcMain.handle('dialog:saveGif', async (_e, payload: { buffer: ArrayBuffer; defaultName: string }) => {
  const result = await dialog.showSaveDialog({
    title: '导出 GIF',
    filters: [{ name: 'GIF 图片', extensions: ['gif'] }],
    defaultPath: payload.defaultName || 'emotion.gif',
  });
  if (result.canceled || !result.filePath) return null;
  const filePath = result.filePath.endsWith('.gif') ? result.filePath : `${result.filePath}.gif`;
  const data = Buffer.from(new Uint8Array(payload.buffer));
  fs.writeFileSync(filePath, data);
  return { filePath };
});

ipcMain.handle('dialog:openGif', async () => {
  const result = await dialog.showOpenDialog({
    title: '选择 GIF',
    filters: [{ name: 'GIF 图片', extensions: ['gif'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  const buffer = fs.readFileSync(filePath);
  return {
    filePath,
    buffer: buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength),
    name: path.basename(filePath),
  };
});

ipcMain.handle('dialog:saveVideo', async (_e, payload: { buffer: ArrayBuffer; defaultName: string }) => {
  const result = await dialog.showSaveDialog({
    title: '保存视频',
    filters: [{ name: 'WebM 视频', extensions: ['webm'] }],
    defaultPath: payload.defaultName || 'emotion.webm',
  });
  if (result.canceled || !result.filePath) return null;
  const filePath = result.filePath.endsWith('.webm') ? result.filePath : `${result.filePath}.webm`;
  const data = Buffer.from(new Uint8Array(payload.buffer));
  fs.writeFileSync(filePath, data);
  return { filePath };
});
