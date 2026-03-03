import express, { type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

const signToken = (user: { _id: unknown; role: string }) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '7d' });

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, vehicle } = req.body as {
      name?: string; email?: string; password?: string; role?: string; vehicle?: string;
    };
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password required' });
      return;
    }
    const exists = await User.findOne({ email });
    if (exists) {
      res.status(400).json({ error: 'Email already registered' });
      return;
    }
    const user = await User.create({
      name, email, password,
      role: role === 'driver' ? 'driver' : 'rider',
      vehicle: vehicle || '',
    });
    res.status(201).json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, vehicle: user.vehicle },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed';
    res.status(500).json({ error: message });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password || ''))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
    res.json({
      token: signToken(user),
      user: { id: user._id, name: user.name, email: user.email, role: user.role, vehicle: user.vehicle },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed';
    res.status(500).json({ error: message });
  }
});

router.get('/me', auth, (req: Request, res: Response) => {
  res.json({
    user: {
      id: req.user!._id,
      name: req.user!.name,
      email: req.user!.email,
      role: req.user!.role,
      vehicle: req.user!.vehicle,
      location: req.user!.location,
    },
  });
});

router.patch('/location', auth, async (req: Request, res: Response) => {
  const { lat, lng } = req.body as { lat: number; lng: number };
  req.user!.location = { lat, lng, updatedAt: new Date() };
  await req.user!.save();
  res.json({ location: req.user!.location });
});

export default router;
