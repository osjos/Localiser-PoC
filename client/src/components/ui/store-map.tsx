import { useState, useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, useMapEvents } from 'react-leaflet';
import { Store, Product } from '@shared/schema';
import { getMockInventoryStatus } from '@/lib/inventory-utils';
import { getStoreLogo } from '@/lib/utils';
import { Navigation, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Add type declaration for window.__highlightedStoreId
declare global {
  interface Window {
    __highlightedStoreId?: number;
  }
}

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

// Component to handle map click events
function MapEventHandler() {
  const map = useMapEvents({
    click: (e) => {
      console.log('Map clicked', e.latlng);
    },
  });
  return null;
}

// Custom marker component with popup reference handling
function StoreMarker({ store, icon, status, product, LogoComponent }: { 
  store: Store; 
  icon: L.DivIcon; 
  status: string | null;
  product: Product | null;
  LogoComponent: React.FC<{ className?: string }>
}) {
  const markerRef = useRef<L.Marker>(null);

  useEffect(() => {
    // If this is the highlighted store, open the popup
    if (window.__highlightedStoreId === store.id && markerRef.current) {
      setTimeout(() => {
        if (markerRef.current) {
          markerRef.current.openPopup();
        }
      }, 200);
    }
  }, [store.id, window.__highlightedStoreId]);

  // Use a custom handler to handle clicks
  const handleMarkerClick = () => {
    console.log(`Clicked store: ${store.name}`);
    window.__highlightedStoreId = store.id;
    
    if (markerRef.current) {
      markerRef.current.openPopup();
    }
  };

  return (
    <Marker
      ref={markerRef}
      position={[store.latitude, store.longitude]}
      icon={icon}
      eventHandlers={{
        click: handleMarkerClick,
      }}
    >
      <Popup
        autoPan={true}
        closeButton={true}
        minWidth={200}
      >
        <div className="p-3 store-popup">
          <div className="flex items-center gap-2 mb-2">
            <LogoComponent className="h-10 w-10" />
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
}

// Component to center map on user's location
function UserLocationMarker({ userLocation }: { userLocation: [number, number] | null }) {
  const map = useMap();
  const didSetViewRef = useRef(false);

  // When user location changes, center map on user location
  useEffect(() => {
    if (userLocation && !didSetViewRef.current) {
      // Log that we're centering the map on user's location
      console.log("Centering map on user location:", userLocation);
      
      // Set a higher zoom level (11) for better visibility of nearby stores
      map.setView(userLocation, 11);
      didSetViewRef.current = true;
      
      // Ensure the view change is applied (sometimes needed for Leaflet)
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }
  }, [map, userLocation]);

  // Add a control to recenter the map on user location
  useEffect(() => {
    if (!map || !userLocation) return;
    
    // Create a custom control for recentering on user location
    const recenterControl = L.Control.extend({
      options: {
        position: 'bottomright'
      },
      onAdd: function() {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
        const button = L.DomUtil.create('a', '', container);
        button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>';
        button.title = 'Center on your location';
        button.style.cssText = 'display:flex; align-items:center; justify-content:center; color:#3b82f6;';
        
        L.DomEvent.on(button, 'click', function() {
          map.setView(userLocation, 11);
        });
        
        return container;
      }
    });
    
    const control = new recenterControl();
    map.addControl(control);
    
    return () => {
      map.removeControl(control);
    };
  }, [map, userLocation]);

  if (!userLocation) return null;

  return (
    <>
      <Marker 
        position={userLocation} 
        icon={new L.DivIcon({
          html: `<div style="
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 3px solid #93c5fd;
            background: white;
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: none;
          ">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-navigation"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
          </div>`,
          className: 'user-location-marker',
          iconSize: [30, 30],
          iconAnchor: [15, 15]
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

interface StoreMapProps {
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

function StoreMapView({ stores, product, selectedStore, storeTypeFilter, inventoryFilter }: { stores: Store[]; product?: Product | null; selectedStore?: Store | null; storeTypeFilter?: string; inventoryFilter?: string }) {
  const map = useMap();
  const [hasUserFocused, setHasUserFocused] = useState(false);

  // Listen for when user interacts with the map
  useEffect(() => {
    if (!map) return;

    const onZoomStart = () => {
      setHasUserFocused(true);
    };
    const onDragStart = () => {
      setHasUserFocused(true);
    };

    map.on('zoomstart', onZoomStart);
    map.on('dragstart', onDragStart);

    return () => {
      map.off('zoomstart', onZoomStart);
      map.off('dragstart', onDragStart);
    };
  }, [map]);

  // Handle map view changes based on filters
  useEffect(() => {
    if (!map || !stores.length || hasUserFocused) return;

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

    // If there's a selected store, zoom to it
    if (selectedStore) {
      map.setView([selectedStore.latitude, selectedStore.longitude], 12);
    } else {
      // Otherwise, fit the map to show all stores - but only on first load
      if (storeList.length > 0) {
        const bounds = L.latLngBounds(storeList.map(store => [store.latitude, store.longitude]));
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [map, stores, product, selectedStore, storeTypeFilter, inventoryFilter, hasUserFocused]);

  return null;
}

export function StoreMap({ 
  stores, 
  product, 
  selectedStore, 
  className = "", 
  storeTypeFilter = "all", 
  inventoryFilter,
  onStoresFiltered,
  maxDistance = 50, // Default to 50km radius
  highlightedStoreId
}: StoreMapProps) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [userLocationFetchingStatus, setUserLocationFetchingStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Set user location directly to Stockholm coordinates
  useEffect(() => {
    if (userLocationFetchingStatus === 'idle') {
      setUserLocationFetchingStatus('loading');
      
      // For Stockholm, Sweden coordinates (approximate)
      const stockholmCoordinates: [number, number] = [59.334591, 18.063240];
      
      // Skip browser geolocation API and directly use Stockholm coordinates
      console.log("Using Stockholm coordinates directly as requested by user");
      setUserLocation(stockholmCoordinates);
      setUserLocationFetchingStatus('success');
    }
  }, [userLocationFetchingStatus]);
  // Add highlightedStoreId to dependencies
  const memoizedHighlightedStoreId = useMemo(() => highlightedStoreId, [highlightedStoreId]);
  
  // When highlightedStoreId prop changes, update the global window property
  useEffect(() => {
    if (highlightedStoreId) {
      window.__highlightedStoreId = highlightedStoreId;
    }
  }, [highlightedStoreId]);
  
  // First apply store type filtering
  let filteredByType = stores;
  if (storeTypeFilter === "retail") {
    filteredByType = stores.filter((store: Store) => !store.isForProfessionals);
  } else if (storeTypeFilter === "professional") {
    filteredByType = stores.filter((store: Store) => store.isForProfessionals);
  }

  // Then apply product availability filtering if a product is selected
  let availableStores = filteredByType;
  if (product) {
    availableStores = filteredByType.filter((store: Store) => {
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
      const storesWithDistance = availableStores.map((store: Store) => {
        const distance = calculateDistance(
          userLocation[0], 
          userLocation[1], 
          store.latitude, 
          store.longitude
        );
        return { ...store, distance };
      }).filter((store: Store & { distance: number }) => store.distance <= maxDistance);

      // Sort by distance
      const sortedStores = storesWithDistance.sort((a: any, b: any) => a.distance - b.distance);
      
      // Return the stores without the added distance property
      return sortedStores.map(({ distance, ...store }: any) => store as Store);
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

  // Simple minimalist marker with only a colored ring
  const getCustomIcon = (storeId: number, chainAffiliation: string | null, status: string | null = null) => {
    // Determine border color based on status
    let borderColor = '#ffffff'; // Default white
    let className = 'store-marker';
    
    if (status === "in_store") {
      borderColor = '#22c55e'; // Green
      className += ' store-marker-in-stock';
    } else if (status === "in_warehouse") {
      borderColor = '#3b82f6'; // Blue
      className += ' store-marker-in-warehouse';
    }
    
    // Highlight marker if it matches the highlighted ID
    if (memoizedHighlightedStoreId === storeId) {
      borderColor = '#f59e0b'; // Orange highlight
      className += ' store-marker-highlighted';
    }
    
    // Get logo URL or use default
    const logoUrl = chainAffiliation 
      ? `/logos/${chainAffiliation.toLowerCase().replace(/\s+/g, '-')}.png`
      : 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png';
    
    // Create a pure CSS marker with no shadows
    return L.divIcon({
      className: className,
      html: `
        <div style="
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 3px solid ${borderColor};
          background: white;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: none;
        ">
          <div style="
            width: 24px;
            height: 24px;
            border-radius: 50%;
            background-image: url('${logoUrl}');
            background-size: contain;
            background-position: center;
            background-repeat: no-repeat;
          "></div>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      popupAnchor: [0, -18]
    });
  };

  // Use Stockholm as the default center if we don't have user location yet
  const initialCenter = userLocation || [59.334591, 18.063240];
  const initialZoom = userLocation ? 11 : 7; // Higher zoom if we have user location
  
  return (
    <div className={`w-full h-[350px] sm:h-[400px] md:h-[500px] rounded-lg overflow-hidden relative ${className}`} style={{ zIndex: 1 }}>
      <MapContainer
        center={initialCenter}
        zoom={initialZoom}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <StoreMapView 
          stores={stores} 
          product={product} 
          selectedStore={selectedStore} 
          storeTypeFilter={storeTypeFilter}
          inventoryFilter={inventoryFilter}
        />
        <MapEventHandler />
        {userLocation && <UserLocationMarker userLocation={userLocation} />}
        {storeList.map((store: Store) => {
          const status = product ? getMockInventoryStatus(store.id, product.id) : null;
          const LogoComponent = getStoreLogo(store.chainAffiliation);
          const icon = getCustomIcon(store.id, store.chainAffiliation, status);
          
          // Use the custom StoreMarker component which handles refs and popup state
          return (
            <StoreMarker
              key={store.id}
              store={store}
              icon={icon}
              status={status}
              product={product || null}
              LogoComponent={LogoComponent}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}