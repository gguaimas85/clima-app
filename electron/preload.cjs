const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  onUpdateStatus: (callback) => {
    const handler = (_event, data) => callback(data);

    ipcRenderer.on("update-status", handler);

    return () => ipcRenderer.removeListener("update-status", handler);
  },
  installUpdate: () => ipcRenderer.send("install-update"),
  getVersion: () => ipcRenderer.invoke("get-version"),
  getUpdateStatus: () => ipcRenderer.invoke("get-update-status"),
});
