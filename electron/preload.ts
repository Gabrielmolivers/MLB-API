const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('meliAPI', {
  setCredentials: (creds: any) => ipcRenderer.invoke('set-credentials', creds),
  saveConfig: (config: any) => ipcRenderer.invoke('set-config', config),
  getConfig: () => ipcRenderer.invoke('get-config'),
  authUrl: () => ipcRenderer.invoke('auth-url'),
  authExchange: (code: string) => ipcRenderer.invoke('auth-exchange', code),
  authRefresh: (refreshToken?: string) => ipcRenderer.invoke('auth-refresh', refreshToken),
  getTokens: () => ipcRenderer.invoke('get-tokens'),
  getMe: () => ipcRenderer.invoke('get-me'),
  createItem: (body: any) => ipcRenderer.invoke('create-item', body),
  updateItem: (itemId: string, body: any) =>
    ipcRenderer.invoke('update-item', itemId, body),
  getOrders: (filters: any) => ipcRenderer.invoke('get-orders', filters),
  getFulfillmentStock: (input: any) => ipcRenderer.invoke('get-fulfillment-stock', input),
  searchItems: (q: string, siteId: string) =>
    ipcRenderer.invoke('search-items', q, siteId),
  itemPrices: (itemId: string) => ipcRenderer.invoke('item-prices', itemId),
  searchLocalProduct: (term: string) => ipcRenderer.invoke('fb-search-product', term),
  pickImages: () => ipcRenderer.invoke('pick-images'),
  uploadImage: (filePath: string) => ipcRenderer.invoke('upload-image', filePath),
  setItemDescription: (itemId: string, text: string) => ipcRenderer.invoke('set-item-description', itemId, text),
  listSellerItems: (siteId: string) => ipcRenderer.invoke('list-seller-items', siteId),
  searchCategories: (siteId: string, q: string) => ipcRenderer.invoke('search-categories', siteId, q),
  getProductCodbar: (procod: string) => ipcRenderer.invoke('get-product-codbar', procod),
});

// Ensure preload loaded successfully
console.log('[preload.js] Preload script loaded successfully, meliAPI exposed');
