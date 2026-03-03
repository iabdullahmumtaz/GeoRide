import express, { type Request, type Response } from 'express';
import Ride from '../models/Ride.js';
import { auth } from '../middleware/auth.js';
import { distanceKm, calculateFare } from '../utils/fare.js';
import type { RideStatus } from '../models/Ride.js';

const router = express.Router();

router.post('/estimate', auth, (req: Request, res: Response) => {
  const { pickup, dropoff } = req.body as { pickup?: { lat: number; lng: number }; dropoff?: { lat: number; lng: number } };
  if (!pickup?.lat || !dropoff?.lat) {
    res.status(400).json({ error: 'Pickup and dropoff coordinates required' });
    return;
  }
  const dist = distanceKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
  res.json({ distanceKm: Math.round(dist * 100) / 100, fare: calculateFare(dist) });
});

router.post('/', auth, async (req: Request, res: Response) => {
  try {
    if (req.user!.role !== 'rider') {
      res.status(403).json({ error: 'Only riders can request rides' });
      return;
    }
    const { pickup, dropoff } = req.body as { pickup: { lat: number; lng: number; address?: string }; dropoff: { lat: number; lng: number; address?: string } };
    const dist = distanceKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng);
    const ride = await Ride.create({
      rider: req.user!._id,
      pickup, dropoff,
      distanceKm: Math.round(dist * 100) / 100,
      fare: calculateFare(dist),
    });
    const populated = await ride.populate('rider', 'name email');
    req.app.get('io')?.emit('ride:requested', populated);
    res.status(201).json(populated);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Request failed';
    res.status(500).json({ error: message });
  }
});

router.get('/available', auth, async (req: Request, res: Response) => {
  if (req.user!.role !== 'driver') {
    res.status(403).json({ error: 'Drivers only' });
    return;
  }
  const rides = await Ride.find({ status: 'requested' }).populate('rider', 'name rating').sort({ createdAt: -1 });
  res.json(rides);
});

router.get('/mine', auth, async (req: Request, res: Response) => {
  const filter = req.user!.role === 'driver'
    ? { $or: [{ driver: req.user!._id }, { status: 'requested' }] }
    : { rider: req.user!._id };
  const rides = await Ride.find(filter)
    .populate('rider', 'name')
    .populate('driver', 'name vehicle rating')
    .sort({ updatedAt: -1 })
    .limit(50);
  res.json(rides);
});

router.get('/:id', auth, async (req: Request, res: Response) => {
  const ride = await Ride.findById(req.params.id).populate('rider', 'name').populate('driver', 'name vehicle');
  if (!ride) {
    res.status(404).json({ error: 'Ride not found' });
    return;
  }
  res.json(ride);
});

router.patch('/:id/accept', auth, async (req: Request, res: Response) => {
  if (req.user!.role !== 'driver') {
    res.status(403).json({ error: 'Drivers only' });
    return;
  }
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, status: 'requested' },
    { driver: req.user!._id, status: 'accepted' },
    { new: true }
  ).populate('rider driver', 'name vehicle');
  if (!ride) {
    res.status(404).json({ error: 'Ride unavailable' });
    return;
  }
  req.app.get('io')?.to(`ride:${ride._id}`).emit('ride:updated', ride);
  res.json(ride);
});

router.patch('/:id/status', auth, async (req: Request, res: Response) => {
  const { status } = req.body as { status: RideStatus };
  const allowed: RideStatus[] = ['arriving', 'in_progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid status' });
    return;
  }
  const ride = await Ride.findByIdAndUpdate(req.params.id, { status }, { new: true }).populate('rider driver', 'name vehicle');
  if (!ride) {
    res.status(404).json({ error: 'Ride not found' });
    return;
  }
  req.app.get('io')?.to(`ride:${ride._id}`).emit('ride:updated', ride);
  res.json(ride);
});

router.patch('/:id/location', auth, async (req: Request, res: Response) => {
  const { lat, lng } = req.body as { lat: number; lng: number };
  const ride = await Ride.findByIdAndUpdate(req.params.id, { driverLocation: { lat, lng } }, { new: true });
  if (!ride) {
    res.status(404).json({ error: 'Ride not found' });
    return;
  }
  req.app.get('io')?.to(`ride:${ride._id}`).emit('driver:location', { lat, lng, rideId: ride._id });
  res.json({ driverLocation: ride.driverLocation });
});

export default router;
