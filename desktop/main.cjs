'use strict';
const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

app.setName('Student Profile System');
const dataDirectory = path.join(app.getPath('appData'), 'Student Profile System');
fs.mkdirSync(dataDirectory, { recursive: true, mode: 0o700 });
app.setPath('userData', dataDirectory);
const rendererFile = path.join(__dirname, 'renderer', 'index.html');
const rendererURL = pathToFileURL(rendererFile).href;
let mainWindow = null;
let database = null;
function isAppURL(url) { return typeof url === 'string' && url.split('#')[0] === rendererURL; }
function showError(error) {
  dialog.showErrorBox('Student Profile System', String(error?.message || error));
}
function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) { mainWindow.show(); mainWindow.focus(); return; }
  const win = new BrowserWindow({
    width: 1440, height: 950, minWidth: 800, minHeight: 600, show: false,
    title: 'Student Profile System', backgroundColor: '#f1f5f9',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true,
      nodeIntegration: false, sandbox: true, webSecurity: true, spellcheck: false }
  });
  mainWindow = win;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (!isAppURL(event.url || url)) event.preventDefault(); });
  win.webContents.on('will-attach-webview', event => event.preventDefault());
  win.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  win.webContents.session.setPermissionCheckHandler(() => false);
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { if (mainWindow === win) mainWindow = null; });
  win.loadFile(rendererFile).catch(showError);
}
function navigate(direction) {
  const history = mainWindow?.webContents.navigationHistory;
  if (direction === 'back' && history?.canGoBack()) history.goBack();
  if (direction === 'forward' && history?.canGoForward()) history.goForward();
}
function installMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { role: 'appMenu' },
    { label: 'File', submenu: [
      { label: 'Show Data Folder', click: () => shell.openPath(app.getPath('userData')).then(error => { if (error) showError(error); }).catch(showError) },
      { type: 'separator' }, { role: 'close' }
    ] },
    { role: 'editMenu' },
    { label: 'Navigate', submenu: [
      { label: 'Back', accelerator: 'CommandOrControl+[', click: () => navigate('back') },
      { label: 'Forward', accelerator: 'CommandOrControl+]', click: () => navigate('forward') },
      { type: 'separator' }, { role: 'reload' }
    ] },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' }
  ]));
}
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (mainWindow?.isMinimized()) mainWindow.restore(); createWindow(); });
  app.whenReady().then(() => {
    if (!fs.existsSync(rendererFile)) throw new Error('The renderer has not been built. Run Build macOS DMG.command first.');
    const { createDatabase } = require('./database.cjs');
    database = createDatabase(path.join(app.getPath('userData'), 'students.sqlite'));
    ipcMain.handle('student-profile:database', (event, operation, payload) => {
      if (!mainWindow || event.sender !== mainWindow.webContents || !event.senderFrame || event.senderFrame.frameTreeNodeId !== event.sender.mainFrame.frameTreeNodeId || !isAppURL(event.senderFrame.url)) throw new Error('Untrusted renderer.');
      return database.invoke(operation, payload);
    });
    installMenu();
    createWindow();
    app.on('activate', createWindow);
  }).catch(error => { showError(error); app.quit(); });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('will-quit', () => { if (database) { database.close(); database = null; } });
}
