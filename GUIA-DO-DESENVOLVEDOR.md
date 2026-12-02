# Guia do Desenvolvedor: Márcia Atelier

Guia prático para **mexer no sistema sem quebrar nada**. O [README](README.md) explica **o que é** o sistema e como rodar; este guia explica **como mudar**.

---

## 1. Mapa rápido: onde fica cada coisa

| Quero mexer em… | Arquivo |
|---|---|
| Tabelas do banco | `backend/sql/schema.sql` |
| Dados iniciais (produtos, ingredientes) | `backend/sql/seed.sql` |
| Conexão com o banco | `backend/src/config/db.js` |
| Rotas da API (uma por assunto) | `backend/src/routes/*.js` |
| Regra da produção diária | `backend/src/utils/production.js` |
| Validação dos dados | `backend/src/utils/validation.js` |
| Login e token (backend) | `backend/src/routes/auth.js` e `backend/src/middleware/auth.js` |
| Mensagens de erro e log | `backend/src/middleware/errorHandler.js` |
| Registro das rotas e entrega das telas | `backend/src/app.js` |
| Telas | `frontend/src/pages/*.js` |
| Menu lateral | `frontend/src/components/Layout.js` |
| Endereço das telas (/clientes, /pedidos…) | `frontend/src/App.js` |
| Chamadas à API (token, erro 401) | `frontend/src/api/client.js` |
| Visual (cores, tamanhos) | `frontend/src/index.css` |
| Testes | `backend/tests/` e `frontend/src/__tests__/` |
| CI e deploy | `.github/workflows/ci.yml` e `.github/workflows/deploy.yml` |

**Caminho de uma ação:** tela (`pages/`) → `api/client.js` → `app.js` → `routes/` → (`validation.js`) → banco. A resposta volta pelo mesmo caminho.

---

## 2. Comandos do dia a dia

| Comando | Pasta | O que faz |
|---|---|---|
| `iniciar.bat` | principal | liga o backend e o frontend (Windows) |
| `npm start` | backend / frontend | liga cada parte (API na porta 3001, telas na 3000) |
| `npm test` | backend / frontend | roda os testes |
| `npm run test:coverage` | backend / frontend | testes + cobertura (relatório em `coverage/lcov-report/index.html`) |
| `npm run seed` | backend | cria o banco, as tabelas e os dados iniciais |
| `npm run create-admin -- "Nome" email senha` | backend | cria um usuário de login |
| `npm run change-password -- email novaSenha` | backend | troca a senha (não dá para ver senhas: só o hash fica salvo) |
| `npm run test-data` | backend | cria clientes e pedidos de exemplo `[TESTE]` |
| `npm run test-data -- --limpar` | backend | apaga só os dados `[TESTE]` |

---

## 3. Receitas: como fazer as mudanças mais comuns

### 3.1 Adicionar um campo novo (ex.: `instagram` no cliente)

1. **Banco:** rodar `ALTER TABLE clients ADD COLUMN instagram VARCHAR(100) NULL;` no MySQL e acrescentar a coluna no `CREATE TABLE clients` do `schema.sql`.
2. **API** (`routes/clients.js`): incluir `instagram` no `req.body`, no `INSERT` (POST) e no `UPDATE` (PUT), sempre com `?`. O GET já devolve, porque usa `SELECT *`.
3. **Validação** (opcional, em `validation.js`): por exemplo, limitar o tamanho.
4. **Tela** (`pages/Clients.js`): acrescentar em `emptyForm`, em `handleEdit`, um `<input name="instagram">` no formulário e uma coluna na tabela.
5. **Testes:** `npm test` nos dois lados. Se possível, um teste novo para o campo.
6. **Online:** rodar o mesmo `ALTER TABLE` no banco do Azure **antes** do push (ver 5.3).

### 3.2 Criar uma rota nova na API

1. Criar (ou usar) um arquivo em `backend/src/routes/` com `router.use(authMiddleware)` no topo.
2. Cada rota tem `try/catch` e, no erro, `next(err)`. O `errorHandler` responde e registra no log.
3. Validar antes de gravar (`validation.js`) e responder `400` com `{ message }` se for inválido.
4. Se o arquivo for novo, registrar em `app.js`: `app.use('/api/novo', novoRoutes);`
5. Escrever o teste em `backend/tests/` (copiar o padrão de `clients.test.js`, com o banco simulado).

### 3.3 Criar uma tela nova

1. Criar `frontend/src/pages/NovaTela.js` (copiar o padrão de `Clients.js`: `useEffect` para carregar e `api.get/post`).
2. Registrar a rota em `App.js`, dentro de `<PrivateRoute><Layout>…</Layout></PrivateRoute>`.
3. Adicionar o link no menu em `components/Layout.js` (`<NavLink to="/nova">`).
4. Teste em `frontend/src/__tests__/` (copiar o padrão de `Clients.test.js`).

### 3.4 Mudar uma regra de validação

Editar a função em `backend/src/utils/validation.js` e ajustar o teste em `backend/tests/validation.test.js`. A mensagem devolvida aparece direto na tela (caixa vermelha).

### 3.5 Mudar a regra da produção

Editar `computeProductionForDate` em `backend/src/utils/production.js`. Os testes em `backend/tests/production.test.js` têm cenários com conta feita à mão: **atualize a conta esperada** se a regra mudar de propósito.

---

## 4. Antes de fazer commit

1. `npm test` no **backend** e no **frontend**: tudo verde?
2. `git status`: o `.env` **não** pode aparecer (ele está no `.gitignore`).
3. Commit com mensagem clara do que mudou e por quê.
4. `git push` e conferir a aba **Actions** do GitHub: **CI** e **Deploy no Azure** verdes.

O CI falha se a cobertura cair abaixo de **75% (backend)** ou **25% (frontend)**: código novo precisa de teste.

---

## 5. Produção (Azure)

**Endereço:** https://marcia-atelier-api-jm-h0hdavapd6fdgkcz.spaincentral-01.azurewebsites.net

| Recurso | Nome | Observação |
|---|---|---|
| Grupo de recursos | `marcia-atelier` | tudo fica aqui |
| App Service | `marcia-atelier-api-jm` | Linux, Node 24, plano F1 (gratuito), Spain Central |
| MySQL flexível | `marcia-atelier-db-jm` | B1ms, MySQL 8.4, SSL obrigatório, `time_zone = -03:00` |

### 5.1 Como o deploy acontece
`git push` na `main` → `deploy.yml` testa o backend e o frontend → compila as telas (`REACT_APP_API_URL=/api`) → copia para `backend/public` → publica no App Service. **Se um teste falhar, nada é publicado.** Também dá para rodar à mão: Actions → "Deploy no Azure" → **Run workflow**.

### 5.2 Configurações (o ".env" do Azure)
App Service → **Configurações → Variáveis de ambiente**: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `TZ=America/Sao_Paulo`, `SCM_DO_BUILD_DURING_DEPLOYMENT=false`. Mudar uma variável reinicia o app.

A chave de publicação usada pelo GitHub fica em **GitHub → Settings → Secrets → `AZURE_WEBAPP_PUBLISH_PROFILE`**. Se ela parar de funcionar, baixe um novo perfil de publicação no App Service e atualize o segredo.

### 5.3 Terminal do servidor (SSH)
App Service → **Ferramentas de Desenvolvimento → SSH → Ir**. Depois:
```
cd /home/site/wwwroot
npm run seed               (cria as tabelas, se o banco estiver vazio)
npm run create-admin -- "Nome" email senha
npm run change-password -- email novaSenha
```
⚠️ **Digite os comandos à mão.** Colar nesse terminal insere caracteres invisíveis (`^[[200~`), e dá "command not found".

Para alterar o banco online (ex.: `ALTER TABLE`), rode no SSH:
```
node -e "require('./src/config/db').query('ALTER TABLE clients ADD COLUMN instagram VARCHAR(100) NULL').then(()=>{console.log('ok');process.exit()})"
```

### 5.4 Ver erros em produção
App Service → **Monitoramento → Fluxo de log** (*Log stream*). Os erros aparecem como `[data] ERRO em MÉTODO /rota: mensagem`.

### 5.5 Voltar para a versão anterior
- `git revert <commit>` + `git push`: o pipeline publica a versão anterior; **ou**
- Actions → uma execução antiga do "Deploy no Azure" que funcionava → **Re-run jobs**.

Mudanças no banco **não** voltam sozinhas: desfaça à mão (ex.: `ALTER TABLE ... DROP COLUMN ...`).

---

## 6. Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Não consigo logar no sistema local | senha diferente da online (os bancos são separados) | `npm run change-password -- email novaSenha` |
| API não liga: "defina um JWT_SECRET forte" | `JWT_SECRET` vazio, curto ou de exemplo no `.env` | gerar: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ECONNREFUSED 3306` | MySQL desligado | ligar o serviço **MySQL80** no Windows |
| "Port 3000/3001 already in use" | o sistema já está rodando em outro terminal | fechar o outro terminal ou usar o que já está aberto |
| Tela fica voltando para o login | token vencido (8h) ou segredo trocado | entrar de novo |
| Data "de amanhã" depois das 21h (online) | servidor em UTC | conferir `TZ=America/Sao_Paulo` (App Service) e `time_zone=-03:00` (MySQL) |
| CI vermelho em `npm ci` | `package-lock.json` desatualizado ou versão de Node diferente | rodar `npm install` localmente, fazer commit do lock; Node 24 em todos os lugares |
| CI vermelho em testes ou cobertura | teste quebrado ou cobertura abaixo da meta | rodar `npm test` / `npm run test:coverage` localmente e corrigir |
| Primeiro acesso online lento | o plano gratuito "dorme" quando fica parado | esperar uns segundos (ou subir o plano para B1) |
| Erro 409 ao remover | o registro está em uso (ex.: cliente com pedidos) | é proposital: remova ou altere os pedidos antes |

---

## 7. Decisões do projeto (para não desfazer sem querer)

- **Uso interno:** não existe cadastro público nem filtro por usuário; todos da equipe veem os mesmos dados. Novos usuários só por `create-admin`.
- **Datas como texto `AAAA-MM-DD`** (`dateStrings: true` e `toDateString`): evita erro de fuso horário. Não troque por `toISOString()`.
- **Preço do item gravado no pedido** (`unit_price`): mudar o preço do produto não altera pedidos antigos.
- **Telas e API no mesmo servidor online:** o Static Web Apps não estava disponível nas regiões permitidas da assinatura de estudante.
- **Validação antes da transação:** dado inválido nem abre conexão com o banco.
- **Banco simulado nos testes:** os testes não precisam de MySQL e rodam no CI.

## 8. Melhorias planejadas
Ver as **Issues** do repositório (ex.: detalhes do pedido sem "Editar" e histórico de pedidos por cliente).
