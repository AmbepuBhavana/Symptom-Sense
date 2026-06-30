const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
  const authHeader = req.header('Authorization');

  if (!authHeader) {
    return res.status(401).json({ error: 'Unauthorized', details: 'No authorization token provided' });
  }

  // Expect Bearer <token>
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Unauthorized', details: 'Authorization format is Bearer <token>' });
  }

  const token = parts[1];

  try {
    const secret = process.env.JWT_SECRET || 'super_secret_symptomsense_jwt_key';
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // Contains id, email, name, age, gender, etc.
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized', details: 'Invalid or expired token' });
  }
};
