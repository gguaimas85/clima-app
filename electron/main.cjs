const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const { autoUpdater } = require("electron-updater");
const isDev = !app.isPackaged;
let win;

if (!app.requestSingleInstanceLock()) {
  app.quit(); // ya hay una instancia abierta
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    createWindow();
    if (!isDev) setupAutoUpdate();
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 480,
    height: 780,
    minWidth: 380,
    minHeight: 600,
    autoHideMenuBar: true,
    backgroundColor: "#0f172a",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) win.loadURL("http://127.0.0.1:5173");
  else win.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

function sendStatus(data) {
  if (win && !win.isDestroyed()) win.webContents.send("update-status", data);
}

function setupAutoUpdate() {
  if (!app.isPackaged) return; // en desarrollo no hay updates

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("update-available", (i) =>
    sendStatus({ state: "downloading", version: i.version }),
  );

  autoUpdater.on("download-progress", (p) =>
    sendStatus({ state: "downloading", percent: Math.round(p.percent) }),
  );

  autoUpdater.on("update-downloaded", (i) => {
    sendStatus({ state: "ready", version: i.version });
    // Instalar y reabrir sola (2 s para que el usuario vea el aviso)
    setTimeout(() => autoUpdater.quitAndInstall(false, true), 2000);
  });

  autoUpdater.on("error", (e) => console.error("Updater:", e.message));

  // Una sola revisión, al abrir la app
  autoUpdater.checkForUpdates().catch(() => {});
}

ipcMain.handle("get-version", () => app.getVersion());
app.on("window-all-closed", () => app.quit());