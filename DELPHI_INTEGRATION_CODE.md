# Integração Delphi ↔ Electron - Código de Exemplo

## 📋 Visão Geral
O Electron roda como serviço em background (tray icon) na porta `5555`. O Delphi faz chamadas HTTP REST para controlar a aplicação.

---

## 🔗 Endpoints Disponíveis

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `POST` | `/api/window/show` | Abre a janela do Electron |
| `POST` | `/api/window/hide` | Minimiza a janela |
| `GET` | `/api/items/list` | Lista itens do Mercado Livre |
| `POST` | `/api/items/create` | Cria novo item |
| `GET` | `/api/config` | Retorna configuração |
| `GET` | `/` | Health check |

---

## 💻 Exemplo 1: Delphi 7 (Usando WinINet)

```pascal
uses
  WinINet, SysUtils, Classes, Forms, StdCtrls;

type
  THttpHelper = class
  private
    FInternetHandle: HINTERNET;
    FConnectHandle: HINTERNET;
    FRequestHandle: HINTERNET;
  public
    constructor Create;
    destructor Destroy; override;
    function PostRequest(const URL: string; const JsonData: string): string;
    function GetRequest(const URL: string): string;
  end;

implementation

constructor THttpHelper.Create;
begin
  inherited;
  FInternetHandle := InternetOpen(
    'DelphiHTTPClient/1.0',
    INTERNET_OPEN_TYPE_DIRECT,
    nil, nil, 0
  );
end;

destructor THttpHelper.Destroy;
begin
  if FRequestHandle <> nil then
    InternetCloseHandle(FRequestHandle);
  if FConnectHandle <> nil then
    InternetCloseHandle(FConnectHandle);
  if FInternetHandle <> nil then
    InternetCloseHandle(FInternetHandle);
  inherited;
end;

function THttpHelper.PostRequest(const URL: string; const JsonData: string): string;
var
  DataToSend: PAnsiChar;
  BytesWritten: DWORD;
  BytesRead: DWORD;
  Response: AnsiString;
  Buffer: array[0..4095] of AnsiChar;
  RequestHandle: HINTERNET;
  AcceptTypes: array[0..1] of PAnsiChar;
begin
  Result := '';
  
  FConnectHandle := InternetConnect(
    FInternetHandle,
    'localhost',
    5555,
    nil, nil,
    INTERNET_SERVICE_HTTP,
    0, 0
  );
  
  if FConnectHandle = nil then
    raise Exception.Create('Falha ao conectar com servidor HTTP');

  AcceptTypes[0] := 'application/json';
  AcceptTypes[1] := nil;

  RequestHandle := HttpOpenRequest(
    FConnectHandle,
    'POST',
    PAnsiChar(AnsiString(URL)),
    'HTTP/1.1',
    nil,
    @AcceptTypes,
    INTERNET_FLAG_RELOAD,
    0
  );

  if RequestHandle = nil then
    raise Exception.Create('Falha ao criar request HTTP');

  DataToSend := PAnsiChar(AnsiString(JsonData));

  if not HttpSendRequest(
    RequestHandle,
    'Content-Type: application/json'#13#10,
    Length('Content-Type: application/json'#13#10),
    DataToSend,
    Length(JsonData)
  ) then
    raise Exception.Create('Falha ao enviar request HTTP');

  Response := '';
  repeat
    if InternetReadFile(RequestHandle, @Buffer, SizeOf(Buffer), BytesRead) then
    begin
      if BytesRead > 0 then
        Response := Response + Copy(Buffer, 1, BytesRead);
    end
    else
      Break;
  until BytesRead = 0;

  InternetCloseHandle(RequestHandle);
  Result := string(Response);
end;

function THttpHelper.GetRequest(const URL: string): string;
var
  BytesRead: DWORD;
  Response: AnsiString;
  Buffer: array[0..4095] of AnsiChar;
  RequestHandle: HINTERNET;
  AcceptTypes: array[0..1] of PAnsiChar;
begin
  Result := '';
  
  FConnectHandle := InternetConnect(
    FInternetHandle,
    'localhost',
    5555,
    nil, nil,
    INTERNET_SERVICE_HTTP,
    0, 0
  );

  AcceptTypes[0] := 'application/json';
  AcceptTypes[1] := nil;

  RequestHandle := HttpOpenRequest(
    FConnectHandle,
    'GET',
    PAnsiChar(AnsiString(URL)),
    'HTTP/1.1',
    nil,
    @AcceptTypes,
    INTERNET_FLAG_RELOAD,
    0
  );

  if not HttpSendRequest(RequestHandle, nil, 0, nil, 0) then
    raise Exception.Create('Falha ao enviar GET request');

  Response := '';
  repeat
    if InternetReadFile(RequestHandle, @Buffer, SizeOf(Buffer), BytesRead) then
    begin
      if BytesRead > 0 then
        Response := Response + Copy(Buffer, 1, BytesRead);
    end
    else
      Break;
  until BytesRead = 0;

  InternetCloseHandle(RequestHandle);
  Result := string(Response);
end;

// ============================================================
// EXEMPLO DE USO NO SEU FORMULÁRIO
// ============================================================

procedure TForm1.BtnAbrirMercadoLivreClick(Sender: TObject);
var
  HttpHelper: THttpHelper;
  Response: string;
begin
  HttpHelper := THttpHelper.Create;
  try
    // Abre a janela do Electron
    Response := HttpHelper.PostRequest('/api/window/show', '{}');
    ShowMessage('Resposta: ' + Response);
  finally
    FreeAndNil(HttpHelper);
  end;
end;

procedure TForm1.BtnListarItensClick(Sender: TObject);
var
  HttpHelper: THttpHelper;
  Response: string;
begin
  HttpHelper := THttpHelper.Create;
  try
    // Lista itens do Mercado Livre
    Response := HttpHelper.GetRequest('/api/items/list');
    ShowMessage('Itens: ' + Response);
  finally
    FreeAndNil(HttpHelper);
  end;
end;

procedure TForm1.BtnCriarItemClick(Sender: TObject);
var
  HttpHelper: THttpHelper;
  JsonData: string;
  Response: string;
begin
  HttpHelper := THttpHelper.Create;
  try
    // Cria novo item
    JsonData := '{'
      + '"title":"Produto Teste",'
      + '"price":100.50,'
      + '"quantity":5,'
      + '"category_id":"MLB5672",'
      + '"brand":"MeuBrand",'
      + '"gtin":"1234567890123",'
      + '"description":"Descrição do produto"'
      + '}';
    
    Response := HttpHelper.PostRequest('/api/items/create', JsonData);
    ShowMessage('Item criado: ' + Response);
  finally
    FreeAndNil(HttpHelper);
  end;
end;
```

---

## 🔧 Exemplo 2: Delphi 10+ (Usando TIdHTTP - Indy)

```pascal
uses
  IdHTTP, IdSSLOpenSSL, SysUtils, Classes, StdCtrls, Forms;

// INSTALAR INDY 10 via GetIt ou Manually

procedure TForm1.BtnAbrirMercadoLivreClick(Sender: TObject);
var
  HttpClient: TIdHTTP;
  JsonData: string;
  Response: string;
begin
  HttpClient := TIdHTTP.Create(nil);
  try
    HttpClient.Request.ContentType := 'application/json';
    
    JsonData := '{}';
    Response := HttpClient.Post('http://localhost:5555/api/window/show', TStringStream.Create(JsonData));
    
    ShowMessage('Sucesso! Resposta: ' + Response);
  except
    on E: Exception do
      ShowMessage('Erro ao conectar: ' + E.Message);
  end;
  FreeAndNil(HttpClient);
end;

procedure TForm1.BtnListarItensClick(Sender: TObject);
var
  HttpClient: TIdHTTP;
  Response: string;
begin
  HttpClient := TIdHTTP.Create(nil);
  try
    Response := HttpClient.Get('http://localhost:5555/api/items/list');
    ShowMessage('Itens encontrados: ' + Response);
  except
    on E: Exception do
      ShowMessage('Erro: ' + E.Message);
  end;
  FreeAndNil(HttpClient);
end;

procedure TForm1.BtnCriarItemClick(Sender: TObject);
var
  HttpClient: TIdHTTP;
  JsonData: string;
  Response: string;
  JsonStream: TStringStream;
begin
  HttpClient := TIdHTTP.Create(nil);
  HttpClient.Request.ContentType := 'application/json';
  
  try
    JsonData := '{'
      + '"title":"Produto Teste",'
      + '"price":100.50,'
      + '"quantity":5,'
      + '"category_id":"MLB5672",'
      + '"brand":"MeuBrand",'
      + '"gtin":"1234567890123",'
      + '"description":"Descrição do produto"'
      + '}';
    
    JsonStream := TStringStream.Create(JsonData, TEncoding.UTF8);
    Response := HttpClient.Post('http://localhost:5555/api/items/create', JsonStream);
    FreeAndNil(JsonStream);
    
    ShowMessage('Item criado com sucesso!');
  except
    on E: Exception do
      ShowMessage('Erro ao criar item: ' + E.Message);
  end;
  FreeAndNil(HttpClient);
end;
```

---

## 🔌 Exemplo 3: PowerShell / C# (para testes)

### PowerShell:
```powershell
# Abrir Electron
$response = Invoke-WebRequest -Uri "http://localhost:5555/api/window/show" `
  -Method POST `
  -ContentType "application/json" `
  -Body "{}"

Write-Host "Resposta:" $response.Content

# Listar itens
$items = Invoke-WebRequest -Uri "http://localhost:5555/api/items/list" `
  -Method GET | ConvertFrom-Json

Write-Host "Total de itens:" $items.data.items.Count
```

### C#:
```csharp
using System;
using System.Net.Http;
using System.Threading.Tasks;

class Program
{
    static async Task Main()
    {
        using (HttpClient client = new HttpClient())
        {
            // Abre Electron
            var response = await client.PostAsync(
                "http://localhost:5555/api/window/show",
                new StringContent("{}", System.Text.Encoding.UTF8, "application/json")
            );
            
            Console.WriteLine("Status: " + response.StatusCode);
            Console.WriteLine("Body: " + await response.Content.ReadAsStringAsync());
        }
    }
}
```

---

## 📝 Fluxo de Integração Recomendado

1. **No Delphi**: Usuário clica em "Integração Mercado Livre"
2. **Delphi chama**: `POST http://localhost:5555/api/window/show`
3. **Electron**: Abre janela e fica em primeiro plano
4. **Usuário**: 
   - Configura credenciais (primeira vez)
   - Gerencia itens (listar, criar, atualizar preços)
5. **Usuário fecha** a janela do Electron (click no X ou minimiza)
6. **Electron**: Volta para tray icon (background)
7. **Delphi**: Continua funcionando normalmente

---

## ⚙️ Checklist de Teste

- [ ] Electron está rodando em background (ícone na bandeja)
- [ ] Servidor HTTP escuta na porta 5555
- [ ] `curl http://localhost:5555/` retorna status ok
- [ ] Botão no Delphi faz POST para `/api/window/show`
- [ ] Janela do Electron abre quando Delphi chama
- [ ] Dados são salvos após fechar Electron
- [ ] Token de acesso é renovado automaticamente

---

## 🚀 Deploy em Produção

1. Copiar `Mercado Livre CLI.exe` para pasta no servidor/computador do cliente
2. Criar atalho na Inicialização do Windows para `"Mercado Livre CLI.exe" --start-minimized`
3. O Electron rodará automaticamente ao ligar a máquina
4. Delphi pode chamar HTTP em qualquer momento

---
