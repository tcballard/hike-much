import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useWaypointStore } from '../state/waypointStore';

interface Waypoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timestamp: number;
}

export default function WaypointsScreen() {
  const insets = useSafeAreaInsets();
  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const { waypoints, addWaypoint, removeWaypoint } = useWaypointStore();

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setCurrentLocation(location);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c * 1000; // Return in meters
  };

  const calculateBearing = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    
    const y = Math.sin(dLon) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
    
    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360;
  };

  const addCurrentLocationWaypoint = async () => {
    if (!currentLocation) {
      Alert.alert('Error', 'Unable to get current location');
      return;
    }

    const waypointCount = waypoints.length + 1;
    const newWaypoint: Waypoint = {
      id: Date.now().toString(),
      name: `Waypoint ${waypointCount}`,
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
      elevation: currentLocation.coords.altitude || undefined,
      timestamp: Date.now(),
    };

    addWaypoint(newWaypoint);
  };

  const formatDistance = (meters: number) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  return (
    <View className="flex-1 bg-gray-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-700 flex-row justify-between items-center">
        <Text className="text-white text-2xl font-bold">Waypoints</Text>
        <Pressable
          onPress={addCurrentLocationWaypoint}
          className="bg-blue-600 px-4 py-2 rounded-lg flex-row items-center"
        >
          <Ionicons name="add" size={20} color="white" />
          <Text className="text-white font-semibold ml-1">Add</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-6">
        {waypoints.length === 0 ? (
          <View className="flex-1 items-center justify-center py-20">
            <Ionicons name="location-outline" size={64} color="#6b7280" />
            <Text className="text-gray-400 text-lg text-center mt-4">
              No waypoints saved yet
            </Text>
            <Text className="text-gray-500 text-center mt-2">
              Tap "Add" to save your current location
            </Text>
          </View>
        ) : (
          <View className="py-4">
            {waypoints.map((waypoint, index) => {
              const distance = currentLocation
                ? calculateDistance(
                    currentLocation.coords.latitude,
                    currentLocation.coords.longitude,
                    waypoint.latitude,
                    waypoint.longitude
                  )
                : null;

              const bearing = currentLocation
                ? calculateBearing(
                    currentLocation.coords.latitude,
                    currentLocation.coords.longitude,
                    waypoint.latitude,
                    waypoint.longitude
                  )
                : null;

              return (
                <View key={waypoint.id} className="bg-gray-800 rounded-xl p-4 mb-4">
                  <View className="flex-row justify-between items-start mb-3">
                    <View className="flex-1">
                      <Text className="text-white text-lg font-semibold">
                        {waypoint.name}
                      </Text>
                      <Text className="text-gray-400 text-sm">
                        {new Date(waypoint.timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => removeWaypoint(waypoint.id)}
                      className="p-2"
                    >
                      <Ionicons name="trash-outline" size={20} color="#ef4444" />
                    </Pressable>
                  </View>

                  <View className="space-y-2">
                    <View className="flex-row justify-between">
                      <Text className="text-gray-300">Coordinates</Text>
                      <Text className="text-white">
                        {waypoint.latitude.toFixed(4)}°, {waypoint.longitude.toFixed(4)}°
                      </Text>
                    </View>

                    {waypoint.elevation && (
                      <View className="flex-row justify-between">
                        <Text className="text-gray-300">Elevation</Text>
                        <Text className="text-white">{Math.round(waypoint.elevation)}m</Text>
                      </View>
                    )}

                    {distance !== null && (
                      <View className="flex-row justify-between">
                        <Text className="text-gray-300">Distance</Text>
                        <Text className="text-white">{formatDistance(distance)}</Text>
                      </View>
                    )}

                    {bearing !== null && (
                      <View className="flex-row justify-between">
                        <Text className="text-gray-300">Bearing</Text>
                        <Text className="text-white">{Math.round(bearing)}°</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}