const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  onNotificationClick: (callback) => ipcRenderer.on("notification-clicked", (_event, value) => callback(value)),
  focusApp: () => ipcRenderer.send("focus-window")
});