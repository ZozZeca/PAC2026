// Testes da entrega das telas (frontend) pelo mesmo servidor da API.
// Criamos uma pasta temporária com um index.html "de mentira" no lugar do build do React.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

process.env.JWT_SECRET = 'segredo-so-para-teste';
jest.mock('../src/config/db', () => ({ query: jest.fn(), getConnection: jest.fn() }));

let app;
let pastaTemporaria;

beforeAll(() => {
  pastaTemporaria = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
  fs.writeFileSync(path.join(pastaTemporaria, 'index.html'), '<html>Tela do React</html>');
  fs.writeFileSync(path.join(pastaTemporaria, 'logo.txt'), 'arquivo estático');
  process.env.FRONTEND_BUILD_DIR = pastaTemporaria;
  // carrega o app de novo, agora "enxergando" a pasta do frontend
  jest.isolateModules(() => {
    app = require('../src/app');
  });
});

afterAll(() => {
  delete process.env.FRONTEND_BUILD_DIR;
  fs.rmSync(pastaTemporaria, { recursive: true, force: true });
});

test('a página inicial entrega o index.html do React', async () => {
  const resposta = await request(app).get('/');
  expect(resposta.status).toBe(200);
  expect(resposta.text).toContain('Tela do React');
});

test('um endereço de tela (ex.: /clientes) também entrega o index.html', async () => {
  const resposta = await request(app).get('/clientes');
  expect(resposta.status).toBe(200);
  expect(resposta.text).toContain('Tela do React');
});

test('arquivos estáticos são entregues direto', async () => {
  const resposta = await request(app).get('/logo.txt');
  expect(resposta.text).toBe('arquivo estático');
});

test('rotas da API continuam sendo da API (não devolvem a tela)', async () => {
  const saude = await request(app).get('/api/health');
  expect(saude.body).toEqual({ status: 'ok' });

  const inexistente = await request(app).get('/api/nao-existe');
  expect(inexistente.status).toBe(404);
  expect(inexistente.body.message).toBe('Rota não encontrada.');
});
