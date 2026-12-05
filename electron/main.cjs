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
  lastStatus = data; // guardamos el último estado
  if (win && !win.isDestroyed()) win.webContents.send("update-status", data);
}

function setupAutoUpdate() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("update-available", (i) =>
    sendStatus({ state: "downloading", version: i.version }),
  );
  autoUpdater.on("download-progress", (p) =>
    sendStatus({ state: "downloading", percent: Math.round(p.percent) }),
  );
  autoUpdater.on("update-downloaded", (i) =>
    sendStatus({ state: "ready", version: i.version }),
  );
  autoUpdater.on("error", (e) => console.error("Updater:", e.message));

  const check = () =>
    autoUpdater
      .checkForUpdates()
      .catch((e) => console.error("Updater:", e.message));

  // Buscar recién cuando la ventana terminó de cargar
  win.webContents.once("did-finish-load", check);
  setInterval(check, 60 * 60 * 1000);
}

ipcMain.on("install-update", () => autoUpdater.quitAndInstall());
ipcMain.handle("get-version", () => app.getVersion());
app.on("window-all-closed", () => app.quit());
ipcMain.handle('get-update-status', () => lastStatus);