import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Magnetometer } from 'expo-sensors';

export default function CompassScreen() {
  const insets = useSafeAreaInsets();
  const [heading, setHeading] = useState(0);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [elevation, setElevation] = useState<number | null>(null);

  useEffect(() => {
    // Request location permissions
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation(location);
        setElevation(location.coords.altitude);
      }
    })();

    // Subscribe to magnetometer updates
    const subscription = Magnetometer.addListener((data) => {
      let { x, y } = data;
      let angle = Math.atan2(y, x) * (180 / Math.PI);
      angle = (angle + 360) % 360;
      setHeading(Math.round(angle));
    });

    Magnetometer.setUpdateInterval(100);

    return () => subscription && subscription.remove();
  }, []);

  const getDirectionText = (heading: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(heading / 45) % 8;
    return directions[index];
  };

  return (
    <View className="flex-1 bg-gray-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-700">
        <Text className="text-white text-2xl font-bold">Compass</Text>
        {location && (
          <Text className="text-gray-400 text-sm mt-1">
            {location.coords.latitude.toFixed(4)}°, {location.coords.longitude.toFixed(4)}°
          </Text>
        )}
      </View>

      {/* Compass Display */}
      <View className="flex-1 items-center justify-center px-6">
        {/* Main Compass Circle */}
        <View className="relative">
          {/* Outer Circle */}
          <View className="w-80 h-80 rounded-full border-4 border-white/20 items-center justify-center">
            {/* Direction Markers */}
            {['N', 'E', 'S', 'W'].map((dir, index) => (
              <View
                key={dir}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${index * 90}deg` },
                    { translateY: -140 },
                  ],
                }}
              >
                <Text className="text-white text-xl font-bold">{dir}</Text>
              </View>
            ))}

            {/* Compass Needle */}
            <View
              className="absolute"
              style={{
                transform: [{ rotate: `${-heading}deg` }],
              }}
            >
              <Ionicons name="arrow-up" size={60} color="#ef4444" />
            </View>

            {/* Center Dot */}
            <View className="w-4 h-4 bg-white rounded-full" />
          </View>
        </View>

        {/* Digital Heading Display */}
        <View className="mt-8 items-center">
          <Text className="text-white text-6xl font-bold">{heading}°</Text>
          <Text className="text-gray-400 text-xl mt-2">{getDirectionText(heading)}</Text>
        </View>

        {/* Additional Info */}
        <View className="mt-8 bg-gray-800 rounded-xl p-4 w-full">
          <View className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center">
              <Ionicons name="location-outline" size={20} color="#9ca3af" />
              <Text className="text-gray-300 ml-2">Elevation</Text>
            </View>
            <Text className="text-white font-semibold">
              {elevation ? `${Math.round(elevation)}m` : '--'}
            </Text>
          </View>

          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center">
              <Ionicons name="sunny-outline" size={20} color="#9ca3af" />
              <Text className="text-gray-300 ml-2">Sun Position</Text>
            </View>
            <Text className="text-white font-semibold">Coming Soon</Text>
          </View>
        </View>
      </View>
    </View>
  );
}