const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mascot', {
  setCapture: (capture) => ipcRenderer.send('mascot:set-capture', capture),
  dragStart: () => ipcRenderer.send('mascot:drag-start'),
  dragEnd: () => ipcRenderer.send('mascot:drag-end'),
  clicked: () => ipcRenderer.send('mascot:clicked'),
});
