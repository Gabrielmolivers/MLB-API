import React, { useState } from 'react';
import '../styles/tabs.css';

type TabKey = 'update' | 'stock';

export default function UpdateItemTab() {
  const [activeSubTab, setActiveSubTab] = useState<TabKey>('update');

  return (
    <div className="tab-content">
      <div className="subtabs-nav">
        <button
          className={`subtab-btn ${activeSubTab === 'update' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('update')}
        >
          Atualizar Item
        </button>
        <button
          className={`subtab-btn ${activeSubTab === 'stock' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('stock')}
        >
          Verificar Estoque
        </button>
      </div>

      {activeSubTab === 'update' && <UpdateItemForm />}
      {activeSubTab === 'stock' && <StockCheckForm />}
    </div>
  );
}

function UpdateItemForm() {
  const [itemId, setItemId] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [myItems, setMyItems] = useState<any[]>([]);
  const [listing, setListing] = useState(false);

  const handleUpdateItem = async () => {
    try {
      setLoading(true);
      const body: any = {};
      if (newPrice) body.price = parseFloat(newPrice);
      if (newQuantity) body.available_quantity = parseInt(newQuantity);

      if (Object.keys(body).length === 0) {
        setMessage('✗ Informe pelo menos um campo para atualizar');
        return;
      }

      const res = await window.meliAPI.updateItem(itemId, body);
      setResult(res);
      setMessage('✓ Item atualizado com sucesso!');
      setItemId('');
      setNewPrice('');
      setNewQuantity('');
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleListMyItems = async () => {
    try {
      setListing(true);
      setMessage('');
      const siteId = 'MLB';
      const res = await window.meliAPI.listSellerItems(siteId);
      const items = Array.isArray(res?.items) ? res.items : [];
      
      console.log('[UpdateItemTab] ===== RESPOSTA COMPLETA =====');
      console.log('[UpdateItemTab] Resposta da API:', res);
      console.log('[UpdateItemTab] Itens recebidos:', items.length);
      
      if (items.length > 0) {
        console.log('[UpdateItemTab] ===== PRIMEIRO ITEM COM DEBUG =====');
        console.log('[UpdateItemTab] Item 0:', items[0]);
        if (items[0]._debug) {
          console.log('[UpdateItemTab] Chaves originais:', items[0]._debug.chaves_originais);
          console.log('[UpdateItemTab] Objeto original completo:', items[0]._debug.objeto_completo);
        }
      }
      
      if (items.length === 0) {
        setMyItems([]);
        setMessage('✓ Nenhum item ativo encontrado');
      } else {
        setMyItems(items);
        setMessage(`✓ ${items.length} item(ns) ativo(s) encontrado(s)`);
      }
    } catch (err: any) {
      console.error('[UpdateItemTab] Erro ao listar:', err);
      setMessage(`✗ Erro ao listar itens: ${err.message}`);
    } finally {
      setListing(false);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  return (
    <div className="subtab-content">
      <h3>Atualizar Item</h3>

      <div className="form-group">
        <label>ID do Item (MLxxx...)</label>
        <input
          type="text"
          value={itemId}
          onChange={(e) => setItemId(e.target.value)}
          placeholder="MLB123456789"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Novo Preço (BRL)</label>
          <input
            type="number"
            step="0.01"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="100.00"
          />
        </div>

        <div className="form-group">
          <label>Nova Quantidade</label>
          <input
            type="number"
            value={newQuantity}
            onChange={(e) => setNewQuantity(e.target.value)}
            placeholder="10"
            min="0"
          />
        </div>
      </div>

      <button onClick={handleUpdateItem} disabled={loading} className="btn-primary">
        {loading ? 'Atualizando...' : 'Atualizar Item'}
      </button>

      <hr />
      <div className="form-row" style={{ alignItems: 'flex-end' }}>
        <div className="form-group">
          <label>Meus Itens no Mercado Livre</label>
          <button className="btn-secondary" onClick={handleListMyItems} disabled={listing}>
            {listing ? 'Carregando...' : 'Listar Itens'}
          </button>
        </div>
      </div>

      {myItems.length > 0 && (
        <div className="results-table">
          <table>
            <thead>
              <tr>
                <th>ID do Item (MLB)</th>
                <th>Título</th>
                <th>Preço (R$)</th>
                <th>Quantidade</th>
                <th>Status</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {myItems.map((it: any) => (
                <tr key={it.id} style={{opacity: it.status === 'active' ? 1 : 0.7}}>
                  <td><code style={{fontSize: '11px'}}>{it.id}</code></td>
                  <td title={it.title}>{(it.title || '').substring(0, 60)}</td>
                  <td>R$ {Number(it.price || 0).toFixed(2)}</td>
                  <td>{it.available_quantity || 0}</td>
                  <td>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      backgroundColor: it.status === 'active' ? '#10b981' : '#f59e0b',
                      color: 'white'
                    }}>
                      {it.status === 'active' ? '🟢 Ativo' : '🟡 ' + (it.status || 'Desconhecido')}
                    </span>
                  </td>
                  <td>
                    <button className="btn-primary" onClick={() => setItemId(it.id)}>
                      Selecionar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {message && <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>{message}</div>}

      {result && (
        <div className="info-box success">
          <p>✓ Item atualizado!</p>
          <p>ID: {result.id}</p>
          <p>Status: {result.status}</p>
        </div>
      )}
    </div>
  );
}

function StockCheckForm() {
  const [sellerSku, setSellerSku] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [stock, setStock] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleCheckStock = async () => {
    try {
      setLoading(true);
      const result = await window.meliAPI.getFulfillmentStock({
        seller_sku: sellerSku || undefined,
        warehouse_id: warehouseId || undefined,
      });
      setStock(Array.isArray(result) ? result : []);
      setMessage(
        result?.length > 0
          ? `✓ ${result.length} item(ns) encontrado(s)`
          : '✓ Nenhum item em estoque'
      );
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="subtab-content">
      <h3>Verificar Estoque Fulfillment</h3>

      <div className="form-row">
        <div className="form-group">
          <label>Seller SKU</label>
          <input
            type="text"
            value={sellerSku}
            onChange={(e) => setSellerSku(e.target.value)}
            placeholder="SKU-12345"
          />
        </div>

        <div className="form-group">
          <label>ID do Warehouse</label>
          <input
            type="text"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            placeholder="Warehouse ID"
          />
        </div>
      </div>

      <button onClick={handleCheckStock} disabled={loading} className="btn-primary">
        {loading ? 'Verificando...' : 'Verificar Estoque'}
      </button>

      {message && <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>{message}</div>}

      {stock.length > 0 && (
        <div className="results-table">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Quantidade</th>
                <th>Warehouse</th>
              </tr>
            </thead>
            <tbody>
              {stock.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td>{item.seller_sku}</td>
                  <td>{item.quantity}</td>
                  <td>{item.warehouse_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
