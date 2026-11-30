# Márcia Atelier de Bolos & Macarons

**Sistema de Gestão de Pedidos e Planejamento de Produção para Confeitarias Artesanais**

Projeto desenvolvido por **José Marcos Zoz Marques**, do curso de Engenharia de Software do Centro Universitário Católica de Santa Catarina (Disciplina de Portfólio).

[![CI](https://github.com/ZozZeca/PAC2026/actions/workflows/ci.yml/badge.svg)](https://github.com/ZozZeca/PAC2026/actions/workflows/ci.yml)
[![Deploy no Azure](https://github.com/ZozZeca/PAC2026/actions/workflows/deploy.yml/badge.svg)](https://github.com/ZozZeca/PAC2026/actions/workflows/deploy.yml)

**Sistema online:** https://marcia-atelier-api-jm-h0hdavapd6fdgkcz.spaincentral-01.azurewebsites.net

> O sistema é de **uso interno** da confeitaria: só a equipe tem login. Não existe cadastro público.

---

## O problema

Confeitarias artesanais costumam controlar pedidos em anotações ou planilhas. Por isso fica difícil saber **o que produzir em cada dia** e **quais ingredientes comprar**, e isso gera atrasos e desperdício.

## A solução

Um sistema web onde a confeitaria cadastra **clientes**, **ingredientes** (com estoque), **produtos** (com receita e dias de antecedência) e **pedidos** (com data de entrega). A partir disso, o sistema **calcula sozinho a produção de cada dia**:

1. Para a data escolhida, cada produto é produzido `N` dias antes da entrega (a antecedência). Então o sistema procura os pedidos com **entrega = data de produção + antecedência**.
2. Soma as quantidades pedidas de cada produto, ignorando os pedidos **cancelados**.
3. Multiplica pela **receita** e soma os ingredientes iguais entre produtos diferentes.
4. Compara com o **estoque** e mostra **o que falta comprar**.

*Exemplo: o bolo de morango tem 2 dias de antecedência. Três bolos para entregar na sexta entram na produção de quarta. Cada bolo usa 0,5 kg de morango, então são 1,5 kg. Com 1 kg em estoque, faltam 0,5 kg.*

A regra fica em `backend/src/utils/production.js` (`computeProductionForDate`).

## Funcionalidades

| Módulo | O que faz |
|---|---|
| Login | autenticação com JWT; todas as telas e rotas da API são protegidas |
| Dashboard | produção do dia, próximos pedidos e faturamento estimado |
| Clientes | cadastro, edição, busca e remoção (cliente com pedidos não pode ser removido) |
| Produtos & Receitas | preço, unidade, antecedência e receita (ingredientes por unidade) |
| Pedidos | cliente, itens, data de entrega e status (pendente, em produção, concluído, cancelado) |
| Produção Diária | o cálculo acima, com destaque para os ingredientes em falta |

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React 18, React Router 6, Axios |
| Backend | Node.js 24, Express 4, JWT (jsonwebtoken), bcryptjs |
| Banco de dados | MySQL 8 (mysql2, com consultas parametrizadas) |
| Testes | Jest, Supertest (backend), React Testing Library (frontend) |
| CI/CD | GitHub Actions |
| Hospedagem | Microsoft Azure (App Service + Azure Database for MySQL) |

## Arquitetura

```
Navegador (React)
      │  HTTPS
      ▼
Azure App Service (Node.js + Express) ── entrega as telas e responde em /api
      │  conexão criptografada (SSL)
      ▼
Azure Database for MySQL (servidor flexível)
```

- **Telas e API no mesmo servidor:** no deploy, o React é compilado e copiado para `backend/public`. O Express entrega as telas e responde à API em `/api`. Por isso existe um único endereço e não é preciso configurar CORS em produção.
- **Backend em camadas:** `routes/` (rotas por recurso), `middleware/` (autenticação e tratamento de erros), `utils/` (regra de produção e validações), `config/` (conexão com o banco).
- **Banco:** 7 tabelas (`users`, `clients`, `ingredients`, `products`, `recipe_items`, `orders`, `order_items`), em `backend/sql/schema.sql`.

## Segurança

- Senhas guardadas só como **hash (bcrypt)**, nunca em texto.
- **JWT** com segredo forte e obrigatório: o servidor não liga se o segredo for vazio, curto ou o valor de exemplo.
- Todas as rotas (exceto login e health) passam pelo **middleware de autenticação**.
- **SQL parametrizado** (`?`) em todas as consultas, contra SQL injection.
- **Sem cadastro público** de usuários: eles são criados só por quem tem acesso ao servidor.
- Segredos ficam em **variáveis de ambiente** (`.env` local, *App settings* no Azure, *Secrets* no GitHub), nunca no código.

## Validação e tratamento de erros

- `backend/src/utils/validation.js` valida os dados **antes** de gravar: campos obrigatórios, email, datas reais (31/02 não passa), quantidades e preços não negativos, status válidos e ingrediente repetido na receita.
- `backend/src/middleware/errorHandler.js` centraliza os erros: registra no log (data, método e rota), traduz erros conhecidos do MySQL para mensagens claras (ex.: 409 ao remover cliente com pedidos) e **não expõe detalhes técnicos**.
- Criar e editar pedidos e produtos usa **transação** (`commit`/`rollback`): ou grava tudo, ou nada.

## Testes

| Parte | Testes | Cobertura de linhas | Meta |
|---|---|---|---|
| Backend | 91 | ~93% | 75% |
| Frontend | 17 | ~38% | 25% |

O banco é **simulado (mock)** nos testes, então eles rodam sem MySQL. O CI **falha** se a cobertura ficar abaixo da meta.

```
cd backend
npm test                # roda os testes
npm run test:coverage   # testes + relatório de cobertura

cd frontend
npm test
npm run test:coverage
```

## CI/CD (GitHub Actions)

- **`ci.yml`**, a cada push ou pull request na `main`: instala, testa com cobertura o backend e o frontend, e compila o frontend.
- **`deploy.yml`**, a cada push na `main` que mude o sistema: testa tudo, compila as telas e **publica no Azure**. Se algum teste falhar, nada é publicado.

## Deploy (Azure)

- **Região:** Spain Central. A assinatura *Azure for Students* restringe as regiões permitidas, e o MySQL não estava disponível para estudantes no Brazil South.
- **App Service:** Linux, Node 24 LTS, plano gratuito F1. As configurações ficam em *App settings*: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `TZ=America/Sao_Paulo`.
- **MySQL flexível:** B1ms; aceita conexão só de serviços do Azure e exige SSL.
- **Criação das tabelas online:** pelo terminal SSH do App Service, com `npm run seed` e `npm run create-admin`.

## Como rodar no computador

**Pré-requisitos:** Node.js 24 e MySQL 8 rodando na porta 3306.

**Backend:**
```
cd backend
npm install
copy .env.example .env          (edite com a senha do seu MySQL e um JWT_SECRET forte)
npm run seed                    (cria o banco, as tabelas e dados iniciais)
npm run create-admin -- "Márcia" marcia@atelier.com UMA-SENHA-FORTE
npm start                       (API em http://localhost:3001)
```

**Frontend:**
```
cd frontend
npm install
npm start                       (telas em http://localhost:3000)
```

No Windows, o `iniciar.bat` abre o backend e o frontend de uma vez.

**Outros comandos do backend:**

| Comando | O que faz |
|---|---|
| `npm run test-data` | cria clientes e pedidos de exemplo marcados com `[TESTE]` (`-- --limpar` remove) |
| `npm run change-password -- email novaSenha` | troca a senha de um usuário |

## Estrutura de pastas

```
backend/
  src/
    app.js            monta o Express (rotas, erros, telas)
    server.js         liga o servidor (confere o JWT_SECRET)
    config/db.js      conexão com o MySQL
    middleware/       auth.js (JWT) e errorHandler.js
    routes/           auth, clients, ingredients, products, orders, production, dashboard
    utils/            production.js (regra principal), validation.js e scripts
  sql/                schema.sql e seed.sql
  tests/              testes do backend
frontend/
  src/
    pages/            Login, Dashboard, Clients, Orders, Products, Production
    components/       Layout (menu) e PrivateRoute (proteção das telas)
    context/          AuthContext (login/logout)
    api/client.js     Axios com o token em todas as requisições
    __tests__/        testes do frontend
.github/workflows/    ci.yml e deploy.yml
```
