import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import type { Ride, RideStatus } from '../types';
import MapView from '../components/MapView';

const DEFAULT_CENTER = { lat: 40.758, lng: -73.9855, address: 'Times Square' };

function socketUrl() {
  const base = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:6019';
  return base.replace(/\/api$/, '');
}

export default function DriverDashboard() {
  const { user, logout } = useAuth();
  const [available, setAvailable] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);

  const load = () => {
    api<Ride[]>('/rides/available').then(setAvailable).catch(console.error);
    api<Ride[]>('/rides/mine').then((rides) => {
      const active = rides.find(
        (r) => r.driver?._id === user?.id && !['completed', 'cancelled'].includes(r.status)
      );
      if (active) setActiveRide(active);
    });
  };

  useEffect(() => {
    load();
    const socket = io(socketUrl(), { auth: { token: localStorage.getItem('georide_token') } });
    socket.on('ride:requested', load);
    return () => {
      socket.disconnect();
    };
  }, []);

  const acceptRide = async (id: string) => {
    const ride = await api<Ride>(`/rides/${id}/accept`, { method: 'PATCH' });
    setActiveRide(ride);
    load();
  };

  const updateStatus = async (status: RideStatus) => {
    if (!activeRide) return;
    const ride = await api<Ride>(`/rides/${activeRide._id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setActiveRide(status === 'completed' || status === 'cancelled' ? null : ride);
    load();
  };

  const broadcastLocation = () => {
    if (!activeRide || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      await api(`/rides/${activeRide._id}/location`, {
        method: 'PATCH',
        body: JSON.stringify({ lat, lng }),
      });
      await api('/auth/location', { method: 'PATCH', body: JSON.stringify({ lat, lng }) });
    });
  };

  useEffect(() => {
    if (!activeRide) return;
    const t = setInterval(broadcastLocation, 5000);
    broadcastLocation();
    return () => clearInterval(t);
  }, [activeRide?._id]);

  const mapPickup = activeRide?.pickup || DEFAULT_CENTER;
  const mapDropoff = activeRide?.dropoff || { lat: 40.6413, lng: -73.7781, address: 'JFK Airport' };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo">GeoRide</div>
        <p style={{ color: 'var(--muted)' }}>Driver · {user?.name}</p>
        <span className="badge badge-accepted">Driver</span>
        <Link to="/" style={{ fontSize: '0.85rem', color: 'var(--accent)' }}>Switch to rider view</Link>
        {activeRide ? (
          <div className="card">
            <h3>Active ride</h3>
            <p>${activeRide.fare} · {activeRide.distanceKm} km</p>
            <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Rider: {activeRide.rider?.name}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
              {activeRide.status === 'accepted' && (
                <button className="btn-primary" onClick={() => updateStatus('arriving')}>Arriving</button>
              )}
              {activeRide.status === 'arriving' && (
                <button className="btn-primary" onClick={() => updateStatus('in_progress')}>Start trip</button>
              )}
              {activeRide.status === 'in_progress' && (
                <button className="btn-primary" onClick={() => updateStatus('completed')}>Complete</button>
              )}
              {!['completed', 'cancelled'].includes(activeRide.status) && (
                <button className="btn-secondary" onClick={() => updateStatus('cancelled')}>Cancel ride</button>
              )}
            </div>
          </div>
        ) : (
          <div className="ride-list">
            <h3 style={{ marginBottom: '0.5rem' }}>Available requests</h3>
            {available.length === 0 && <p style={{ color: 'var(--muted)' }}>No rides right now</p>}
            {available.map((r) => (
              <div key={r._id} className="ride-item">
                <p>{r.pickup?.address || `${r.pickup.lat}, ${r.pickup.lng}`}</p>
                <p style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>→ dropoff · ${r.fare}</p>
                <button className="btn-primary" style={{ marginTop: '0.5rem', width: '100%' }}
                  onClick={() => acceptRide(r._id)}>Accept</button>
              </div>
            ))}
          </div>
        )}
        <button className="btn-secondary" onClick={logout}>Logout</button>
      </aside>
      <main className="main">
        <header className="header"><h2>Driver map</h2></header>
        <div className="map-panel">
          <MapView pickup={mapPickup} dropoff={mapDropoff} driverLocation={activeRide?.driverLocation} />
        </div>
      </main>
    </div>
  );
}
