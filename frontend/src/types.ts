export type UserRole = 'rider' | 'driver';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  vehicle?: string;
}

export interface Point {
  lat: number;
  lng: number;
  address?: string;
}

export type RideStatus = 'requested' | 'accepted' | 'arriving' | 'in_progress' | 'completed' | 'cancelled';

export interface Ride {
  _id: string;
  rider?: { _id?: string; name?: string };
  driver?: { _id?: string; name?: string; vehicle?: string };
  pickup: Point;
  dropoff: Point;
  distanceKm: number;
  fare: number;
  status: RideStatus;
  driverLocation?: { lat: number; lng: number };
}

export interface FareEstimate {
  distanceKm: number;
  fare: number;
}
