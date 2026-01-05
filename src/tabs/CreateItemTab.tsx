import React, { useState } from 'react';
import ProductSearchModal from '../components/ProductSearchModal';
import '../styles/tabs.css';

export default function CreateItemTab() {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [categoryOptions, setCategoryOptions] = useState<any[]>([]);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState('new');
  const [brand, setBrand] = useState('');
  const [gtin, setGtin] = useState('');
  const [warrantyType, setWarrantyType] = useState('Garantia do vendedor');
  const [warrantyTime, setWarrantyTime] = useState('90 dias');
  const [description, setDescription] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  const toFileUrl = (p: string) => (p ? `file:///${p.replace(/\\/g, '/')}` : '');

  const handleCreateItem = async () => {
    try {
      setLoading(true);
      // Upload images first (if any)
      const uploadedPictures: { id: string }[] = [];
      for (const filePath of selectedImages) {
        const uploaded = await window.meliAPI.uploadImage(filePath);
        if (uploaded?.id) {
          uploadedPictures.push({ id: uploaded.id });
        }
      }

      const body: any = {
        title,
        category_id: categoryId,
        price: parseFloat(price),
        currency_id: 'BRL',
        available_quantity: parseInt(quantity),
        buying_mode: 'buy_it_now',
        listing_type_id: 'gold_special',
        condition,
        pictures: uploadedPictures,
        sale_terms: [
          { id: 'WARRANTY_TYPE', value_name: warrantyType },
          { id: 'WARRANTY_TIME', value_name: warrantyTime },
        ],
      };

      // Adicionar ITEM_CONDITION e BRAND nos attributes
      body.attributes = [
        {
          id: 'ITEM_CONDITION',
          value_name: condition === 'used' ? 'Usado' : condition === 'recondicionado' ? 'Recondicionado' : 'Novo',
        },
      ];

      // Adicionar BRAND se preenchido (obrigatório para marketplace)
      if (brand.trim()) {
        body.attributes.push({
          id: 'BRAND',
          value_name: brand.trim(),
        });
      }

      // Adicionar GTIN se preenchido (obrigatório para algumas categorias)
      if (gtin.trim()) {
        body.attributes.push({
          id: 'GTIN',
          value_name: gtin.trim(),
        });
      }

      const res = await window.meliAPI.createItem(body);
      // Send description separately per API requirement
      if (description && res?.id) {
        try {
          await window.meliAPI.setItemDescription(res.id, description);
        } catch (e) {
          console.warn('Falha ao enviar descrição:', e);
        }
      }
      setResult(res);
      setMessage('✓ Item criado com sucesso!');
      setTitle('');
      setCategoryId('');
      setPrice('');
      setQuantity('1');
      setBrand('');
      setGtin('');
      setDescription('');
      setSearchResults([]);
      setSelectedImages([]);
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      setMessage(`✗ Erro: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchLocalProduct = async (term?: string) => {
    try {
      setSearching(true);
      setMessage('');
      
      const searchTermToUse = term !== undefined ? term : searchTerm;
      
      // If no search term, load all products and show modal
      if (!searchTermToUse.trim()) {
        setModalLoading(true);
        const results = await window.meliAPI.searchLocalProduct('');
        const validResults = Array.isArray(results) ? results : [];
        setSearchResults(validResults);
        setModalLoading(false);
        setShowModal(true);
        if (!validResults || validResults.length === 0) {
          setMessage('⚠ Nenhum produto encontrado na base.');
        } else {
          setMessage(`✓ ${validResults.length} produto(s) disponível(is). Escolha o modal.`);
        }
        return;
      }

      // Otherwise, search for specific term and show modal
      const results = await window.meliAPI.searchLocalProduct(searchTermToUse);
      const validResults = Array.isArray(results) ? results : [];
      setSearchResults(validResults);
      
      if (!validResults || validResults.length === 0) {
        setMessage('⚠ Nenhum produto encontrado com esse termo.');
        return;
      }
      
      // Show modal with search results
      setShowModal(true);
      setMessage(`✓ ${validResults.length} produto(s) encontrado(s). Selecione no modal.`);
    } catch (err: any) {
      setMessage(`✗ Erro ao buscar produto: ${err.message}`);
      console.error('Erro na busca:', err);
    } finally {
      setSearching(false);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  const handleUseResultFromModal = async (product: any) => {
    setTitle((product.description || '').trim());
    setPrice(product.price ? String(product.price) : '');
    setQuantity(product.stock ? String(Math.max(1, Math.floor(product.stock))) : '1');
    setDescription((product.description || '').trim());
    
    // Auto-buscar CODBAR da base de dados usando product.code (PROCOD)
    console.log('[CreateItemTab] Produto selecionado:', product);
    console.log('[CreateItemTab] PROCOD (product.code):', product.code);
    
    if (product.code) {
      try {
        console.log('[CreateItemTab] Chamando getProductCodbar com:', product.code);
        const result = await window.meliAPI.getProductCodbar(product.code);
        console.log('[CreateItemTab] Resultado getProductCodbar:', result);
        
        if (result && result.codbar) {
          const codbarTrimmed = result.codbar.trim();
          console.log('[CreateItemTab] ✓ CODBAR encontrado:', codbarTrimmed);
          setGtin(codbarTrimmed);
          setMessage(`✓ Produto "${product.code}" e código de barras "${codbarTrimmed}" preenchidos.`);
        } else {
          console.warn('[CreateItemTab] CODBAR vazio retornado');
          setMessage(`✓ Produto "${product.code}" preenchido (sem código de barras na base).`);
        }
      } catch (err) {
        console.error('[CreateItemTab] Erro ao buscar CODBAR:', err);
        setMessage(`✓ Produto "${product.code}" preenchido (erro ao buscar código de barras).`);
      }
    } else {
      console.warn('[CreateItemTab] product.code não encontrado');
      setMessage(`✓ Dados preenchidos (produto sem código).`);
    }
    
    setShowModal(false);
    setTimeout(() => setMessage(''), 4000);
  };

  const handlePickImages = async () => {
    const files = await window.meliAPI.pickImages();
    setSelectedImages(files || []);
    if (files && files.length > 0) {
      setMessage(`✓ ${files.length} imagem(ns) selecionada(s).`);
    }
  };

  const handleRemoveImage = (filePath: string) => {
    setSelectedImages((prev) => prev.filter((p) => p !== filePath));
  };

  const handleSearchCategories = async () => {
    try {
      setSearching(true);
      setMessage('');
      const siteId = 'MLB';
      const q = categoryQuery || title || description;
      const cats = await window.meliAPI.searchCategories(siteId, q);
      setCategoryOptions(Array.isArray(cats) ? cats : []);
      setMessage(
        cats?.length > 0
          ? `✓ ${cats.length} categoria(s) encontradas`
          : '✓ Nenhuma categoria sugerida para o termo'
      );
    } catch (err: any) {
      setMessage(`✗ Erro ao buscar categorias: ${err.message}`);
    } finally {
      setSearching(false);
      setTimeout(() => setMessage(''), 3500);
    }
  };

  return (
    <div className="tab-content">
      <h2>Cadastrar Novo Item</h2>

      <div className="form-row">
        <div className="form-group" style={{ flex: 1 }}>
          <label>📦 Buscar Produto (deixe em branco para ver todos)</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Código PROCOD ou parte do nome do produto..."
            onKeyPress={(e) => e.key === 'Enter' && handleSearchLocalProduct()}
          />
        </div>
        <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
          <button
            onClick={() => handleSearchLocalProduct()}
            disabled={searching}
            className="btn-primary"
          >
            {searching ? '⏳ Buscando...' : '🔍 Pesquisar Produtos'}
          </button>
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                handleSearchLocalProduct('');
              }}
              disabled={searching}
              className="btn-secondary"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      <div className="form-group">
        <label>Título do Produto</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nome do produto"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>ID da Categoria</label>
          <input
            type="text"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            placeholder="MLB123 (ex: MLB1053)"
          />
        </div>
        <div className="form-group">
          <label>Pesquisar Categoria</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              value={categoryQuery}
              onChange={(e) => setCategoryQuery(e.target.value)}
              placeholder="Descrição para filtrar"
            />
            <button className="btn-secondary" onClick={handleSearchCategories} disabled={searching}>
              {searching ? 'Buscando...' : 'Selecionar categoria'}
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>Preço (BRL)</label>
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="100.00"
          />
        </div>

        <div className="form-group">
          <label>Quantidade</label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="1"
            min="1"
          />
        </div>
      </div>

      {categoryOptions.length > 0 && (
        <div className="results-table">
          <table>
            <thead>
              <tr>
                <th>Categoria sugerida</th>
                <th>ID</th>
                <th>Atributos sugeridos</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {categoryOptions.map((c: any, idx: number) => (
                <tr key={`${c.category_id}-${idx}`}>
                  <td>{c.category_name}</td>
                  <td>{c.category_id}</td>
                  <td>{Array.isArray(c.attributes) ? c.attributes.length : 0}</td>
                  <td>
                    <button className="btn-primary" onClick={() => setCategoryId(c.category_id)}>
                      Usar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="form-group">
        <label>Condição (item_condition)</label>
        <select value={condition} onChange={(e) => setCondition(e.target.value)}>
          <option value="new">Novo</option>
          <option value="used">Usado</option>
          <option value="recondicionado">Recondicionado</option>
        </select>
      </div>

      <div className="form-group">
        <label>Marca (BRAND) *obrigatório</label>
        <input
          type="text"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="Ex: Samsung, Apple, Nike..."
          style={{ borderColor: !brand.trim() ? '#f59e0b' : undefined }}
        />
        {!brand.trim() && (
          <span className="muted" style={{ color: '#f59e0b', fontSize: '0.85rem' }}>
            ⚠ Campo obrigatório para marketplace
          </span>
        )}
      </div>

      <div className="form-group">
        <label>GTIN (Código de Barras EAN/UPC) *obrigatório</label>
        <input
          type="text"
          value={gtin}
          onChange={(e) => setGtin(e.target.value)}
          placeholder="Ex: 7898095297749 (13 ou 12 dígitos)"
          style={{ borderColor: !gtin.trim() ? '#f59e0b' : undefined }}
        />
        {!gtin.trim() && (
          <span className="muted" style={{ color: '#f59e0b', fontSize: '0.85rem' }}>
            ⚠ Campo obrigatório para algumas categorias (EAN-13 ou UPC-12)
          </span>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Tipo de Garantia</label>
          <select value={warrantyType} onChange={(e) => setWarrantyType(e.target.value)}>
            <option value="Garantia do vendedor">Garantia do vendedor</option>
            <option value="Garantia de fábrica">Garantia de fábrica</option>
            <option value="Sem garantia">Sem garantia</option>
          </select>
        </div>
        <div className="form-group">
          <label>Tempo de Garantia</label>
          <input
            type="text"
            value={warrantyTime}
            onChange={(e) => setWarrantyTime(e.target.value)}
            placeholder="Ex: 90 dias, 1 ano, 6 meses"
          />
        </div>
      </div>

      <div className="form-group">
        <label>Descrição</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descrição do produto"
          rows={4}
        />
      </div>

      <div className="form-group">
        <label>Imagens (jpg, jpeg, png)</label>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn-secondary" onClick={handlePickImages} disabled={loading}>
            Selecionar imagens
          </button>
          {selectedImages.length > 0 && (
            <span className="muted">{selectedImages.length} arquivo(s) selecionado(s)</span>
          )}
        </div>
        {selectedImages.length > 0 && (
          <div className="info-box" style={{ marginTop: '0.75rem' }}>
            <strong>Arquivos:</strong>
            <ul style={{ marginTop: '0.5rem', paddingLeft: '1rem' }}>
              {selectedImages.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))',
                gap: '0.75rem',
                marginTop: '0.75rem',
              }}
            >
              {selectedImages.map((p) => (
                <div
                  key={`thumb-${p}`}
                  style={{
                    position: 'relative',
                    border: '1px solid var(--border)',
                    borderRadius: '0.5rem',
                    overflow: 'hidden',
                    background: '#0f172a',
                  }}
                >
                  <img
                    src={toFileUrl(p)}
                    alt="preview"
                    style={{ width: '100%', height: '90px', objectFit: 'cover', display: 'block' }}
                  />
                  <button
                    onClick={() => handleRemoveImage(p)}
                    style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      background: 'rgba(239, 68, 68, 0.85)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '2px 6px',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <button onClick={handleCreateItem} disabled={loading} className="btn-primary">
        {loading ? 'Criando...' : 'Criar Item'}
      </button>

      {message && <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>{message}</div>}

      {result && (
        <div className="info-box success">
          <p>✓ ID do Item: <strong>{result.id}</strong></p>
          <p>Título: {result.title}</p>
          <p>Status: {result.status}</p>
        </div>
      )}

      <ProductSearchModal
        isOpen={showModal}
        products={searchResults}
        onSelect={handleUseResultFromModal}
        onClose={() => setShowModal(false)}
        loading={modalLoading}
      />
    </div>
  );
}
