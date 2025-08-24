import { create } from 'zustand';
import * as Location from 'expo-location';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp: number;
}

interface LocationState {
  currentLocation: LocationData | null;
  isLocationEnabled: boolean;
  isRequestingLocation: boolean;
  locationError: string | null;
  requestLocation: () => Promise<LocationData | null>;
  watchLocation: () => Promise<void>;
  stopWatching: () => void;
  clearError: () => void;
}

let locationWatcher: Location.LocationSubscription | null = null;

export const useLocationStore = create<LocationState>((set, get) => ({
  currentLocation: null,
  isLocationEnabled: false,
  isRequestingLocation: false,
  locationError: null,

  requestLocation: async () => {
    const state = get();
    if (state.isRequestingLocation) {
      return state.currentLocation;
    }

    set({ isRequestingLocation: true, locationError: null });

    try {
      // Check if location services are enabled
      const enabled = await Location.hasServicesEnabledAsync();
      if (!enabled) {
        throw new Error('Location services are disabled');
      }

      // Check permissions
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
        if (newStatus !== 'granted') {
          throw new Error('Location permission denied');
        }
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5000,
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || undefined,
        timestamp: Date.now(),
      };

      set({
        currentLocation: locationData,
        isLocationEnabled: true,
        isRequestingLocation: false,
        locationError: null,
      });

      return locationData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get location';
      set({
        locationError: errorMessage,
        isRequestingLocation: false,
        isLocationEnabled: false,
      });
      console.error('Location request failed:', error);
      return null;
    }
  },

  watchLocation: async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        throw new Error('Location permission required');
      }

      // Stop existing watcher
      if (locationWatcher) {
        locationWatcher.remove();
      }

      locationWatcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 10000, // Update every 10 seconds
          distanceInterval: 10, // Update every 10 meters
        },
        (location) => {
          const locationData: LocationData = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy || undefined,
            timestamp: Date.now(),
          };

          set({ 
            currentLocation: locationData,
            isLocationEnabled: true,
            locationError: null,
          });
        }
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to watch location';
      set({ locationError: errorMessage });
      console.error('Location watching failed:', error);
    }
  },

  stopWatching: () => {
    if (locationWatcher) {
      locationWatcher.remove();
      locationWatcher = null;
    }
  },

  clearError: () => {
    set({ locationError: null });
  },
}));