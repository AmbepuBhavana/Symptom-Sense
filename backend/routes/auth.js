const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');

// Helper to sign JWT
function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'super_secret_symptomsense_jwt_key';
  return jwt.sign(
    {
      id: user._id || user.id,
      email: user.email,
      name: user.name,
      age: user.age,
      gender: user.gender
    },
    secret,
    { expiresIn: '7d' }
  );
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, age, gender } = req.body;

  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long' });
  }

  // Gender validation
  const validGenders = ['male', 'female', 'other', 'prefer_not_to_say'];
  let cleanedGender = 'prefer_not_to_say';
  if (gender && validGenders.includes(gender.toLowerCase())) {
    cleanedGender = gender.toLowerCase();
  }

  try {
    // Check if user exists
    const existingUsers = await db.findDocuments('users', { email: email.toLowerCase() });
    if (existingUsers && existingUsers.length > 0) {
      return res.status(400).json({ error: 'Email is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Save user document
    const userDoc = {
      name,
      email: email.toLowerCase(),
      passwordHash,
      age: age ? parseInt(age, 10) : null,
      gender: cleanedGender
    };

    const savedUser = await db.saveDocument('users', userDoc);

    // Generate JWT
    const token = generateToken(savedUser);

    // Prepare client user object (omit passwordHash)
    const userResponse = {
      id: savedUser._id,
      name: savedUser.name,
      email: savedUser.email,
      age: savedUser.age,
      gender: savedUser.gender,
      createdAt: savedUser.createdAt
    };

    return res.json({ token, user: userResponse });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const users = await db.findDocuments('users', { email: email.toLowerCase() });
    if (!users || users.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = users[0];

    // Compare password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    // Generate JWT
    const token = generateToken(user);

    // Prepare user response (omit passwordHash)
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      age: user.age,
      gender: user.gender,
      createdAt: user.createdAt
    };

    return res.json({ token, user: userResponse });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal Server Error', details: error.message });
  }
});

module.exports = router;
