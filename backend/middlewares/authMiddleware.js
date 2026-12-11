const jwt = require('jsonwebtoken');

function getSecret() {
  return process.env.JWT_SECRET;
}

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No autenticado: falta token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, getSecret());
    return next();
  } catch {
    return res.status(401).json({ message: 'Token inválido o expirado' });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.tipo_usuario)) {
      return res.status(403).json({ message: 'No tienes permisos para esta acción' });
    }
    return next();
  };
}

module.exports = { verifyToken, authorizeRoles };