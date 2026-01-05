import React, { useState, useEffect } from 'react';
import '../styles/modal.css';

interface Product {
  description: string;
  code: string;
  price: number;
  stock: number;
}

interface ProductSearchModalProps {
  isOpen: boolean;
  products: Product[];
  onSelect: (product: Product) => void;
  onClose: () => void;
  loading?: boolean;
}

export default function ProductSearchModal({
  isOpen,
  products,
  onSelect,
  onClose,
  loading = false,
}: ProductSearchModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredProducts, setFilteredProducts] = useState<Product[]>(products);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredProducts(products);
      return;
    }

    const term = searchTerm.toUpperCase();
    const filtered = products.filter(
      (p) =>
        String(p.code || '').toUpperCase().includes(term) ||
        String(p.description || '').toUpperCase().includes(term)
    );
    setFilteredProducts(filtered);
  }, [searchTerm, products]);

  if (!isOpen) return null;

  const handleSelect = (product: Product) => {
    onSelect(product);
    setSearchTerm('');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📦 Selecione um Produto</h2>
          <button className="modal-close" onClick={onClose} title="Fechar modal">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="search-box">
            <input
              type="text"
              placeholder="🔍 Buscar por código ou nome do produto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
              className="search-input"
            />
            <span className="search-count">
              {loading ? 'Carregando...' : `${filteredProducts.length} de ${products.length} produto(s)`}
            </span>
          </div>

          <div className="modal-scroll-container">
            {filteredProducts.length > 0 ? (
              <div className="modal-table">
                <table>
                  <thead>
                    <tr>
                      <th style={{ minWidth: '100px' }}>Código</th>
                      <th style={{ minWidth: '250px' }}>Descrição</th>
                      <th style={{ minWidth: '80px', textAlign: 'right' }}>Preço (R$)</th>
                      <th style={{ minWidth: '80px', textAlign: 'right' }}>Estoque</th>
                      <th style={{ minWidth: '100px', textAlign: 'center' }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product, idx) => (
                      <tr key={`${product.code}-${idx}`} className="product-row">
                        <td className="code-cell">
                          <strong>{String(product.code || '').trim()}</strong>
                        </td>
                        <td className="desc-cell">{String(product.description || '').trim()}</td>
                        <td className="price-cell">R$ {Number(product.price || 0).toFixed(2)}</td>
                        <td className="stock-cell" style={{ textAlign: 'right', fontWeight: 'bold' }}>
                          {product.stock > 0 ? (
                            <span style={{ color: '#27ae60' }}>{Math.floor(product.stock)}</span>
                          ) : (
                            <span style={{ color: '#e74c3c' }}>0</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="btn-select-product"
                            onClick={() => handleSelect(product)}
                            title={`Selecionar ${product.code}`}
                          >
                            Selecionar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="modal-empty">
                {loading ? (
                  <>
                    <p>⏳ Carregando produtos...</p>
                    <p style={{ fontSize: '0.9em', marginTop: '0.5rem' }}>Por favor, aguarde um momento</p>
                  </>
                ) : (
                  <>
                    <p>🔍 Nenhum produto encontrado</p>
                    <p style={{ fontSize: '0.9em', marginTop: '0.5rem' }}>Tente buscar com outros termos</p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Fechar (ESC)
          </button>
          {filteredProducts.length > 0 && (
            <span style={{ fontSize: '0.85em', color: '#666' }}>
              {searchTerm && `Mostrando ${filteredProducts.length} de ${products.length} produtos`}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
