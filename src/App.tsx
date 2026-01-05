import React, { useState } from 'react';
import ConfigTab from './tabs/ConfigTab';
import OrdersTab from './tabs/OrdersTab';
import CreateItemTab from './tabs/CreateItemTab';
import UpdateItemTab from './tabs/UpdateItemTab';
import logo from './assets/logo-sem-fundo.svg';
import './App.css';

type TabKey = 'orders' | 'create' | 'update' | 'config';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('orders');

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <img src={logo} alt="Mozza Tech" />
          <div>
            <h1>Integração Mercado Livre</h1>
            <div className="brand-sub">Desenvolvido por Mozza Tech · Todos os Direitos Reservados</div>
          </div>
        </div>
        <div className="pill">Desktop · Electron</div>
      </header>

      <div className="tabs-nav">
        <button
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          Consultar Pedidos
        </button>
        <button
          className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          Cadastro de Item
        </button>
        <button
          className={`tab-btn ${activeTab === 'update' ? 'active' : ''}`}
          onClick={() => setActiveTab('update')}
        >
          Atualizar Item & Estoque
        </button>
        <button
          className={`tab-btn ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          Configuração
        </button>
      </div>

      <div className="tabs-content">
        {activeTab === 'orders' && <OrdersTab />}
        {activeTab === 'create' && <CreateItemTab />}
        {activeTab === 'update' && <UpdateItemTab />}
        {activeTab === 'config' && <ConfigTab />}
      </div>

      <div className="footer-bar">
        <span className="muted">Desenvolvido por Mozza Tech · Todos os Direitos Reservados</span>
        <span className="pill">Suporte Mercadolivre · Operações & Estoque</span>
      </div>
    </div>
  );
}
