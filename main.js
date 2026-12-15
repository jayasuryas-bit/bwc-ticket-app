// BWC IT Ticket Tools - Windows app.
// It simply opens the live website, so every website update reaches this app automatically.
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path');

const SITE = 'https://bwcticket.web.app/';
let win = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      width: 1366,
      height: 800,
      minWidth: 900,
      minHeight: 600,
      title: 'BWC IT Ticket Tools',
      icon: path.join(__dirname, 'icon.png'),
      autoHideMenuBar: true,
      backgroundColor: '#f7f3eb',
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    win.maximize();
    win.loadURL(SITE);

    // Links to other websites open in the normal browser; BWC pages stay in this window.
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith(SITE)) return { action: 'allow' };
      if (/^(https?:|mailto:|tel:|whatsapp:)/i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith(SITE) && !url.startsWith('file:')) {
        e.preventDefault();
        if (/^https?:/i.test(url)) shell.openExternal(url);
      }
    });

    // No internet: show a friendly page with a Retry button.
    win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
      if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'));
    });

    // Excel downloads: ask where to save (Electron default) and open the folder afterwards.
    win.webContents.session.on('will-download', (ev, item) => {
      item.once('done', (e, state) => {
        if (state === 'completed') shell.showItemInFolder(item.getSavePath());
      });
    });

    win.on('closed', () => { win = null; });
  });

  app.on('window-all-closed', () => app.quit());
}
