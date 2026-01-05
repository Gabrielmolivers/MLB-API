import React, { useState } from 'react';
import '../styles/tabs.css';

export default function OrdersTab() {
  const [seller, setSeller] = useState('');
  const [status, setStatus] = useState('paid');
  const [loadingSeller, setLoadingSeller] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  React.useEffect(() => {
    const loadSeller = async () => {
      try {
        setLoadingSeller(true);
        const me = await window.meliAPI.getMe();
        if (me?.id) {
          setSeller(String(me.id));
        }
      } catch (err) {
        console.warn('Não foi possível carregar seller ID:', err);
      } finally {
        setLoadingSeller(false);
      }
    };
    loadSeller();
  }, []);

  const handleFetchOrders = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (seller) filters.seller = seller;
      if (status) filters['order.status'] = status;
      if (fromDate) filters['order.date_created.from'] = fromDate;
      if (toDate) filters['order.date_created.to'] = toDate;

      const result = await window.meliAPI.getOrders(filters);
      setOrders(Array.isArray(result) ? result : []);
      setMessage(
        result?.length > 0
          ? `✓ ${result.length} pedido(s) encontrado(s)`
          : '✓ Nenhum pedido encontrado'
      );
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tab-content">
      <h2>Consultar Pedidos/Vendas</h2>

      <div className="form-row">
        <div className="form-group">
          <label>ID do Vendedor</label>
          <input
            type="text"
            value={seller}
            onChange={(e) => setSeller(e.target.value)}
            placeholder="123456789"
          />
        </div>

        <div className="form-group">
          <label>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Qualquer status</option>
            <option value="paid">Pago</option>
            <option value="pending">Pendente</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Data Inicial (YYYY-MM-DD)</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Data Final (YYYY-MM-DD)</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </div>

      <button onClick={handleFetchOrders} disabled={loading} className="btn-primary">
        {loading ? 'Consultando...' : 'Consultar Pedidos'}
      </button>

      {message && <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>{message}</div>}

      {orders.length > 0 && (
        <div className="results-table">
          <table>
            <thead>
              <tr>
                <th>ID Pedido</th>
                <th>ID Comprador</th>
                <th>Status</th>
                <th>Total</th>
                <th>Data Criação</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order: any) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.buyer?.id}</td>
                  <td>{order.status}</td>
                  <td>{order.total_amount?.toFixed(2)}</td>
                  <td>{new Date(order.date_created).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
