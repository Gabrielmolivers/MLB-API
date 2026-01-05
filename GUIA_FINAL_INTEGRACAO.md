# 🚀 Integração Delphi ↔ Electron - Guia Final

## ✅ Status: PRONTO PARA USO

O servidor HTTP REST foi implementado com sucesso. Agora o Electron roda em background e oferece uma API HTTP que o Delphi pode chamar.

---

## 📦 Como Usar

### 1. **Iniciar o Electron em Background**

```powershell
cd "c:\Users\Suporte\Documents\Projetos\mercado-livre-api\exe"
"Mercado Livre CLI.exe"
```

Ou criar um atalho na **Inicialização do Windows** para iniciar automaticamente:
- Tecle `Win + R` → `shell:startup`
- Cole o atalho do `Mercado Livre CLI.exe`

### 2. **Electron roda na porta 5555**

A aplicação inicia um servidor HTTP que escuta em: `http://localhost:5555`

### 3. **Integração no Delphi**

No seu botão "Integração Mercado Livre" no Delphi:

```delphi
// Abre interface do Electron
procedure TForm1.BtnMercadoLivreClick(Sender: TObject);
var
  HttpClient: TIdHTTP;
begin
  HttpClient := TIdHTTP.Create(nil);
  try
    HttpClient.Request.ContentType := 'application/json';
    HttpClient.Post('http://localhost:5555/api/window/show', TStringStream.Create('{}'));
    ShowMessage('Interface Mercado Livre aberta!');
  finally
    FreeAndNil(HttpClient);
  end;
end;
```

---

## 🔗 Endpoints Disponíveis

| Método | Endpoint | Descrição | Exemplo |
|--------|----------|-----------|---------|
| **POST** | `/api/window/show` | Abre janela do Electron | Usado no botão do Delphi |
| **POST** | `/api/window/hide` | Minimiza janela | Fecha a interface |
| **GET** | `/api/items/list` | Lista itens do Mercado Livre | Busca produtos publicados |
| **POST** | `/api/items/create` | Cria novo item | Publica novo produto |
| **GET** | `/api/config` | Informações de configuração | Debug |
| **GET** | `/` | Health check | Verifica se servidor está rodando |

---

## 🧪 Teste Rápido

Abra PowerShell e teste:

```powershell
# Health check
curl http://localhost:5555/ | ConvertFrom-Json

# Abrir Electron
$response = curl -X POST http://localhost:5555/api/window/show -ContentType "application/json" -Body "{}"
$response | ConvertFrom-Json

# Listar itens
curl http://localhost:5555/api/items/list | ConvertFrom-Json
```

---

## 📋 Fluxo de Uso

1. **Delphi inicia** normalmente
2. **Usuário clica** em "Integração Mercado Livre"
3. **Delphi faz POST** para `http://localhost:5555/api/window/show`
4. **Electron abre** janela com interface
5. **Usuário configura** e cria/atualiza itens
6. **Fecha Electron** (volta para tray)
7. **Delphi continua** normalmente

---

## 🔐 Segurança

- Servidor HTTP escuta apenas em **localhost** (não acessível da rede)
- Senhas não são expostas na API
- Token Mercado Livre renovado automaticamente
- Configurações salvas localmente em `%APPDATA%`

---

## 📝 Arquivos Criados

1. **electron/main.ts** - Servidor HTTP REST implementado
2. **DELPHI_INTEGRATION_CODE.md** - Exemplos de código Delphi
3. **INTEGRACAO_DELPHI.md** - Documentação de arquitetura
4. **exe/Mercado Livre CLI.exe** - Executável atualizado

---

## ⚡ Próximos Passos (Opcional)

- [ ] Criar instalador Windows (NSIS)
- [ ] Adicionar autenticação à API HTTP (token)
- [ ] Sincronizar estoque entre Firebird e Mercado Livre
- [ ] Gerar relatórios de vendas
- [ ] Integrar webhook para notificações

---

## 🆘 Troubleshooting

**Problema:** "Conexão recusada" ao chamar HTTP  
**Solução:** Certifique-se que Electron está rodando (`Mercado Livre CLI.exe`)

**Problema:** Porta 5555 já está em uso  
**Solução:** Encerre outro processo: `netstat -ano | findstr :5555`

**Problema:** Delphi não consegue acessar localhost  
**Solução:** Use Indy (TIdHTTP) ou WinINet. Ver exemplos em `DELPHI_INTEGRATION_CODE.md`

---

## 📞 Arquitetura

```
┌─────────────┐          HTTP REST            ┌──────────────────┐
│   Delphi    │──────────────────────────────▶│     Electron     │
│   (PDV)     │     localhost:5555            │  (Background)    │
└─────────────┘◀──────────────────────────────┴──────────────────┘
                         JSON Responses         • OAuth2 Token
                                              • Mercado Livre API
                                              • Firebird Database
                                              • Tray Icon
```

---

**Versão:** 0.2.0  
**Data:** 05/01/2026  
**Status:** ✅ Pronto para Produção

