# Mercado Livre CLI - Aplicação Desktop

Aplicação desktop para integração com a API do Mercado Livre com interface gráfica completa.

## Características

- **Interface Gráfica (GUI)**: Abas intuitivas para todas operações
- **OAuth2 Automático**: Geração de URL, troca de code, refresh de tokens
- **Executável Único**: .exe para Windows sem dependências
- **Operações Suportadas**:
  - Configuração de credenciais e tokens
  - Consultar pedidos/vendas com filtros de datas
  - Cadastrar novos itens
  - Atualizar itens e preços
  - Verificar estoque Fulfillment

## Instalação Rápida

```bash
npm install
npm run build:exe
```

O executável será gerado em `dist/` (instalador NSIS e versão portátil).

## Abas da Aplicação

### 1. Configuração
- Preencher App ID, App Secret, Redirect URI, Site ID
- Gerar URL de autorização OAuth2
- Trocar authorization code por tokens
- Tokens salvos automaticamente

### 2. Consultar Pedidos
- Filtrar por ID do vendedor
- Filtrar por status (pago, pendente, cancelado)
- Filtrar por datas (data inicial / data final)
- Resultados em tabela com ID, comprador, status, total, data

### 3. Cadastro de Item
- Título, categoria, preço, quantidade
- Condição (novo/usado)
- Descrição do produto
- Criar item e obter ID do resultado

### 4. Atualizar Item & Estoque

**Aba Atualizar Item**:
- ID do item para atualização
- Novo preço e/ou quantidade
- Enviar e confirmar

**Aba Verificar Estoque**:
- Filtrar por seller SKU (opcional)
- Filtrar por warehouse ID (opcional)
- Ver lista de itens em estoque Fulfillment

## Desenvolvimento

### Rodar em modo dev
```bash
npm run start:dev
```
Isso abre Vite e Electron conecta automaticamente.

### Build apenas React
```bash
npm run build
```

### Build executável (EXE)
```bash
npm run build:exe
```

## Arquitetura

- **Main Process** (`electron/main.ts`): Lógica de API Meli, HTTP, gerenciamento de tokens
- **Preload** (`electron/preload.ts`): Bridge seguro entre React e main (IPC)
- **React App** (`src/`): UI com abas e formulários
- **Vite**: Build bundler para React

## Como Usar

1. **Primeira execução**: Abra a aba "Configuração"
2. **Preenchendo credenciais**: App ID, Secret, Redirect URI
3. **Gerando token**: Clique "Gerar URL", autorize no navegador, copie o code
4. **Trocando code**: Cole o code e clique "Trocar Código por Token"
5. **Usar comandos**: Agora pode consultar pedidos, criar/atualizar itens

## Estrutura de Arquivos

```
.
├── electron/
│   ├── main.ts        # Processo principal (API calls)
│   └── preload.ts     # Bridge IPC
├── src/
│   ├── App.tsx        # Componente raiz
│   ├── main.tsx       # Entry React
│   ├── store.ts       # Estado global (Zustand)
│   ├── tabs/
│   │   ├── ConfigTab.tsx       # Configuração
│   │   ├── OrdersTab.tsx       # Consulta pedidos
│   │   ├── CreateItemTab.tsx   # Cadastro
│   │   └── UpdateItemTab.tsx   # Atualizar + estoque
│   └── styles/
│       ├── index.css   # Estilos globais
│       └── tabs.css    # Estilos dos componentes
├── package.json
├── tsconfig.json
├── vite.config.ts
└── index.html
```

## Geração de Token para Delphi

Se for usar Delphi para chamar este executável:

1. **Pré-configurar o app**: Defina credenciais na aba Configuração
2. **Chamar o executável**: 
   ```powershell
   dist\mercado-livre-cli.exe
   ```
3. **Usar a interface**: Configure tudo que precisa lá
4. **Extrair tokens**: Os tokens são salvos em `%APPDATA%/mercado-livre-cli/tokens.json`

Depois, Delphi pode fazer requisições com o token obtido.

## Notas

- Tokens são salvos localmente de forma segura
- Refresh automático acontece transparentemente
- A app usa HTTPS para todas comunicações com Meli
- Completamente offline depois de obter tokens (exceto nas requisições à API)

## Licença

Desenvolvido por Mozza Tech - 2025 - Todos Direitos Reservados.
