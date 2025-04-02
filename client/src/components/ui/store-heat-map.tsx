import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import { Store, Product } from '@shared/schema';
import { getMockInventoryStatus } from '@/lib/inventory-utils';
import { getStoreLogo } from '@/lib/utils';
import { Navigation, MapPin } from 'lucide-react';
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

// Calculate distance between two points using haversine formula (in kilometers)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

// Component to center map on user's location
function UserLocationMarker({ userLocation }: { userLocation: [number, number] | null }) {
  const map = useMap();

  useEffect(() => {
    if (userLocation) {
      map.setView(userLocation, 10);
    }
  }, [map, userLocation]);

  if (!userLocation) return null;

  return (
    <>
      <Marker 
        position={userLocation} 
        icon={new L.DivIcon({
          html: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="11" fill="white" stroke="#93c5fd" stroke-width="2" />
            <polygon points="8 12, 16 8, 12 16, 12 12, 8 12" fill="#3b82f6" />
          </svg>`,
          className: 'user-location-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        })}
      >
        <Popup>
          <div className="text-sm font-medium">Your location</div>
        </Popup>
      </Marker>
      <Circle center={userLocation} radius={5000} pathOptions={{ color: '#93c5fd', fillColor: '#3b82f6', fillOpacity: 0.08 }} />
    </>
  );
}

interface StoreHeatMapProps {
  stores: Store[];
  product?: Product | null;
  selectedStore?: Store | null;
  className?: string;
  storeTypeFilter?: string;
  inventoryFilter?: string;
  onStoresFiltered?: (filteredStores: Store[]) => void;
  maxDistance?: number; // Max distance in km to filter stores
  highlightedStoreId?: number; // ID of the store to highlight on the map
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
  inventoryFilter,
  onStoresFiltered,
  maxDistance = 50, // Default to 50km radius
  highlightedStoreId
}: StoreHeatMapProps) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [userLocationFetchingStatus, setUserLocationFetchingStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Try to get user's location when component mounts
  useEffect(() => {
    if (navigator.geolocation && userLocationFetchingStatus === 'idle') {
      setUserLocationFetchingStatus('loading');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
          setUserLocationFetchingStatus('success');
        },
        (error) => {
          console.error("Error getting user location:", error);
          setUserLocationFetchingStatus('error');
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
  }, [userLocationFetchingStatus]);
  // Add highlightedStoreId to dependencies
  const memoizedHighlightedStoreId = useMemo(() => highlightedStoreId, [highlightedStoreId]);
  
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

  // Sort and filter stores by distance from user's location if available
  const storeList = useMemo(() => {
    // If selected store is present, only show that one
    if (selectedStore) {
      return [selectedStore];
    }

    // Calculate distance from user's location and sort by proximity
    if (userLocation) {
      // First, add distance to each store and filter out those too far away
      const storesWithDistance = availableStores.map(store => {
        const distance = calculateDistance(
          userLocation[0], 
          userLocation[1], 
          store.latitude, 
          store.longitude
        );
        return { ...store, distance };
      }).filter(store => store.distance <= maxDistance);

      // Sort by distance
      const sortedStores = storesWithDistance.sort((a, b) => a.distance - b.distance);
      
      // Return the stores without the added distance property
      return sortedStores.map(({ distance, ...store }) => store as Store);
    }
    
    // Default case - return unsorted list
    return availableStores;
  }, [availableStores, selectedStore, userLocation, maxDistance, memoizedHighlightedStoreId]);
  
  // Call the callback when the filtered store list changes
  useEffect(() => {
    if (onStoresFiltered && storeList) {
      onStoresFiltered(storeList);
    }
  }, [storeList, onStoresFiltered]);

  // Simplest possible marker implementation with no extras
  const getCustomIcon = (storeId: number, chainAffiliation: string | null, status: string | null = null) => {
    // Determine ring color based on status
    let ringColor = '#ffffff'; // Default white
    
    if (status === "in_store") {
      ringColor = '#22c55e'; // Green for in stock
    } else if (status === "in_warehouse") {
      ringColor = '#3b82f6'; // Blue for in warehouse
    }
    
    // Highlight if this store matches highlighted ID
    if (memoizedHighlightedStoreId === storeId) {
      ringColor = '#f59e0b'; // Orange for highlighted
    }
    
    // Create an SVG marker with a colored circle and embedded logo
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="11" fill="white" stroke="${ringColor}" stroke-width="2"/>
        <circle cx="12" cy="12" r="9" fill="white"/>
      </svg>
    `;
    
    // Create a very basic div icon with the SVG
    return L.divIcon({
      html: svg,
      className: 'store-marker-simple',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -12]
    });
  };

  return (
    <div className={`w-full h-[500px] rounded-lg overflow-hidden relative ${className}`} style={{ zIndex: 1 }}>
      <MapContainer
        center={[SWEDEN_CENTER.lat, SWEDEN_CENTER.lng]}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
        closePopupOnClick={true}
        zoomControl={true}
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
        {userLocation && <UserLocationMarker userLocation={userLocation} />}
        {storeList.map((store) => {
          const status = product ? getMockInventoryStatus(store.id, product.id) : null;
          const LogoComponent = getStoreLogo(store.chainAffiliation);
          
          return (
            <Marker
              key={store.id}
              position={[store.latitude, store.longitude]}
              icon={getCustomIcon(store.id, store.chainAffiliation, status)}
              eventHandlers={{
                click: (e) => {
                  e.target.openPopup();
                }
              }}
            >
              <Popup 
                autoPan={true}
                closeButton={true}
                minWidth={200}
              >
                <div className="p-2 store-popup">
                  <div className="flex items-center gap-2 mb-2">
                    <LogoComponent className="h-12 w-12" />
                    <h3 className="font-bold text-base">{store.name}</h3>
                  </div>
                  <p className="text-sm mt-1">{store.streetAddress}</p>
                  <p className="text-sm">{store.city}</p>
                  <p className="text-sm mt-1">
                    <strong>Opening Hours:</strong> {store.openingHours}
                  </p>
                  <p className="text-sm">
                    <strong>Phone:</strong> {store.phone}
                  </p>
                  {store.chainAffiliation && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Chain: {store.chainAffiliation}
                    </p>
                  )}
                  {status && product && (
                    <div className="mt-2 border-t pt-2">
                      <p className="text-xs font-semibold">Inventory Status for {product.name}:</p>
                      <div className="space-y-1 mt-1">
                        {status === "in_store" && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-green-500"></span>
                            <span className="text-xs">Available In Store</span>
                          </div>
                        )}
                        {status === "in_warehouse" && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                            <span className="text-xs">Available to Order</span>
                          </div>
                        )}
                        {status === "not_in_stock" && (
                          <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-gray-300"></span>
                            <span className="text-xs">Not Available</span>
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