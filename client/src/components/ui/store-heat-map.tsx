import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Store, Product } from '@shared/schema';
import { getMockInventoryStatus } from '@/lib/inventory-utils';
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
  product?: Product | null;
  selectedStore?: Store | null;
  className?: string;
  storeTypeFilter?: string;
  inventoryFilter?: string;
}

function HeatmapLayer({ stores, product, selectedStore, storeTypeFilter, inventoryFilter }: { stores: Store[]; product?: Product | null; selectedStore?: Store | null; storeTypeFilter?: string; inventoryFilter?: string }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !stores.length) return;

    // Apply store type filter
    let filteredStores = stores;
    if (storeTypeFilter === "retail") {
      filteredStores = stores.filter(store => !store.isForProfessionals);
    } else if (storeTypeFilter === "professional") {
      filteredStores = stores.filter(store => store.isForProfessionals);
    }

    // Apply availability filter if a product is selected
    let availableStores = filteredStores;
    if (product) {
      availableStores = filteredStores.filter(store => {
        const status = getMockInventoryStatus(store.id, product.id);
        
        // If inventory filter is set, only show stores with that status
        if (inventoryFilter) {
          return status === inventoryFilter;
        }
        
        // Otherwise show all stores with any kind of availability
        return true;
      });
    }

    // Use either filtered stores or just the selected store
    const storeList = selectedStore ? [selectedStore] : availableStores;

    // Only show heat map if product is selected
    if (product) {
      const points = storeList.map(store => {
        const status = getMockInventoryStatus(store.id, product.id);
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
  }, [map, stores, product, selectedStore, storeTypeFilter, inventoryFilter]);

  return null;
}

export function StoreHeatMap({ 
  stores, 
  product, 
  selectedStore, 
  className = "", 
  storeTypeFilter = "all", 
  inventoryFilter 
}: StoreHeatMapProps) {
  // First apply store type filtering
  let filteredByType = stores;
  if (storeTypeFilter === "retail") {
    filteredByType = stores.filter(store => !store.isForProfessionals);
  } else if (storeTypeFilter === "professional") {
    filteredByType = stores.filter(store => store.isForProfessionals);
  }

  // Then apply product availability filtering if a product is selected
  let availableStores = filteredByType;
  if (product) {
    availableStores = filteredByType.filter(store => {
      const status = getMockInventoryStatus(store.id, product.id);
      
      // If inventory filter is set, only show stores with that status
      if (inventoryFilter) {
        return status === inventoryFilter;
      }
      
      // Otherwise show all stores (default behavior)
      return true;
    });
  }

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
          storeTypeFilter={storeTypeFilter}
          inventoryFilter={inventoryFilter}
        />
        {storeList.map((store) => {
          const status = product ? getMockInventoryStatus(store.id, product.id) : null;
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