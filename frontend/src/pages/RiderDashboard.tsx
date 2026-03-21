import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import type { Ride, FareEstimate, Point } from '../types';
import MapView from '../components/MapView';

const DEFAULT_PICKUP = { lat: 40.758, lng: -73.9855, address: 'Times Square' };
const DEFAULT_DROPOFF = { lat: 40.6413, lng: -73.7781, address: 'JFK Airport' };

function socketUrl() {
  const base = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:6019';
  return base.replace(/\/api$/, '');
}

export default function RiderDashboard() {
  const { user, logout } = useAuth();
  const [pickup, setPickup] = useState<Point>(DEFAULT_PICKUP);
  const [dropoff, setDropoff] = useState<Point>(DEFAULT_DROPOFF);
  const [pinMode, setPinMode] = useState('pickup' as 'pickup' | 'dropoff');
  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [rides, setRides] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);

  const loadRides = () => api<Ride[]>('/rides/mine').then(setRides).catch(console.error);

  useEffect(() => { loadRides(); }, []);

  useEffect(() => {
    api<FareEstimate>('/rides/estimate', { method: 'POST', body: JSON.stringify({ pickup, dropoff }) })
      .then(setEstimate)
      .catch(console.error);
  }, [pickup, dropoff]);

  useEffect(() => {
    if (!activeRide) return;
    const socket = io(socketUrl(), { auth: { token: localStorage.getItem('georide_token') } });
    socket.emit('ride:join', activeRide._id);
    socket.on('ride:updated', (ride) => { setActiveRide(ride); loadRides(); });
    socket.on('driver:location', (loc) => {
      if (loc.rideId === activeRide._id) setDriverLocation(loc);
    });
    return () => { socket.disconnect(); };
  }, [activeRide?._id]);

  const bookRide = async () => {
    setLoading(true);
    try {
      const ride = await api<Ride>('/rides', { method: 'POST', body: JSON.stringify({ pickup, dropoff }) });
      setActiveRide(ride);
      loadRides();
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const cancelRide = async (rideId: string) => {
    await api<Ride>(`/rides/${rideId}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) });
    if (activeRide?._id === rideId) setActiveRide(null);
    loadRides();
  };

  const handleMapClick = ({ lat, lng }: Point) => {
    const point = { lat, lng, address: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
    if (pinMode === 'pickup') setPickup(point);
    else setDropoff(point);
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">GeoRide</div>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Hello, {user?.name}</p>
        <span className="badge badge-in_progress">Rider</span>
        <Link to="/driver" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>Switch to driver view</Link>
        <hr style={{ border: 'none', borderTop: '1px solid #243050' }} />
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>Book a ride</h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <button className={pinMode === 'pickup' ? 'btn-primary' : 'btn-secondary'} onClick={() => setPinMode('pickup')}>Set pickup</button>
            <button className={pinMode === 'dropoff' ? 'btn-primary' : 'btn-secondary'} onClick={() => setPinMode('dropoff')}>Set dropoff</button>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: '0.75rem' }}>Click the map to set {pinMode}</p>
          <div className="form-group">
            <label>Pickup</label>
            <input value={pickup.address || ''} readOnly />
          </div>
          <div className="form-group">
            <label>Dropoff</label>
            <input value={dropoff.address || ''} readOnly />
          </div>
          {estimate && (
            <p style={{ margin: '0.75rem 0', fontSize: '1.1rem' }}>
              <strong>${estimate.fare}</strong>
              <span style={{ color: 'var(--muted)' }}> · {estimate.distanceKm} km</span>
            </p>
          )}
          <button className="btn-primary" style={{ width: '100%' }} onClick={bookRide} disabled={loading}>
            Request Ride
          </button>
        </div>
        <div className="ride-list">
          {rides.map((r) => (
            <div key={r._id} className={`ride-item ${activeRide?._id === r._id ? 'active' : ''}`}
              onClick={() => { setActiveRide(r); setDriverLocation(r.driverLocation ?? null); }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{r.pickup?.address || 'Pickup'} → {r.dropoff?.address || 'Dropoff'}</span>
                <span className={`badge badge-${r.status}`}>{r.status}</span>
              </div>
              <small style={{ color: 'var(--muted)' }}>${r.fare}</small>
              {!['completed', 'cancelled'].includes(r.status) && (
                <button className="btn-secondary" style={{ marginTop: '0.35rem', width: '100%' }}
                  onClick={(e) => { e.stopPropagation(); cancelRide(r._id); }}>Cancel</button>
              )}
            </div>
          ))}
        </div>
        <button className="btn-secondary" onClick={logout}>Logout</button>
      </aside>
      <main className="main">
        <header className="header">
          <h2>Live Map</h2>
          {activeRide && <span className={`badge badge-${activeRide.status}`}>{activeRide.status}</span>}
        </header>
        <div className="map-panel">
          <MapView
            pickup={pickup}
            dropoff={dropoff}
            driverLocation={driverLocation ?? undefined}
            center={activeRide ? [activeRide.pickup.lat, activeRide.pickup.lng] : undefined}
            onMapClick={handleMapClick}
          />
        </div>
      </main>
    </div>
  );
}
