const jwt = require('jsonwebtoken');

// 简单起见直接写在代码里，实际生产环境应该放到 .env 或者环境变量中
const secretKey = 'dudu_canteen_super_secret_key_2026'; 

function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ success: false, message: '未提供认证 Token，请先登录' });
  }

  jwt.verify(token, secretKey, (err, user) => {
    if (err) {
      return res.status(401).json({ success: false, message: 'Token 无效或已过期，请重新登录' });
    }
    req.user = user;
    next();
  });
}

function isAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: '权限不足：需要管理员权限' });
  }
}

module.exports = { verifyToken, isAdmin, secretKey };
