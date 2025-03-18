import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Store, Product } from '@shared/schema';
import { getStoreLogo } from '@/lib/utils';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import 'leaflet.heat';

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

interface StoreHeatMapProps {
  stores: Store[];
  product?: Product;
  selectedStore?: Store | null;
  className?: string;
  productInventory?: any; // Add inventory data prop
}

function HeatmapLayer({ stores, product, selectedStore, productInventory }: { 
  stores: Store[]; 
  product?: Product; 
  selectedStore?: Store | null;
  productInventory?: any;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !stores.length) return;

    // Filter stores based on product availability only if product is selected
    const availableStores = product 
      ? stores.filter(store => {
          if (!productInventory) return false;
          const storeInventory = productInventory.find((inv: any) => inv.store.id === store.id);
          return storeInventory?.inventory.status !== "not_in_stock";
        })
      : stores;

    // Use either filtered stores or just the selected store
    const storeList = selectedStore ? [selectedStore] : availableStores;

    // Only show heat map if product is selected
    if (product && productInventory) {
      const points = storeList.map(store => {
        const storeInventory = productInventory.find((inv: any) => inv.store.id === store.id);
        const status = storeInventory?.inventory.status || "not_in_stock";
        const intensity = status === "in_store" ? 1.0 :
                       status === "in_warehouse" ? 0.6 :
                       0.2;
        return [
          store.latitude,
          store.longitude,
          intensity
        ];
      });

      const heatLayer = (L as any).heatLayer(points, {
        radius: 25,
        blur: 15,
        maxZoom: 10,
        gradient: {
          0.6: '#3b82f6',  // blue (in warehouse)
          1.0: '#22c55e'   // green (in store)
        }
      });

      heatLayer.addTo(map);
      return () => {
        map.removeLayer(heatLayer);
      };
    }

    // If there's a selected store, zoom to it
    if (selectedStore) {
      map.setView([selectedStore.latitude, selectedStore.longitude], 12);
    } else {
      // Otherwise, fit the map to show all stores
      if (storeList.length > 0) {
        const bounds = L.latLngBounds(storeList.map(store => [store.latitude, store.longitude]));
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [map, stores, product, selectedStore, productInventory]);

  return null;
}

export function StoreHeatMap({ stores, product, selectedStore, className = "", productInventory }: StoreHeatMapProps) {
  // Filter stores based on product availability only if product is selected
  const availableStores = product 
    ? stores.filter(store => {
        if (!productInventory) return false;
        const storeInventory = productInventory.find((inv: any) => inv.store.id === store.id);
        return storeInventory?.inventory.status !== "not_in_stock";
      })
    : stores;

  // Use either filtered stores or just the selected store for markers
  const storeList = selectedStore ? [selectedStore] : availableStores;

  // Create a custom icon for each store based on its chain affiliation
  const getCustomIcon = (chainAffiliation: string | null) => {
    // Create a custom icon URL using the chain affiliation
    const iconUrl = chainAffiliation 
      ? `/logos/${chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png`
      : 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png';

    return new L.Icon({
      iconUrl,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32],
      className: 'rounded-full border-2 border-white shadow-lg'
    });
  };

  return (
    <div className={`w-full h-[500px] rounded-lg overflow-hidden relative ${className}`} style={{ zIndex: 1 }}>
      <MapContainer
        center={[SWEDEN_CENTER.lat, SWEDEN_CENTER.lng]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <HeatmapLayer 
          stores={stores} 
          product={product} 
          selectedStore={selectedStore} 
          productInventory={productInventory}
        />
        {storeList.map((store) => {
          const storeInventory = productInventory?.find((inv: any) => inv.store.id === store.id);
          const status = storeInventory?.inventory.status;
          const LogoComponent = getStoreLogo(store.chainAffiliation);

          return (
            <Marker
              key={store.id}
              position={[store.latitude, store.longitude]}
              icon={getCustomIcon(store.chainAffiliation)}
            >
              <Popup>
                <div className="p-2">
                  <div className="flex items-center gap-2 mb-2">
                    <LogoComponent className="h-12 w-12" />
                    <h3 className="font-bold">{store.name}</h3>
                  </div>
                  <p className="text-sm">{store.streetAddress}</p>
                  <p className="text-sm">{store.city}</p>
                  {store.chainAffiliation && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Chain: {store.chainAffiliation}
                    </p>
                  )}
                  {status && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold">Inventory Status for {product?.name}:</p>
                      <div className="space-y-1 mt-1">
                        {status === "in_store" && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-green-500"></span>
                            <span className="text-xs">In Stock</span>
                          </div>
                        )}
                        {status === "in_warehouse" && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                            <span className="text-xs">Order</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}