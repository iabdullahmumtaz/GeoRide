import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import rideRoutes from './routes/rides.js';
import { setupSocket } from './socket/index.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5019', methods: ['GET', 'POST'] },
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5019' }));
app.use(express.json());

app.get('/api/health', (_, res) => res.json({ ok: true, service: 'GeoRide' }));
app.use('/api/auth', authRoutes);
app.use('/api/rides', rideRoutes);

setupSocket(io);
app.set('io', io);

const PORT = process.env.PORT || 6019;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/georide';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    server.listen(PORT, () => console.log(`GeoRide API on :${PORT}`));
  })
  .catch((err: Error) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
