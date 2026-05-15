import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import productRoutes from './routes/productRoutes.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from './routes/authRoutes.js';
import salesRoutes from './routes/salesRoutes.js';

import http from 'http';
import { Server } from 'socket.io';

dotenv.config();

const app = express();

const server = http.createServer(app);
export const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:5173',
      'http://localhost:5174'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const port = process.env.PORT || 5000;

// ✅ Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:8080'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));
app.use(express.json());

// ✅ Routes
app.use('/api/products', productRoutes);
app.use('/api/users', userRoutes);   // ✅ Suggest: Use '/api/users'
app.use('/api/auth', authRoutes);    // ✅ Suggest: Use '/api/auth'
app.use('/api/sales', salesRoutes); // ✅ Suggest: Use '/api/sales'



app.get('/', (req, res) => {
  res.send('POS Backend API is running ✅');
});

// ✅ Start Server
server.listen(port, '0.0.0.0', () => {
  console.log(`✅ Server running at http://0.0.0.0:${port}`);
});