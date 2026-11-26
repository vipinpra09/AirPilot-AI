import { createContext, useContext, useState } from 'react';

const DEFAULT_LOCATION = {
  name: 'New Delhi, India',
  latitude: 28.6139,
  longitude: 77.209,
  isGeolocated: false,
};

const STORAGE_KEY = 'airpilot_selected_location';

function loadSavedLocation() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_LOCATION;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number' && parsed?.name) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCATION;
}

const LocationContext = createContext(null);

export const PRESET_CITIES = [
  { name: 'New Delhi, India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai, India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru, India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kolkata, India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Lahore, Pakistan', latitude: 31.5204, longitude: 74.3587 },
  { name: 'London, UK', latitude: 51.5074, longitude: -0.1278 },
];

export function LocationProvider({ children }) {
  const [location, setLocationState] = useState(loadSavedLocation);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(null);

  const setLocation = (next) => {
    const normalized = {
      name: next.displayName || next.name,
      latitude: Number(next.latitude),
      longitude: Number(next.longitude),
      isGeolocated: Boolean(next.isGeolocated),
    };
    setLocationState(normalized);
    setGeoError(null);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  };

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is not supported on this device.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        setLocation({
          name: `My Location (${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)})`,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          isGeolocated: true,
        });
      },
      (err) => {
        setGeoLoading(false);
        setGeoError(
          err.code === 1
            ? 'Location permission was denied. You can search and select any city manually.'
            : 'Unable to determine GPS position right now.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        detectCurrentLocation,
        geoLoading,
        geoError,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationContext must be used inside LocationProvider');
  return ctx;
}
