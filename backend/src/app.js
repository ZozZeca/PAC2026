require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const clientsRoutes = require('./routes/clients');
const productsRoutes = require('./routes/products');
const ingredientsRoutes = require('./routes/ingredients');
const ordersRoutes = require('./routes/orders');
const productionRoutes = require('./routes/production');
const dashboardRoutes = require('./routes/dashboard');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/ingredients', ingredientsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/production', productionRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Telas (frontend) no mesmo servidor da API.
// No deploy, o GitHub Actions compila o React (npm run build) e copia o resultado
// para backend/public. Se a pasta existir, o Express entrega as telas.
// No computador local ela não existe: lá o frontend roda separado, na porta 3000.
const frontendDir = process.env.FRONTEND_BUILD_DIR || path.join(__dirname, '..', 'public');
if (fs.existsSync(path.join(frontendDir, 'index.html'))) {
  app.use(express.static(frontendDir));
  // Qualquer endereço que não seja da API (ex.: /clientes, /pedidos) devolve o index.html,
  // e o React Router decide qual tela mostrar.
  app.get(/^\/(?!api(\/|$)).*/, (req, res) => {
    res.sendFile(path.join(frontendDir, 'index.html'));
  });
}

app.use((req, res) => {
  res.status(404).json({ message: 'Rota não encontrada.' });
});

// Tratador de erros central: registra no log e responde com uma mensagem clara.
app.use(errorHandler);

// Exporta o app sem ligar o servidor. Quem liga é o server.js.
// Assim os testes conseguem usar o app sem abrir a porta 3001.
module.exports = app;
