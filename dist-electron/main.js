import { app, BrowserWindow, ipcMain, Menu, dialog, Tray } from 'electron';
import * as path from 'path';
import axios from 'axios';
import * as fs from 'fs';
import * as dotenv from 'dotenv';
import FormData from 'form-data';
import express from 'express';
import cors from 'cors';
// @ts-ignore - using CJS driver without bundled types
import firebird from 'node-firebird';
import { fileURLToPath } from 'url';
// ESM compatibility for __dirname / __filename
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config();
const isDev = !app.isPackaged;
const BASE_URL = 'https://api.mercadolibre.com';
let mainWindow = null;
let tray = null;
let isQuitting = false;
// HTTP REST Server (para integração com Delphi)
const httpApp = express();
const HTTP_PORT = 5555;
let httpServer = null;
// Store tokens in memory/file
const tokenFile = path.join(app.getPath('userData'), 'tokens.json');
let cachedTokens = null;
// Persisted app configuration (ML + Firebird)
const configFile = path.join(app.getPath('userData'), 'config.json');
function loadConfig() {
    try {
        if (fs.existsSync(configFile)) {
            const parsed = JSON.parse(fs.readFileSync(configFile, 'utf8'));
            console.log('[loadConfig] Config carregada de:', configFile);
            console.log('[loadConfig] Content:', JSON.stringify(parsed, null, 2));
            return parsed;
        }
    }
    catch (err) {
        console.error('[loadConfig] Erro ao ler config:', err);
    }
    console.log('[loadConfig] Usando configuração padrão');
    return {
        siteId: 'MLB',
        dbUser: 'SYSDBA',
        dbPassword: 'masterkey',
    };
}
function saveConfig(config) {
    try {
        console.log('[saveConfig] Salvando config em:', configFile);
        console.log('[saveConfig] Conteúdo:', JSON.stringify(config, null, 2));
        fs.writeFileSync(configFile, JSON.stringify(config, null, 2), 'utf8');
        console.log('[saveConfig] Config salva com sucesso!');
    }
    catch (err) {
        console.error('[saveConfig] ERRO ao salvar:', err.message, err.stack);
        throw err;
    }
}
let appConfig = loadConfig();
// Firebird connection pool
let fbPool = null;
function applyCredentialsFromConfig() {
    console.log('[applyCredentialsFromConfig] Aplicando credenciais de appConfig...');
    process.env.ML_APP_ID = appConfig.appId || process.env.ML_APP_ID;
    process.env.ML_APP_SECRET = appConfig.appSecret || process.env.ML_APP_SECRET;
    process.env.ML_REDIRECT_URI = appConfig.redirectUri || process.env.ML_REDIRECT_URI;
    process.env.ML_SITE_ID = appConfig.siteId || process.env.ML_SITE_ID || 'MLB';
    console.log('[applyCredentialsFromConfig] ML_APP_ID:', process.env.ML_APP_ID);
    console.log('[applyCredentialsFromConfig] ML_SITE_ID:', process.env.ML_SITE_ID);
    console.log('[applyCredentialsFromConfig] ML_REDIRECT_URI:', process.env.ML_REDIRECT_URI);
    console.log('[applyCredentialsFromConfig] DB_PATH:', appConfig.dbPath);
}
applyCredentialsFromConfig();
function getFirebirdPool() {
    const dbPath = appConfig.dbPath;
    if (!dbPath) {
        throw new Error('Caminho do banco Firebird não configurado');
    }
    if (fbPool)
        return fbPool;
    fbPool = firebird.pool(5, {
        database: dbPath,
        user: appConfig.dbUser || 'SYSDBA',
        password: appConfig.dbPassword || 'masterkey',
        lowercase_keys: true,
        pageSize: 4096,
        charset: 'UTF8',
    });
    return fbPool;
}
function loadTokens() {
    try {
        if (fs.existsSync(tokenFile)) {
            return JSON.parse(fs.readFileSync(tokenFile, 'utf8'));
        }
    }
    catch { }
    return null;
}
function saveTokens(tokens) {
    fs.writeFileSync(tokenFile, JSON.stringify(tokens, null, 2), 'utf8');
    cachedTokens = tokens;
}
function ensureTokenWatchdog() {
    // Load tokens on startup
    cachedTokens = loadTokens();
    const check = async () => {
        try {
            await getValidAccessToken();
        }
        catch (e) {
            // Silent; user may not be authenticated yet
        }
    };
    // Immediately check and then schedule periodic checks
    check();
    setInterval(check, 30000);
}
function createWindow() {
    console.log('[createWindow] Iniciando criação da janela...');
    console.log('[isDev]:', isDev);
    const startUrl = isDev
        ? 'http://localhost:5173'
        : `file://${path.join(__dirname, '../web-dist/index.html')}`;
    console.log('[createWindow] URL a carregar:', startUrl);
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });
    mainWindow.loadURL(startUrl);
    if (isDev) {
        mainWindow.webContents.openDevTools();
    }
    // Mostrar janela imediatamente (não escondida)
    mainWindow.show();
    mainWindow.focus();
    mainWindow.on('closed', () => {
        mainWindow = null;
    });
    // Minimize to system tray
    mainWindow.on('minimize', (event) => {
        event.preventDefault();
        mainWindow?.hide();
    });
    mainWindow.on('show', () => {
        mainWindow?.focus();
    });
    // Hide on close to keep running in background
    mainWindow.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            mainWindow?.hide();
        }
    });
    console.log('[createWindow] Janela criada com sucesso');
}
function toggleWindow() {
    if (mainWindow) {
        if (mainWindow.isVisible()) {
            mainWindow.hide();
        }
        else {
            mainWindow.show();
            mainWindow.focus();
        }
    }
}
// IPC: Pick images from disk
ipcMain.handle('get-config', async () => {
    return appConfig;
});
ipcMain.handle('set-config', async (event, cfg) => {
    try {
        console.log('[set-config] Recebi configuração:', JSON.stringify(cfg, null, 2));
        appConfig = {
            ...appConfig,
            ...cfg,
        };
        console.log('[set-config] appConfig mesclado:', JSON.stringify(appConfig, null, 2));
        applyCredentialsFromConfig();
        console.log('[set-config] Credenciais aplicadas aos env vars');
        console.log('[set-config] process.env.ML_APP_ID:', process.env.ML_APP_ID);
        console.log('[set-config] process.env.ML_APP_SECRET:', process.env.ML_APP_SECRET ? '***' : undefined);
        console.log('[set-config] process.env.ML_REDIRECT_URI:', process.env.ML_REDIRECT_URI);
        saveConfig(appConfig);
        console.log('[set-config] Configuração salva em:', configFile);
        fbPool = null; // reset pool if db path changed
        console.log('[set-config] Retornando sucesso');
        return { success: true };
    }
    catch (err) {
        console.error('[set-config] ERRO:', err.message, err.stack);
        throw err;
    }
});
// Backwards compatibility
ipcMain.handle('set-credentials', async (event, creds) => {
    try {
        console.log('[set-credentials] Recebi credenciais:', JSON.stringify(creds, null, 2));
        appConfig = { ...appConfig, ...creds };
        applyCredentialsFromConfig();
        saveConfig(appConfig);
        console.log('[set-credentials] Credenciais salvas com sucesso');
        return { success: true };
    }
    catch (err) {
        console.error('[set-credentials] ERRO:', err.message, err.stack);
        throw err;
    }
});
// IPC: Get auth URL
ipcMain.handle('auth-url', async () => {
    const clientId = process.env.ML_APP_ID;
    const redirectUri = process.env.ML_REDIRECT_URI;
    if (!clientId || !redirectUri)
        throw new Error('Credenciais não configuradas');
    const params = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
    });
    return {
        url: `https://auth.mercadolibre.com/authorization?${params.toString()}`,
    };
});
// IPC: Exchange auth code for tokens
ipcMain.handle('auth-exchange', async (event, code) => {
    const clientId = process.env.ML_APP_ID;
    const clientSecret = process.env.ML_APP_SECRET;
    const redirectUri = process.env.ML_REDIRECT_URI;
    const payload = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
    });
    const { data } = await axios.post('https://api.mercadolibre.com/oauth/token', payload, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const tokens = { ...data, obtained_at: Date.now() };
    saveTokens(tokens);
    return tokens;
});
// IPC: Refresh token explicitly (optionally override stored refresh token)
ipcMain.handle('auth-refresh', async (event, refreshOverride) => {
    let tokens = cachedTokens || loadTokens() || {};
    const refreshToken = refreshOverride || tokens.refresh_token;
    if (!refreshToken)
        throw new Error('Nenhum refresh_token disponível');
    const payload = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: process.env.ML_APP_ID,
        client_secret: process.env.ML_APP_SECRET,
        refresh_token: refreshToken,
    });
    const { data } = await axios.post('https://api.mercadolibre.com/oauth/token', payload, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    tokens = { ...data, obtained_at: Date.now() };
    saveTokens(tokens);
    return tokens;
});
// IPC: Get current tokens for UI
ipcMain.handle('get-tokens', async () => {
    return cachedTokens || loadTokens();
});
// Helper: refresh token if needed
async function getValidAccessToken() {
    let tokens = cachedTokens || loadTokens();
    if (!tokens)
        throw new Error('Não autenticado');
    const now = Date.now();
    const expiresAt = tokens.obtained_at + tokens.expires_in * 1000 - 60000;
    if (now >= expiresAt && tokens.refresh_token) {
        const payload = new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: process.env.ML_APP_ID,
            client_secret: process.env.ML_APP_SECRET,
            refresh_token: tokens.refresh_token,
        });
        const { data } = await axios.post('https://api.mercadolibre.com/oauth/token', payload, { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
        tokens = { ...data, obtained_at: Date.now() };
        saveTokens(tokens);
    }
    return tokens.access_token;
}
// Helper: get current user (seller) info using token
async function getMe() {
    const token = await getValidAccessToken();
    const { data } = await axios.get(`${BASE_URL}/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return data;
}
// IPC: Get seller info (me)
ipcMain.handle('get-me', async () => {
    return await getMe();
});
// IPC: Create item
ipcMain.handle('create-item', async (event, body) => {
    const token = await getValidAccessToken();
    try {
        const { data } = await axios.post(`${BASE_URL}/items`, body, {
            headers: { Authorization: `Bearer ${token}` },
        });
        return data;
    }
    catch (error) {
        // Melhorar logging de erro para mostrar detalhes da API
        const errorDetails = {
            status: error?.response?.status,
            statusText: error?.response?.statusText,
            message: error?.response?.data?.message || error?.message,
            errors: error?.response?.data?.cause || error?.response?.data?.errors,
            fullResponse: error?.response?.data,
        };
        console.error('[create-item] Erro detalhado:', JSON.stringify(errorDetails, null, 2));
        throw new Error(`Erro ${errorDetails.status}: ${errorDetails.message}\n\nDetalhes: ${JSON.stringify(errorDetails.errors || errorDetails.fullResponse, null, 2)}`);
    }
});
// IPC: Update item
ipcMain.handle('update-item', async (event, itemId, body) => {
    const token = await getValidAccessToken();
    const { data } = await axios.put(`${BASE_URL}/items/${encodeURIComponent(itemId)}`, body, { headers: { Authorization: `Bearer ${token}` } });
    return data;
});
// IPC: Get orders
ipcMain.handle('get-orders', async (event, filters) => {
    const token = await getValidAccessToken();
    const params = new URLSearchParams();
    Object.entries(filters || {}).forEach(([k, v]) => {
        if (v != null && v !== '')
            params.append(k, String(v));
    });
    const { data } = await axios.get(`${BASE_URL}/orders/search?${params.toString()}`, { headers: { Authorization: `Bearer ${token}`, 'x-format-new': 'true' } });
    const results = Array.isArray(data?.results) ? data.results : data?.results ?? data;
    return results;
});
// IPC: Get fulfillment stock
ipcMain.handle('get-fulfillment-stock', async (event, input) => {
    const token = await getValidAccessToken();
    const params = new URLSearchParams();
    if (input?.seller_sku)
        params.set('seller_sku', input.seller_sku);
    if (input?.warehouse_id)
        params.set('warehouse_id', input.warehouse_id);
    if (input?.limit)
        params.set('limit', String(input.limit));
    if (input?.offset)
        params.set('offset', String(input.offset));
    try {
        const { data } = await axios.get(`${BASE_URL}/inventory/stock?${params.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        return data?.results ?? data ?? [];
    }
    catch (e) {
        if (e?.response?.status === 404 || e?.response?.status === 400) {
            return [];
        }
        throw e;
    }
});
// IPC: Search items
ipcMain.handle('search-items', async (event, q, siteId) => {
    const params = new URLSearchParams({ q });
    const { data } = await axios.get(`https://api.mercadolibre.com/sites/${encodeURIComponent(siteId)}/search?${params.toString()}`);
    const results = data?.results ?? [];
    return results.map((r) => ({
        id: r.id,
        title: r.title,
        price: r.price,
        currency_id: r.currency_id,
    }));
});
// IPC: Search local Firebird product
ipcMain.handle('fb-search-product', async (event, term) => {
    try {
        console.log('[fb-search-product] Termo de busca:', term);
        const cleanTerm = (term || '').trim();
        // If empty term, return ALL products (with a reasonable limit)
        const isEmptySearch = !cleanTerm;
        const pool = getFirebirdPool();
        const like = isEmptySearch ? '%' : `%${cleanTerm.toUpperCase()}%`;
        console.log('[fb-search-product] Like pattern:', like);
        console.log('[fb-search-product] isEmptySearch:', isEmptySearch);
        const runQuery = (sql, params) => new Promise((resolve, reject) => {
            pool.get((connErr, db) => {
                if (connErr) {
                    console.error('[fb-search-product] Erro ao conectar:', connErr);
                    return reject(connErr);
                }
                console.log('[fb-search-product] Executando query:', sql);
                db.query(sql, params, (err, result) => {
                    db.detach();
                    if (err) {
                        console.error('[fb-search-product] Erro na query:', err);
                        return reject(err);
                    }
                    const rows = Array.isArray(result) ? result : [];
                    console.log('[fb-search-product] Registros encontrados:', rows.length);
                    resolve(rows.map((row) => {
                        // Firebird pode retornar tipos variados; normalizamos para string e number
                        const descrRaw = row.DESCR ?? row.descr ?? '';
                        const procodRaw = row.PROCOD ?? row.procod ?? '';
                        const prvenda = row.PRVENDA ?? row.prvenda ?? 0;
                        const estoque = row.ESTOQUE ?? row.estoque ?? 0;
                        const description = typeof descrRaw === 'string' ? descrRaw.trim() : String(descrRaw ?? '').trim();
                        const code = typeof procodRaw === 'string' ? procodRaw.trim() : String(procodRaw ?? '').trim();
                        console.log(`[fb-search-product] Mapeando: DESCR=${description}, PROCOD=${code}, PRVENDA=${prvenda}, ESTOQUE=${estoque}`);
                        return {
                            description,
                            code,
                            price: Number(prvenda || 0),
                            stock: Number(estoque || 0),
                        };
                    }));
                });
            });
        });
        // If empty search, get ALL products (max 500), otherwise search with limit 20
        const limit = isEmptySearch ? 500 : 20;
        // Query usando SELECT * para obter todos os dados e garantir compatibilidade
        const sql = `SELECT FIRST ${limit} "DESCR", "PROCOD", "PRVENDA", "ESTOQUE" FROM "PRODUTOS" 
                 WHERE (UPPER("DESCR") LIKE ? OR UPPER("PROCOD") LIKE ?) 
                 ORDER BY "DESCR"`;
        try {
            const results = await runQuery(sql, [like, like]);
            console.log('[fb-search-product] Query executada com sucesso:', results.length, 'registros');
            return results;
        }
        catch (err) {
            console.error('[fb-search-product] ERRO na query:', err.message, err.stack);
            throw err;
        }
    }
    catch (err) {
        console.error('[fb-search-product] ERRO final:', err.message, err.stack);
        throw new Error(`Erro ao buscar produto: ${err.message}`);
    }
});
// IPC: Get item prices
ipcMain.handle('item-prices', async (event, itemId) => {
    const token = await getValidAccessToken();
    const { data } = await axios.get(`${BASE_URL}/items/${encodeURIComponent(itemId)}/prices`, { headers: { Authorization: `Bearer ${token}` } });
    return data;
});
// IPC: List all items for current seller
ipcMain.handle('list-seller-items', async (event, siteId) => {
    try {
        const token = await getValidAccessToken();
        const me = await getMe();
        const sellerId = me?.id;
        const site = (siteId || appConfig.siteId || process.env.ML_SITE_ID || 'MLB');
        console.log('[list-seller-items] ===== INICIANDO LISTAGEM =====');
        console.log('[list-seller-items] Buscando itens do vendedor:', { seller_id: sellerId, site });
        // Usa o endpoint: /users/{user_id}/items/search retorna apenas IDs
        // IMPORTANTE: Adiciona parâmetros status, limit e offset
        const params = new URLSearchParams({
            status: 'active',
            limit: '50',
            offset: '0'
        });
        const url = `${BASE_URL}/users/${encodeURIComponent(sellerId)}/items/search?${params.toString()}`;
        const { data: response } = await axios.get(url, {
            headers: { Authorization: `Bearer ${token}` }
        });
        console.log('[list-seller-items] Resposta completa da API:', response);
        // A resposta pode ser { results: [...], paging: {...} } ou array direto
        const itemIds = response?.results || response;
        console.log('[list-seller-items] IDs retornados pela API:', itemIds);
        // itemIds é um array de strings (IDs) ou um array de objetos com id
        const ids = Array.isArray(itemIds) ? itemIds : [];
        console.log('[list-seller-items] Total de IDs:', ids.length);
        // Busca os detalhes de cada item (máximo 20 por vez para não sobrecarregar)
        const allItems = [];
        for (let i = 0; i < Math.min(ids.length, 50); i++) {
            try {
                const itemId = typeof ids[i] === 'string' ? ids[i] : ids[i]?.id;
                if (!itemId)
                    continue;
                console.log(`[list-seller-items] Buscando detalhes do item ${i}: ${itemId}`);
                const { data: itemData } = await axios.get(`${BASE_URL}/items/${encodeURIComponent(itemId)}`, { headers: { Authorization: `Bearer ${token}` } });
                const item = {
                    id: itemData.id || '',
                    title: itemData.title || 'Sem título',
                    price: itemData.price || 0,
                    available_quantity: itemData.available_quantity || 0,
                    status: itemData.status || 'unknown',
                    thumbnail: itemData.thumbnail || '',
                    category_id: itemData.category_id || '',
                    listing_type_id: itemData.listing_type_id || '',
                };
                console.log(`[list-seller-items] Item ${i} carregado:`, item);
                allItems.push(item);
            }
            catch (itemErr) {
                console.error(`[list-seller-items] Erro ao buscar item ${i}:`, itemErr.message);
                // Continua com o próximo item
            }
        }
        console.log('[list-seller-items] Total de itens carregados com sucesso:', allItems.length);
        return { items: allItems, paging: { total: ids.length }, totalCount: ids.length };
    }
    catch (error) {
        const errorDetails = {
            status: error?.response?.status,
            statusText: error?.response?.statusText,
            message: error?.response?.data?.message || error?.message,
            url: error?.config?.url,
            method: error?.config?.method,
            errors: error?.response?.data?.cause || error?.response?.data?.errors,
            fullResponse: error?.response?.data,
        };
        console.error('[list-seller-items] ===== ERRO AO BUSCAR ITENS =====');
        console.error('[list-seller-items] ERRO ao buscar itens:', JSON.stringify(errorDetails, null, 2));
        throw new Error(`Erro ${errorDetails.status} ao listar itens: ${errorDetails.message}\n\nDetalhes: ${JSON.stringify(errorDetails, null, 2)}`);
    }
});
// IPC: Get CODBAR (código de barras) from Firebird PRODAUX table by PROCOD
ipcMain.handle('get-product-codbar', async (event, procod) => {
    try {
        const procodTrimmed = String(procod).trim();
        console.log('[get-product-codbar] ===== INICIANDO BUSCA =====');
        console.log('[get-product-codbar] PROCOD recebido (raw):', procod);
        console.log('[get-product-codbar] PROCOD trimmed:', procodTrimmed);
        console.log('[get-product-codbar] Tipo:', typeof procod);
        console.log('[get-product-codbar] Comprimento:', procodTrimmed.length);
        if (!procodTrimmed || procodTrimmed === '') {
            console.warn('[get-product-codbar] PROCOD vazio ou inválido!');
            return { codbar: '' };
        }
        const pool = getFirebirdPool();
        console.log('[get-product-codbar] Pool obtido, tentando conexão...');
        return new Promise((resolve, reject) => {
            pool.get((err, db) => {
                if (err) {
                    console.error('[get-product-codbar] Erro ao conectar à pool:', err);
                    reject(new Error('Erro ao conectar ao banco de dados: ' + err.message));
                    return;
                }
                console.log('[get-product-codbar] Conexão estabelecida com sucesso');
                // Firebird 2.5 usa FIRST n no início, não LIMIT no final
                const sql = `SELECT FIRST 1 CODBAR FROM PRODAUX WHERE PROCOD = ? ORDER BY LANC`;
                console.log('[get-product-codbar] SQL:', sql);
                console.log('[get-product-codbar] Parâmetro:', procodTrimmed);
                db.query(sql, [procodTrimmed], (err, result) => {
                    console.log('[get-product-codbar] Query retornou - Verificando resultado...');
                    if (err) {
                        console.error('[get-product-codbar] ERRO NA QUERY:', err);
                        db.detach(() => {
                            reject(new Error('Erro ao buscar CODBAR: ' + err.message));
                        });
                        return;
                    }
                    console.log('[get-product-codbar] Query sem erro');
                    console.log('[get-product-codbar] Resultado bruto:', result);
                    console.log('[get-product-codbar] Tipo do resultado:', typeof result);
                    console.log('[get-product-codbar] É array?', Array.isArray(result));
                    console.log('[get-product-codbar] Comprimento:', result?.length);
                    if (result && Array.isArray(result) && result.length > 0) {
                        console.log('[get-product-codbar] ✓ Registro encontrado!');
                        console.log('[get-product-codbar] Primeiro registro:', JSON.stringify(result[0]));
                        const row = result[0];
                        const codbar = (row?.CODBAR || row?.codbar || '').toString().trim();
                        console.log('[get-product-codbar] ✓ CODBAR extraído:', codbar);
                        console.log('[get-product-codbar] Comprimento CODBAR:', codbar.length);
                        db.detach(() => {
                            resolve({ codbar });
                        });
                    }
                    else {
                        console.warn('[get-product-codbar] ✗ Nenhum registro encontrado!');
                        console.warn('[get-product-codbar] Tentando busca alternativa sem LIMIT...');
                        // Busca alternativa - talvez o PROCOD tenha espaços
                        const sqlAlt = `SELECT PROCOD, CODBAR FROM PRODAUX WHERE TRIM(PROCOD) = TRIM(?)`;
                        console.log('[get-product-codbar] SQL alternativa:', sqlAlt);
                        db.query(sqlAlt, [procodTrimmed], (errAlt, resultAlt) => {
                            if (errAlt) {
                                console.error('[get-product-codbar] Erro na query alternativa:', errAlt);
                                db.detach(() => {
                                    resolve({ codbar: '' });
                                });
                            }
                            else {
                                console.log('[get-product-codbar] Resultado alternativa:', resultAlt?.length || 0, 'registros');
                                if (resultAlt && resultAlt.length > 0) {
                                    const codbar = (resultAlt[0]?.CODBAR || resultAlt[0]?.codbar || '').toString().trim();
                                    console.log('[get-product-codbar] ✓ CODBAR encontrado (alternativa):', codbar);
                                    db.detach(() => {
                                        resolve({ codbar });
                                    });
                                }
                                else {
                                    console.warn('[get-product-codbar] ✗ Nenhum resultado em ambas queries');
                                    db.detach(() => {
                                        resolve({ codbar: '' });
                                    });
                                }
                            }
                        });
                    }
                });
            });
        });
    }
    catch (error) {
        console.error('[get-product-codbar] ===== ERRO CRITICAL =====');
        console.error('[get-product-codbar] Mensagem:', error.message);
        console.error('[get-product-codbar] Stack:', error.stack);
        throw error;
    }
});
// IPC: Category predictor using Domain Discovery (Authorization required)
ipcMain.handle('search-categories', async (event, siteId, q) => {
    const token = await getValidAccessToken();
    const site = (siteId || appConfig.siteId || process.env.ML_SITE_ID || 'MLB');
    const params = new URLSearchParams();
    params.set('q', q || '');
    params.set('limit', '3');
    const { data } = await axios.get(`${BASE_URL}/sites/${encodeURIComponent(site)}/domain_discovery/search?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
    const suggestions = Array.isArray(data) ? data : [];
    return suggestions.map((s) => ({
        domain_id: s.domain_id,
        domain_name: s.domain_name,
        category_id: s.category_id,
        category_name: s.category_name,
        attributes: Array.isArray(s.attributes) ? s.attributes : [],
    }));
});
// IPC: Pick images from disk
ipcMain.handle('pick-images', async () => {
    const result = await dialog.showOpenDialog({
        title: 'Selecionar imagens',
        properties: ['openFile', 'multiSelections'],
        filters: [{ name: 'Imagens', extensions: ['jpg', 'jpeg', 'png'] }],
    });
    if (result.canceled)
        return [];
    return result.filePaths || [];
});
// IPC: Upload image to Mercado Livre (returns picture metadata with id)
ipcMain.handle('upload-image', async (event, filePath) => {
    const token = await getValidAccessToken();
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath));
    const { data } = await axios.post(`${BASE_URL}/pictures`, form, {
        headers: {
            Authorization: `Bearer ${token}`,
            ...form.getHeaders(),
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
    });
    return data;
});
// IPC: Set item description (plain text)
ipcMain.handle('set-item-description', async (event, itemId, text) => {
    const token = await getValidAccessToken();
    const { data } = await axios.post(`${BASE_URL}/items/${encodeURIComponent(itemId)}/description`, { plain_text: text || '' }, {
        headers: { Authorization: `Bearer ${token}` },
    });
    return data;
});
/**
 * HTTP REST Server para integração com Delphi
 * Oferece endpoints que Delphi pode chamar via HTTP
 */
function startHttpServer() {
    httpApp.use(express.json());
    httpApp.use(cors());
    // Endpoint: GET / - Health check
    httpApp.get('/', (req, res) => {
        res.json({ status: 'ok', message: 'Mercado Livre API - HTTP Server', port: HTTP_PORT });
    });
    // Endpoint: POST /api/window/show - Mostra a janela do Electron
    httpApp.post('/api/window/show', (req, res) => {
        try {
            if (mainWindow) {
                mainWindow.show();
                mainWindow.focus();
                res.json({ success: true, message: 'Janela aberta com sucesso' });
            }
            else {
                res.status(500).json({ success: false, error: 'Janela não disponível' });
            }
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Endpoint: POST /api/window/hide - Esconde a janela
    httpApp.post('/api/window/hide', (req, res) => {
        try {
            if (mainWindow) {
                mainWindow.hide();
                res.json({ success: true, message: 'Janela minimizada com sucesso' });
            }
            else {
                res.status(500).json({ success: false, error: 'Janela não disponível' });
            }
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Endpoint: GET /api/items/list - Lista itens do Mercado Livre
    httpApp.get('/api/items/list', async (req, res) => {
        try {
            // Chama diretamente a lógica de listagem (sem IPC)
            const token = await getValidAccessToken();
            const me = await getMe();
            const sellerId = me?.id;
            const site = 'MLB';
            console.log('[HTTP /api/items/list] Buscando itens do vendedor:', { seller_id: sellerId, site });
            // Adiciona parâmetros para buscar apenas itens ativos
            const params = new URLSearchParams({
                status: 'active',
                limit: '50',
                offset: '0'
            });
            const url = `${BASE_URL}/users/${encodeURIComponent(sellerId)}/items/search?${params.toString()}`;
            console.log('[HTTP /api/items/list] URL completa:', url);
            const { data: response } = await axios.get(url, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('[HTTP /api/items/list] Resposta da API:', response);
            const itemIds = response?.results || response;
            const ids = Array.isArray(itemIds) ? itemIds : [];
            console.log('[HTTP /api/items/list] Total de IDs:', ids.length);
            const allItems = [];
            for (let i = 0; i < Math.min(ids.length, 50); i++) {
                try {
                    const itemId = typeof ids[i] === 'string' ? ids[i] : ids[i]?.id;
                    if (!itemId)
                        continue;
                    const { data: itemData } = await axios.get(`${BASE_URL}/items/${encodeURIComponent(itemId)}`, { headers: { Authorization: `Bearer ${token}` } });
                    allItems.push({
                        id: itemData.id || '',
                        title: itemData.title || 'Sem título',
                        price: itemData.price || 0,
                        available_quantity: itemData.available_quantity || 0,
                        status: itemData.status || 'unknown',
                        thumbnail: itemData.thumbnail || '',
                    });
                }
                catch (itemErr) {
                    console.error(`[HTTP /api/items/list] Erro ao buscar item ${i}:`, itemErr.message);
                }
            }
            console.log('[HTTP /api/items/list] Total carregado:', allItems.length);
            res.json({ success: true, items: allItems, total: ids.length });
        }
        catch (error) {
            console.error('[HTTP /api/items/list] ERRO:', error.message);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Endpoint: POST /api/items/create - Cria novo item
    httpApp.post('/api/items/create', async (req, res) => {
        try {
            if (!mainWindow) {
                return res.status(500).json({ success: false, error: 'Aplicação não está pronta' });
            }
            const { title, price, quantity, description, category_id, brand, gtin, condition } = req.body;
            if (!title || !price || !quantity || !category_id) {
                return res.status(400).json({
                    success: false,
                    error: 'Campos obrigatórios: title, price, quantity, category_id'
                });
            }
            const result = await mainWindow.webContents.invoke('create-item', {
                title,
                price: parseFloat(price),
                quantity: parseInt(quantity),
                description: description || '',
                category_id,
                brand: brand || '',
                gtin: gtin || '',
                condition: condition || 'new',
            });
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Endpoint: GET /api/config - Retorna configuração atual
    httpApp.get('/api/config', (req, res) => {
        try {
            res.json({
                success: true,
                data: {
                    appId: appConfig.appId ? '***' : undefined,
                    redirectUri: appConfig.redirectUri,
                    siteId: appConfig.siteId,
                    dbPath: appConfig.dbPath ? '***' : undefined,
                    dbUser: appConfig.dbUser ? '***' : undefined,
                }
            });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
    // Inicia servidor HTTP
    httpServer = httpApp.listen(HTTP_PORT, 'localhost', () => {
        console.log(`[HTTP Server] Iniciado em http://localhost:${HTTP_PORT}`);
    });
}
// Enforce single instance and show existing window on second launch
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
    app.quit();
}
else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized())
                mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
        }
    });
    app.on('ready', () => {
        ensureTokenWatchdog();
        createWindow();
        startHttpServer(); // Inicia servidor HTTP para Delphi
        // Create tray icon - deve ser criado APÓS a janela
        setTimeout(() => {
            try {
                // Em produção, ícone está em resources/app.asar.unpacked ou resources/
                // Em dev, está em build/
                let iconPath;
                if (app.isPackaged) {
                    // Produção: tenta resources primeiro
                    iconPath = path.join(process.resourcesPath, 'icon.ico');
                    if (!fs.existsSync(iconPath)) {
                        iconPath = path.join(process.resourcesPath, 'app.asar.unpacked', 'build', 'icon.ico');
                    }
                    if (!fs.existsSync(iconPath)) {
                        iconPath = path.join(process.resourcesPath, 'build', 'icon.ico');
                    }
                }
                else {
                    // Desenvolvimento
                    iconPath = path.join(__dirname, '..', 'build', 'icon.ico');
                }
                console.log('[tray] App empacotado:', app.isPackaged);
                console.log('[tray] Caminho do ícone:', iconPath);
                console.log('[tray] Ícone existe:', fs.existsSync(iconPath));
                console.log('[tray] __dirname:', __dirname);
                console.log('[tray] process.resourcesPath:', process.resourcesPath);
                if (!fs.existsSync(iconPath)) {
                    console.error('[tray] ERRO: Ícone não encontrado em:', iconPath);
                    return;
                }
                tray = new Tray(iconPath);
                const contextMenu = Menu.buildFromTemplate([
                    {
                        label: 'Abrir Interface',
                        click: () => {
                            console.log('[tray] Abrindo interface...');
                            if (mainWindow) {
                                mainWindow.show();
                                mainWindow.focus();
                            }
                        }
                    },
                    { type: 'separator' },
                    {
                        label: 'Sair do Aplicativo',
                        click: () => {
                            console.log('[tray] Fechando aplicativo...');
                            isQuitting = true;
                            if (tray) {
                                tray.destroy();
                                tray = null;
                            }
                            app.quit();
                        }
                    },
                ]);
                tray.setToolTip('Mercado Livre CLI - Clique para abrir');
                tray.setContextMenu(contextMenu);
                // Windows: clique esquerdo também abre menu
                tray.on('click', () => {
                    console.log('[tray] Click detectado');
                    if (mainWindow) {
                        if (mainWindow.isVisible()) {
                            mainWindow.hide();
                        }
                        else {
                            mainWindow.show();
                            mainWindow.focus();
                        }
                    }
                });
                // Força exibição do menu no clique direito
                tray.on('right-click', () => {
                    console.log('[tray] Right-click detectado');
                    tray?.popUpContextMenu(contextMenu);
                });
                console.log('[tray] ✓ Tray criado com sucesso!');
            }
            catch (error) {
                console.error('[tray] ERRO ao criar tray:', error);
            }
        }, 1000); // Aguarda 1s para garantir que a janela foi criada
    });
}
// Keep running in background even when all windows are closed
app.on('window-all-closed', () => {
    // Do not quit; user can reopen from tray
});
app.on('activate', () => {
    if (mainWindow === null) {
        createWindow();
    }
    else {
        mainWindow.show();
    }
});
// Keep app running in background and prevent closing
app.on('before-quit', (event) => {
    if (mainWindow) {
        mainWindow.webContents.session.flushStorageData();
    }
});
