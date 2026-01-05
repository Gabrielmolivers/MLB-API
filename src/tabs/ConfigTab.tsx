import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import '../styles/tabs.css';

export default function ConfigTab() {
  const { creds, setCredentials, tokens, setTokens } = useStore();
  const [appId, setAppId] = useState(creds.appId || '');
  const [appSecret, setAppSecret] = useState(creds.appSecret || '');
  const [redirectUri, setRedirectUri] = useState(creds.redirectUri || '');
  const [siteId, setSiteId] = useState(creds.siteId || 'MLB');
  const [dbPath, setDbPath] = useState(creds.dbPath || '');
  const [dbUser, setDbUser] = useState(creds.dbUser || 'SYSDBA');
  const [dbPassword, setDbPassword] = useState(creds.dbPassword || '');
  const [authCode, setAuthCode] = useState('');
  const [refreshValue, setRefreshValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadConfig = async () => {
      try {
        console.log('[ConfigTab] Carregando configuração...');
        const config = await window.meliAPI.getConfig();
        console.log('[ConfigTab] Config carregada:', config);
        if (config) {
          setAppId(config.appId || '');
          setAppSecret(config.appSecret || '');
          setRedirectUri(config.redirectUri || '');
          setSiteId(config.siteId || 'MLB');
          setDbPath(config.dbPath || '');
          setDbUser(config.dbUser || 'SYSDBA');
          setDbPassword(config.dbPassword || '');
          setCredentials({
            appId: config.appId || '',
            appSecret: config.appSecret || '',
            redirectUri: config.redirectUri || '',
            siteId: config.siteId || 'MLB',
            dbPath: config.dbPath || '',
            dbUser: config.dbUser || 'SYSDBA',
            dbPassword: config.dbPassword || '',
          });
        }
        const existingTokens = await window.meliAPI.getTokens();
        if (existingTokens) {
          setTokens(existingTokens);
          setRefreshValue(existingTokens.refresh_token || '');
        }
      } catch (err) {
        console.error('[ConfigTab] Falha ao carregar configuração:', err);
      }
    };

    loadConfig();
  }, [setCredentials]);

  const handleSaveCredentials = async () => {
    try {
      setLoading(true);
      console.log('[ConfigTab] Tentando salvar credenciais...');
      const newCreds = {
        appId,
        appSecret,
        redirectUri,
        siteId,
        dbPath,
        dbUser,
        dbPassword,
      };
      console.log('[ConfigTab] Enviando:', newCreds);
      const result = await window.meliAPI.saveConfig(newCreds);
      console.log('[ConfigTab] Resultado:', result);
      setCredentials(newCreds);
      setMessage('✓ Configurações salvas com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      console.error('[ConfigTab] Erro ao salvar:', err);
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setLoading(true);
      const result = await window.meliAPI.authRefresh(refreshValue || undefined);
      setTokens(result);
      setMessage('✓ Token atualizado com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro ao atualizar: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExchangeCode = async () => {
    try {
      setLoading(true);
      const result = await window.meliAPI.authExchange(authCode);
      setTokens(result);
      setAuthCode('');
      setMessage('✓ Token obtido e salvo!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tab-content">
      <h2>Configuração de Credenciais OAuth2</h2>

      <div className="form-group">
        <label>App ID</label>
        <input
          type="text"
          value={appId}
          onChange={(e) => setAppId(e.target.value)}
          placeholder="Seu ML_APP_ID"
        />
      </div>

      <div className="form-group">
        <label>App Secret</label>
        <input
          type="password"
          value={appSecret}
          onChange={(e) => setAppSecret(e.target.value)}
          placeholder="Seu ML_APP_SECRET"
        />
      </div>

      <div className="form-group">
        <label>Redirect URI</label>
        <input
          type="text"
          value={redirectUri}
          onChange={(e) => setRedirectUri(e.target.value)}
          placeholder="http://localhost/callback"
        />
      </div>

      <div className="form-group">
        <label>Site ID</label>
        <input
          type="text"
          value={siteId}
          onChange={(e) => setSiteId(e.target.value)}
          placeholder="MLB"
        />
      </div>

      <div className="form-group">
        <label>Banco Firebird 2.5 (caminho .fdb)</label>
        <input
          type="text"
          value={dbPath}
          onChange={(e) => setDbPath(e.target.value)}
          placeholder="C:\\caminho\\banco.fdb"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Usuário Firebird</label>
          <input
            type="text"
            value={dbUser}
            onChange={(e) => setDbUser(e.target.value)}
            placeholder="SYSDBA"
          />
        </div>
        <div className="form-group">
          <label>Senha Firebird</label>
          <input
            type="password"
            value={dbPassword}
            onChange={(e) => setDbPassword(e.target.value)}
            placeholder="••••••"
          />
        </div>
      </div>

      <button
        onClick={handleSaveCredentials}
        disabled={loading}
        className="btn-primary"
      >
        {loading ? 'Salvando...' : 'Salvar Credenciais'}
      </button>

      {message && <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>{message}</div>}

      <hr />

      <h3>Autenticação OAuth2</h3>
      <div className="form-group">
        <label>Refresh Token</label>
        <input
          type="text"
          value={refreshValue}
          onChange={(e) => setRefreshValue(e.target.value)}
          placeholder="Cole o refresh token (ex: TG-...)"
        />
        <button onClick={handleRefresh} disabled={loading || !appId || !appSecret} className="btn-secondary">
          {loading ? 'Atualizando...' : 'Atualizar Token'}
        </button>
      </div>

      <div className="form-group">
        <label>Code de Autorização (opcional)</label>
        <input
          type="text"
          value={authCode}
          onChange={(e) => setAuthCode(e.target.value)}
          placeholder="Se precisar refazer o fluxo OAuth, cole o code aqui"
        />
        <button
          onClick={handleExchangeCode}
          disabled={loading || !authCode}
          className="btn-primary"
        >
          {loading ? 'Trocando...' : 'Trocar Código por Token'}
        </button>
      </div>

      {tokens && (
        <div className="info-box success">
          <p>✓ Token ativo! Válido até {new Date(tokens.obtained_at + tokens.expires_in * 1000).toLocaleString()}</p>
          {tokens.refresh_token && (
            <p style={{ marginTop: '0.25rem' }}>Refresh salvo: <span className="muted">{tokens.refresh_token}</span></p>
          )}
        </div>
      )}
    </div>
  );
}
