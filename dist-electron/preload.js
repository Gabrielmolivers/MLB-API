"use strict";
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('meliAPI', {
    setCredentials: (creds) => ipcRenderer.invoke('set-credentials', creds),
    saveConfig: (config) => ipcRenderer.invoke('set-config', config),
    getConfig: () => ipcRenderer.invoke('get-config'),
    authUrl: () => ipcRenderer.invoke('auth-url'),
    authExchange: (code) => ipcRenderer.invoke('auth-exchange', code),
    authRefresh: (refreshToken) => ipcRenderer.invoke('auth-refresh', refreshToken),
    getTokens: () => ipcRenderer.invoke('get-tokens'),
    getMe: () => ipcRenderer.invoke('get-me'),
    createItem: (body) => ipcRenderer.invoke('create-item', body),
    updateItem: (itemId, body) => ipcRenderer.invoke('update-item', itemId, body),
    getOrders: (filters) => ipcRenderer.invoke('get-orders', filters),
    getFulfillmentStock: (input) => ipcRenderer.invoke('get-fulfillment-stock', input),
    searchItems: (q, siteId) => ipcRenderer.invoke('search-items', q, siteId),
    itemPrices: (itemId) => ipcRenderer.invoke('item-prices', itemId),
    searchLocalProduct: (term) => ipcRenderer.invoke('fb-search-product', term),
    pickImages: () => ipcRenderer.invoke('pick-images'),
    uploadImage: (filePath) => ipcRenderer.invoke('upload-image', filePath),
    setItemDescription: (itemId, text) => ipcRenderer.invoke('set-item-description', itemId, text),
    listSellerItems: (siteId) => ipcRenderer.invoke('list-seller-items', siteId),
    searchCategories: (siteId, q) => ipcRenderer.invoke('search-categories', siteId, q),
    getProductCodbar: (procod) => ipcRenderer.invoke('get-product-codbar', procod),
});
// Ensure preload loaded successfully
console.log('[preload.js] Preload script loaded successfully, meliAPI exposed');
