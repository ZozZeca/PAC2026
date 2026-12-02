// Middleware de autenticação: roda ANTES das rotas protegidas.
// Confere o token JWT do cabeçalho "Authorization: Bearer <token>". Sem token válido: 401.
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token não informado.' });
  }

  const token = header.split(' ')[1];
  try {
    // confere a assinatura e a validade (8h); se falhar, cai no catch
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // guarda quem está logado para as rotas usarem (req.user)
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido ou expirado.' });
  }
}

module.exports = authMiddleware;
