const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  checkModelExists: (filename) => ipcRenderer.invoke('check-model-exists', filename),
  downloadModel: (url, filename) => ipcRenderer.send('download-model', { url, filename }),
  onDownloadProgress: (callback) => {
    const subscription = (_event, progress) => callback(progress);
    ipcRenderer.on('download-progress', subscription);
    return () => ipcRenderer.off('download-progress', subscription);
  },
  onDownloadComplete: (callback) => {
    const subscription = () => callback();
    ipcRenderer.on('download-complete', subscription);
    return () => ipcRenderer.off('download-complete', subscription);
  },
  onDownloadError: (callback) => {
    const subscription = (_event, error) => callback(error);
    ipcRenderer.on('download-error', subscription);
    return () => ipcRenderer.off('download-error', subscription);
  },
  generate: (prompt, filename) => ipcRenderer.send('generate-llm', { prompt, filename }),
  onToken: (callback) => {
    const subscription = (_event, token) => callback(token);
    ipcRenderer.on('llm-token', subscription);
    return () => ipcRenderer.off('llm-token', subscription);
  },
  onComplete: (callback) => {
    const subscription = () => callback();
    ipcRenderer.on('llm-complete', subscription);
    return () => ipcRenderer.off('llm-complete', subscription);
  },
  onError: (callback) => {
    const subscription = (_event, error) => callback(error);
    ipcRenderer.on('llm-error', subscription);
    return () => ipcRenderer.off('llm-error', subscription);
  },
  stopLLM: () => ipcRenderer.send('stop-llm'),
});
