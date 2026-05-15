import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { sql, sqlConfig } from '../db.js';

export const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    await sql.connect(sqlConfig);

    // 🔒 Step 1: Find user by username
    const result = await sql.query`
      SELECT * FROM Users WHERE Username = ${username} AND IsActive = 1
    `;

    const user = result.recordset[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials or account is inactive' });
    }

    // 🔒 Step 2: Compare password with hash
    const isMatch = await bcrypt.compare(password, user.PasswordHash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // ✅ Step 3: Update login activity
    await sql.query`
      UPDATE Users 
      SET LastLogin = ${new Date().toISOString()}, IsOnline = 1, UpdatedAt = GETDATE()
      WHERE Id = ${user.Id}
    `;

    // 🔐 Step 4: Generate JWT
    const token = jwt.sign(
      { id: user.Id, username: user.Username, role: user.Role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      message: 'Login successful',
      user: {
        id: user.Id,
        username: user.Username,
        role: user.Role,
      },
      token
    });

  } catch (err) {
    console.error('❌ Login error:', err.message);
    res.status(500).json({ error: 'Login failed', message: err.message });
  }
};