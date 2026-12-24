const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mascot', {
  setCapture: (capture) => ipcRenderer.send('mascot:set-capture', capture),
  dragStart: () => ipcRenderer.send('mascot:drag-start'),
  dragEnd: () => ipcRenderer.send('mascot:drag-end'),
  clicked: () => ipcRenderer.send('mascot:clicked'),
  // Walk state from main: { state: 'walk' | 'idle' | 'sit' | 'turn' | 'spray', dir: 1 | -1 }
  onState: (callback) => ipcRenderer.on('mascot:state', (_event, s) => callback(s)),
});
