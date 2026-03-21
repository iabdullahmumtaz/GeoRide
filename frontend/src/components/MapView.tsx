import type { Point } from '../types';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
import type { LatLngTuple } from 'leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Leaflet default icon workaround for bundlers
// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const driverIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function MapClickHandler({ onMapClick }: { onMapClick?: (p: Point) => void }) {
  useMapEvents({
    click(e) {
      onMapClick?.({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

interface MapViewProps {
  pickup?: Point;
  dropoff?: Point;
  driverLocation?: { lat: number; lng: number };
  center?: LatLngTuple;
  onMapClick?: (p: Point) => void;
}

export default function MapView({ pickup, dropoff, driverLocation, center, onMapClick }: MapViewProps) {
  const c: LatLngTuple = center || (pickup ? [pickup.lat, pickup.lng] : [40.7128, -74.006]);
  const line: LatLngTuple[] =
    pickup && dropoff
      ? [
          [pickup.lat, pickup.lng],
          [dropoff.lat, dropoff.lng],
        ]
      : [];

  return (
    <MapContainer center={c} zoom={13} style={{ height: '100%', minHeight: 360 }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {onMapClick && <MapClickHandler onMapClick={onMapClick} />}
      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]}>
          <Popup>Pickup</Popup>
        </Marker>
      )}
      {dropoff && (
        <Marker position={[dropoff.lat, dropoff.lng]}>
          <Popup>Dropoff</Popup>
        </Marker>
      )}
      {driverLocation?.lat && (
        <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon}>
          <Popup>Driver</Popup>
        </Marker>
      )}
      {line.length === 2 && <Polyline positions={line} color="#00d4aa" weight={4} dashArray="8 8" />}
    </MapContainer>
  );
}
