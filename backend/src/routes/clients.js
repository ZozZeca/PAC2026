// Rotas de clientes (/api/clients): listar/buscar, ver um, criar, editar e remover.
// Todas exigem login (authMiddleware). Consultas usam ? (proteção contra SQL injection).
const express = require('express');
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth');
const { validateClient } = require('../utils/validation');

const router = express.Router();
// PASSO 2: confere se a pessoa está logada (vale para todas as rotas deste arquivo)
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    let sql = 'SELECT * FROM clients';
    const params = [];
    // busca opcional por nome, telefone ou email
    if (search) {
      sql += ' WHERE name LIKE ? OR phone LIKE ? OR email LIKE ?';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    sql += ' ORDER BY name ASC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err); // o tratador de erros central (middleware/errorHandler.js) responde
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Cliente não encontrado.' });
    res.json(rows[0]);
  } catch (err) {
    next(err); // o tratador de erros central (middleware/errorHandler.js) responde
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, phone, email, address, notes } = req.body;
    // PASSO 3: confere os dados (sem nome, recusa com erro 400)
    const erro = validateClient(req.body);
    if (erro) return res.status(400).json({ message: erro });

    // PASSO 4: grava no banco; os ? protegem contra SQL injection
    const [result] = await pool.query(
      'INSERT INTO clients (name, phone, email, address, notes) VALUES (?, ?, ?, ?, ?)',
      [name, phone || null, email || null, address || null, notes || null]
    );
    // PASSO 5: responde para a tela que o cliente foi criado (201)
    res.status(201).json({ id: result.insertId, name, phone, email, address, notes });
  } catch (err) {
    next(err); // o tratador de erros central (middleware/errorHandler.js) responde
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { name, phone, email, address, notes } = req.body;
    const erro = validateClient(req.body);
    if (erro) return res.status(400).json({ message: erro });

    await pool.query(
      'UPDATE clients SET name = ?, phone = ?, email = ?, address = ?, notes = ? WHERE id = ?',
      [name, phone || null, email || null, address || null, notes || null, req.params.id]
    );
    res.json({ id: Number(req.params.id), name, phone, email, address, notes });
  } catch (err) {
    next(err); // o tratador de erros central (middleware/errorHandler.js) responde
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (err) {
    next(err); // o tratador de erros central (middleware/errorHandler.js) responde
  }
});

module.exports = router;
