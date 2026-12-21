// IronLog desktop app (Electron). Loads the same app files as the website, from inside the app.
// Privacy: all data stays on this computer (in the app's local storage folder). Every network
// request is blocked, and the only permission ever granted is the camera, for the profile photo.
const { app, BrowserWindow, session, shell, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const WWW = path.join(__dirname, 'www');
const WWW_URL = pathToFileURL(WWW + path.sep).href;

if (!app.requestSingleInstanceLock()) app.quit();

function createWindow() {
  const win = new BrowserWindow({
    width: 480, height: 900, minWidth: 360, minHeight: 560,
    title: 'IronLog', backgroundColor: '#0d1117', autoHideMenuBar: true,
    icon: path.join(WWW, 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  win.loadFile(path.join(WWW, 'index.html'));
  // Links to the outside world (e.g. the website) open in the normal browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(WWW_URL)) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  return win;
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ses = session.defaultSession;
  // Only the camera (for the profile photo) may be used; everything else is refused.
  ses.setPermissionRequestHandler((_wc, permission, cb, details) => cb(permission === 'media' && (details.mediaTypes || []).every(t => t === 'video')));
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'media');
  // Block every request that is not one of the app's own files: nothing can leave the device.
  ses.webRequest.onBeforeRequest((details, cb) => {
    const ok = details.url.startsWith(WWW_URL) || details.url.startsWith('data:') || details.url.startsWith('blob:') || details.url.startsWith('devtools:');
    cb({ cancel: !ok });
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('second-instance', () => { const [w] = BrowserWindow.getAllWindows(); if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
