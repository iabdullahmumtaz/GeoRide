# GeoRide

Ride-booking platform with real-time matching, OpenStreetMap maps, and dynamic fare calculation — inspired by Uber.

## Features

- Rider and driver roles with JWT auth
- Pickup/dropoff geo-coordinates on Leaflet maps
- Haversine distance and fare estimator
- Live ride status via Socket.io
- Driver location broadcasting on active rides
- Multi-page UI: rider dashboard, driver dashboard, auth

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Backend  | TypeScript, Node.js, Express, Mongoose |
| Database | MongoDB, Mongoose       |
| Frontend | TypeScript, React, Vite, React Router |
| Maps     | OpenStreetMap           |

## Ports

| Service | Port |
|---------|------|
| UI      | 5019 |
| API     | 6019 |

## Quick Start

```bash
cp .env.example .env
cd backend && npm install
cd ../frontend && npm install
```

Terminal 1: `cd backend && npm run dev`  
Terminal 2: `cd frontend && npm run dev`

- **UI:** http://localhost:5019
- **API:** http://localhost:6019

## Project Structure

```
GeoRide/
├── backend/          # Express + Socket.io
├── frontend/         # React maps UI
├── docker-compose.yml
└── .env.example
```

## License

MIT
