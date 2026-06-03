const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

/**
 * Register a new user (mahasiswa or dosen).
 * @param {import('express').Request} req - Request with body { nim_nip, nama, email, password, role }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const register = async (req, res) => {
  const { nim_nip, nama, email, password, role } = req.body;

  if (!nim_nip || !nama || !email || !password || !role) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  if (!['mahasiswa', 'dosen'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await db.query(
      `INSERT INTO users (nim_nip, nama, email, password_hash, role) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING id, nim_nip, nama, email, role, created_at`,
      [nim_nip, nama, email, hashedPassword, role]
    );

    return res.status(201).json({
      message: 'User registered successfully',
      user: result.rows[0],
    });
  } catch (error) {
    console.error('Registration error:', error);
    if (error.code === '23505') { // unique violation
      return res.status(400).json({ message: 'NIM/NIP or Email already registered' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Login user and return JWT token.
 * @param {import('express').Request} req - Request with body { email, password }
 * @param {import('express').Response} res - Response
 * @returns {Promise<import('express').Response>}
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        nim_nip: user.nim_nip,
        nama: user.nama,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        nim_nip: user.nim_nip,
        nama: user.nama,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  register,
  login,
};
