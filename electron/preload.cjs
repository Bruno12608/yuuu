const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kinoDesktop', {
  isDesktop: true,
  openTvView: (url, options) => ipcRenderer.invoke('kino:open-tv', url, options),
  openTvAppWindow: (url) => ipcRenderer.invoke('kino:open-tv-app', url),
  closeTvView: () => ipcRenderer.invoke('kino:close-tv'),
  goBack: () => ipcRenderer.invoke('kino:tv-back'),
  goForward: () => ipcRenderer.invoke('kino:tv-forward'),
  reload: () => ipcRenderer.invoke('kino:tv-reload'),
  toggleTheaterMode: () => ipcRenderer.invoke('kino:tv-toggle-theater'),
  toggleMute: () => ipcRenderer.invoke('kino:tv-toggle-mute'),
  toggleAdBlock: () => ipcRenderer.invoke('kino:tv-toggle-adblock'),
  toggleFullscreen: () => ipcRenderer.invoke('kino:toggle-fullscreen'),
  onTvState: (callback) => {
    const handler = (_event, state) => callback(state);
    ipcRenderer.on('kino:tv-state', handler);
    return () => ipcRenderer.removeListener('kino:tv-state', handler);
  },
});
