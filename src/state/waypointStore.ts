import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Waypoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timestamp: number;
}

interface WaypointState {
  waypoints: Waypoint[];
  addWaypoint: (waypoint: Waypoint) => void;
  removeWaypoint: (id: string) => void;
  updateWaypoint: (id: string, updates: Partial<Waypoint>) => void;
  clearWaypoints: () => void;
}

export const useWaypointStore = create<WaypointState>()(
  persist(
    (set) => ({
      waypoints: [],
      
      addWaypoint: (waypoint) =>
        set((state) => ({
          waypoints: [...state.waypoints, waypoint],
        })),
      
      removeWaypoint: (id) =>
        set((state) => ({
          waypoints: state.waypoints.filter((waypoint) => waypoint.id !== id),
        })),
      
      updateWaypoint: (id, updates) =>
        set((state) => ({
          waypoints: state.waypoints.map((waypoint) =>
            waypoint.id === id ? { ...waypoint, ...updates } : waypoint
          ),
        })),
      
      clearWaypoints: () => set({ waypoints: [] }),
    }),
    {
      name: 'waypoint-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);