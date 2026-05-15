import { sql, sqlConfig } from '../db.js';
import { pool } from '../db.js';
import bcrypt from 'bcrypt';

// List all users (admin only)
export const getUsers = async (req, res) => {
  try {
    await sql.connect(sqlConfig);
    const result = await sql.query`SELECT Id, Username, Role, IsActive, CreatedAt, LastLogin, IsOnline FROM Users`;
    res.json(result.recordset);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// Create user (admin only)
export const createUser = async (req, res) => {
  const { username, password, role, isActive } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    await sql.connect(sqlConfig);
    await sql.query`
      INSERT INTO Users (Id, Username, PasswordHash, Role, IsActive, CreatedAt, UpdatedAt)
      VALUES (NEWID(), ${username}, ${passwordHash}, ${role}, ${isActive}, GETDATE(), GETDATE())
    `;
    res.status(201).json({ message: 'User created' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user' });
  }
};

// Update user (admin only)
export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { username, password, role, isActive } = req.body;
  let passwordHash = null;
  try {
    await sql.connect(sqlConfig);

    const setClauses = [
      'Username = @username',
      'Role = @role',
      'IsActive = @isActive',
      'UpdatedAt = GETDATE()'
    ];

    const request = pool.request()
      .input('username', sql.NVarChar, username)
      .input('role', sql.NVarChar, role)
      .input('isActive', sql.Bit, isActive)
      .input('id', sql.UniqueIdentifier, id);

    if (password && password.length >= 6) {
      passwordHash = await bcrypt.hash(password, 10);
      setClauses.push('PasswordHash = @passwordHash');
      request.input('passwordHash', sql.NVarChar, passwordHash);
    }

    const query = `
      UPDATE Users
      SET ${setClauses.join(', ')}
      WHERE Id = @id
    `;

    await request.query(query);

    res.json({ message: 'User updated' });
  } catch (err) {
    console.error('Failed to update user:', err);
    res.status(500).json({ error: 'Failed to update user', details: err.message });
  }
};

// Change password (user self-service)
export const changePassword = async (req, res) => {
  const { id } = req.params;
  const { currentPassword, newPassword } = req.body;
  const requester = req.user; // assuming JWT middleware sets req.user

  try {
    await sql.connect(sqlConfig);

    // Get the user whose password is being changed
    const result = await sql.query`SELECT PasswordHash FROM Users WHERE Id = ${id}`;
    const user = result.recordset[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If the requester is not admin and not the user themselves, deny
    if (requester.role !== 'admin' && requester.id !== id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // If the requester is the user themselves, require currentPassword
    if (requester.id === id) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.PasswordHash);
      if (!isMatch) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
    }

    // If admin, skip currentPassword check

    // Update password
    const newHash = await bcrypt.hash(newPassword, 10);
    await sql.query`
      UPDATE Users
      SET PasswordHash = ${newHash}, UpdatedAt = GETDATE()
      WHERE Id = ${id}
    `;
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update password' });
  }
};

// Delete user (admin only)
export const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    await sql.connect(sqlConfig);
    await sql.query`DELETE FROM Users WHERE Id = ${id}`;
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete user' });
  }
};


export const getMe = async (req, res) => {
  const userId = req.user.id; // assuming JWT middleware sets req.user
  try {
    await sql.connect(sqlConfig);
    const result = await sql.query`SELECT Id, Username, Role, IsActive, CreatedAt, LastLogin, IsOnline FROM Users WHERE Id = ${userId}`;
    const user = result.recordset[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
};