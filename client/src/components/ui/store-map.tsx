import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Store } from '@shared/schema';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { getStoreLogo } from '@/lib/utils';

// Fix for default marker icons in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Center coordinates for Sweden
const SWEDEN_CENTER = {
  lat: 62.0,
  lng: 15.0,
};

interface StoreMapProps {
  stores: Store[];
  className?: string;
}

export function StoreMap({ stores, className = "" }: StoreMapProps) {
  return (
    <div className={`w-full h-[500px] rounded-lg overflow-hidden ${className}`}>
      <MapContainer
        center={[SWEDEN_CENTER.lat, SWEDEN_CENTER.lng]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {stores.map((store) => (
          <Marker
            key={store.id}
            position={[store.latitude, store.longitude]}
          >
            <Popup>
              <div className="p-2">
                <div className="flex items-center gap-2 mb-2">
                  {(() => {
                    const LogoComponent = getStoreLogo(store.chainAffiliation);
                    return <LogoComponent className="h-5 w-5" />;
                  })()}
                  <h3 className="font-bold">{store.name}</h3>
                </div>
                <p className="text-sm">{store.streetAddress}</p>
                <p className="text-sm">{store.city}</p>
                {store.chainAffiliation && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Chain: {store.chainAffiliation}
                  </p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}