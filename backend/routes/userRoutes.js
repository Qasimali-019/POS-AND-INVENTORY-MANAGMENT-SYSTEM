import express from 'express';
import { getUsers, createUser, updateUser, deleteUser,changePassword } from '../controllers/userController.js';
import { requireAuth, requireAdmin } from '../middlewares/authMiddleware.js';
import { getMe } from '../controllers/userController.js';

const router = express.Router();

router.get('/me', requireAuth, getMe);
router.get('/', requireAuth, requireAdmin, getUsers);
router.post('/', requireAuth, requireAdmin, createUser);
router.put('/:id', requireAuth, requireAdmin, updateUser);
router.put('/:id/password', requireAuth, changePassword); 
router.delete('/:id', requireAuth, requireAdmin, deleteUser);

export default router;