import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

interface SunTimes {
  sunrise: Date;
  sunset: Date;
  solarNoon: Date;
}

interface SunPosition {
  azimuth: number;
  elevation: number;
}

export default function SunScreen() {
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [sunTimes, setSunTimes] = useState<SunTimes | null>(null);
  const [sunPosition, setSunPosition] = useState<SunPosition | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    // Request location permissions and get current location
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation(location);
      }
    })();

    // Update current time every second
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (location) {
      const times = calculateSunTimes(location.coords.latitude, location.coords.longitude, new Date());
      setSunTimes(times);
      
      const position = calculateSunPosition(
        location.coords.latitude,
        location.coords.longitude,
        new Date()
      );
      setSunPosition(position);
    }
  }, [location, currentTime]);

  // Simplified sun calculations
  const calculateSunTimes = (lat: number, lng: number, date: Date): SunTimes => {
    const deg2rad = (deg: number) => deg * (Math.PI / 180);
    const rad2deg = (rad: number) => rad * (180 / Math.PI);

    const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);
    
    // Solar declination
    const declination = 23.45 * Math.sin(deg2rad(360 * (284 + dayOfYear) / 365));
    
    // Hour angle for sunrise/sunset
    const hourAngle = Math.acos(-Math.tan(deg2rad(lat)) * Math.tan(deg2rad(declination)));
    
    // Solar noon (simplified - should use equation of time)
    const solarNoon = new Date(date);
    solarNoon.setHours(12, 0, 0, 0);
    
    // Sunrise and sunset times (simplified calculation)
    const sunriseHour = 12 - rad2deg(hourAngle) / 15;
    const sunsetHour = 12 + rad2deg(hourAngle) / 15;
    
    const sunrise = new Date(date);
    const sunset = new Date(date);
    
    sunrise.setHours(Math.floor(sunriseHour), Math.round((sunriseHour % 1) * 60), 0, 0);
    sunset.setHours(Math.floor(sunsetHour), Math.round((sunsetHour % 1) * 60), 0, 0);

    return { sunrise, sunset, solarNoon };
  };

  const calculateSunPosition = (lat: number, lng: number, date: Date): SunPosition => {
    const deg2rad = (deg: number) => deg * (Math.PI / 180);
    const rad2deg = (rad: number) => rad * (180 / Math.PI);

    const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000);
    
    // Solar declination
    const declination = 23.45 * Math.sin(deg2rad(360 * (284 + dayOfYear) / 365));
    
    // Hour angle
    const hourAngle = 15 * (date.getHours() + date.getMinutes() / 60 - 12);
    
    // Solar elevation angle
    const elevation = Math.asin(
      Math.sin(deg2rad(lat)) * Math.sin(deg2rad(declination)) +
      Math.cos(deg2rad(lat)) * Math.cos(deg2rad(declination)) * Math.cos(deg2rad(hourAngle))
    );
    
    // Solar azimuth angle
    const azimuth = Math.atan2(
      Math.sin(deg2rad(hourAngle)),
      Math.cos(deg2rad(hourAngle)) * Math.sin(deg2rad(lat)) - Math.tan(deg2rad(declination)) * Math.cos(deg2rad(lat))
    );

    return {
      elevation: rad2deg(elevation),
      azimuth: (rad2deg(azimuth) + 180) % 360 // Convert to 0-360 degrees
    };
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getSunPhase = () => {
    if (!sunTimes) return 'Unknown';
    
    const now = currentTime;
    if (now < sunTimes.sunrise) return 'Pre-dawn';
    if (now < sunTimes.solarNoon) return 'Morning';
    if (now < sunTimes.sunset) return 'Afternoon';
    return 'Night';
  };

  const getTimeUntilSunset = () => {
    if (!sunTimes) return null;
    
    const now = currentTime.getTime();
    const sunset = sunTimes.sunset.getTime();
    
    if (now > sunset) return null;
    
    const diff = sunset - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  return (
    <View className="flex-1 bg-gray-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-700">
        <Text className="text-white text-2xl font-bold">Sun Position</Text>
        {location && (
          <Text className="text-gray-400 text-sm mt-1">
            {location.coords.latitude.toFixed(4)}°, {location.coords.longitude.toFixed(4)}°
          </Text>
        )}
      </View>

      <View className="flex-1 px-6 py-6">
        {/* Sun Position Compass */}
        <View className="items-center mb-8">
          <View className="relative w-64 h-64">
            {/* Compass Circle */}
            <View className="w-full h-full rounded-full border-2 border-yellow-400/30 items-center justify-center">
              {/* Direction Labels */}
              {['N', 'E', 'S', 'W'].map((dir, index) => (
                <View
                  key={dir}
                  className="absolute"
                  style={{
                    transform: [
                      { rotate: `${index * 90}deg` },
                      { translateY: -110 },
                    ],
                  }}
                >
                  <Text className="text-yellow-400 text-lg font-bold">{dir}</Text>
                </View>
              ))}

              {/* Sun Position Indicator */}
              {sunPosition && sunPosition.elevation > 0 && (
                <View
                  className="absolute"
                  style={{
                    transform: [
                      { rotate: `${sunPosition.azimuth}deg` },
                      { translateY: -80 + (1 - sunPosition.elevation / 90) * 60 },
                    ],
                  }}
                >
                  <Ionicons name="sunny" size={24} color="#fbbf24" />
                </View>
              )}

              {/* Center */}
              <View className="w-3 h-3 bg-yellow-400 rounded-full" />
            </View>
          </View>

          {/* Sun Position Data */}
          <View className="mt-4 items-center">
            <Text className="text-yellow-400 text-xl font-bold">{getSunPhase()}</Text>
            {sunPosition && (
              <View className="flex-row mt-2 space-x-4">
                <Text className="text-gray-300">
                  Azimuth: <Text className="text-white">{Math.round(sunPosition.azimuth)}°</Text>
                </Text>
                <Text className="text-gray-300">
                  Elevation: <Text className="text-white">{Math.round(sunPosition.elevation)}°</Text>
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Sun Times Info */}
        {sunTimes && (
          <View className="bg-gray-800 rounded-xl p-6">
            <Text className="text-white text-lg font-bold mb-4">Today's Sun Times</Text>
            
            <View className="space-y-3">
              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center">
                  <Ionicons name="sunny-outline" size={20} color="#f59e0b" />
                  <Text className="text-gray-300 ml-3">Sunrise</Text>
                </View>
                <Text className="text-white font-semibold">{formatTime(sunTimes.sunrise)}</Text>
              </View>

              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center">
                  <Ionicons name="sunny" size={20} color="#f59e0b" />
                  <Text className="text-gray-300 ml-3">Solar Noon</Text>
                </View>
                <Text className="text-white font-semibold">{formatTime(sunTimes.solarNoon)}</Text>
              </View>

              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center">
                  <Ionicons name="moon-outline" size={20} color="#f59e0b" />
                  <Text className="text-gray-300 ml-3">Sunset</Text>
                </View>
                <Text className="text-white font-semibold">{formatTime(sunTimes.sunset)}</Text>
              </View>

              {getTimeUntilSunset() && (
                <View className="flex-row justify-between items-center pt-2 border-t border-gray-700">
                  <Text className="text-gray-300">Time until sunset</Text>
                  <Text className="text-orange-400 font-semibold">{getTimeUntilSunset()}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {!location && (
          <View className="flex-1 items-center justify-center">
            <Ionicons name="location-outline" size={64} color="#6b7280" />
            <Text className="text-gray-400 text-lg text-center mt-4">
              Enable location access to see sun position
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}