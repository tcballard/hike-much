import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { getCardinalDirection } from '../utils/compassUtils';

export default function CompassScreen() {
  const insets = useSafeAreaInsets();
  const [heading, setHeading] = useState<Location.LocationHeadingObject | null>(null);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [elevation, setElevation] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<Location.LocationAccuracy>(Location.LocationAccuracy.Low);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [locationName, setLocationName] = useState<string | null>(null);

  useEffect(() => {
    let headingSubscription: Location.LocationSubscription | null = null;
    let locationSubscription: Location.LocationSubscription | null = null;

    const startLocationServices = async () => {
      try {
        // Request location permissions
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission denied', 'Location permission is required for compass functionality');
          return;
        }

        // Get initial location
        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation(currentLocation);
        setElevation(currentLocation.coords.altitude);

        // Get location name
        try {
          const reverseGeocode = await Location.reverseGeocodeAsync({
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
          });
          if (reverseGeocode[0]) {
            const { city, region, country } = reverseGeocode[0];
            setLocationName(`${city || region}, ${country}`);
          }
        } catch (error) {
          console.log('Reverse geocoding failed:', error);
        }

        // Subscribe to heading updates - this uses iOS native compass
        headingSubscription = await Location.watchHeadingAsync((headingData) => {
          setHeading(headingData);
          // Update accuracy based on iOS native accuracy
          setAccuracy(headingData.accuracy);
        });

        // Subscribe to location updates for elevation changes
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000, // Update every 5 seconds
            distanceInterval: 10, // Update every 10 meters
          },
          (locationUpdate) => {
            setLocation(locationUpdate);
            setElevation(locationUpdate.coords.altitude);
          }
        );

      } catch (error) {
        console.error('Error starting location services:', error);
        Alert.alert('Error', 'Failed to start location services');
      }
    };

    startLocationServices();

    return () => {
      if (headingSubscription) {
        headingSubscription.remove();
      }
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, []);

  const startCalibration = () => {
    setIsCalibrating(true);
    
    Alert.alert(
      'Compass Calibration',
      'Move your device in a figure-8 pattern until calibration completes. This uses the same calibration as iOS Compass app.',
      [
        { text: 'Cancel', onPress: () => setIsCalibrating(false), style: 'cancel' },
        { text: 'Start', onPress: () => performCalibration() }
      ]
    );
  };

  const performCalibration = () => {
    // The calibration is handled by iOS internally through Location.watchHeadingAsync
    // We just provide user feedback
    setTimeout(() => {
      setIsCalibrating(false);
      Alert.alert('Calibration', 'Compass calibration relies on iOS system calibration. Continue moving in figure-8 pattern if accuracy is still low.');
    }, 8000);
  };

  const getAccuracyColor = () => {
    if (!heading) return '#6b7280';
    
    // iOS accuracy is in degrees - lower is better
    if (heading.accuracy < 5) return '#10b981'; // High accuracy
    if (heading.accuracy < 15) return '#f59e0b'; // Medium accuracy
    return '#ef4444'; // Low accuracy
  };

  const getAccuracyText = () => {
    if (!heading) return 'No heading data';
    
    if (heading.accuracy < 5) return `High Accuracy (±${heading.accuracy.toFixed(1)}°)`;
    if (heading.accuracy < 15) return `Medium Accuracy (±${heading.accuracy.toFixed(1)}°)`;
    return `Low Accuracy (±${heading.accuracy.toFixed(1)}°) - Calibrate`;
  };

  // Get the true heading from iOS (already corrected for magnetic declination)
  const getTrueHeading = () => {
    return heading?.trueHeading ?? 0;
  };

  // Get the magnetic heading from iOS
  const getMagneticHeading = () => {
    return heading?.magHeading ?? 0;
  };

  const formatLocationText = (lat: number, lng: number) => {
    const formatCoordinate = (coord: number, isLat: boolean) => {
      const abs = Math.abs(coord);
      const degrees = Math.floor(abs);
      const minutes = Math.floor((abs - degrees) * 60);
      const seconds = Math.floor(((abs - degrees) * 60 - minutes) * 60);
      const direction = isLat ? (coord >= 0 ? 'N' : 'S') : (coord >= 0 ? 'E' : 'W');
      return `${degrees}°${minutes}'${seconds}" ${direction}`;
    };
    
    return `${formatCoordinate(lat, true)} ${formatCoordinate(lng, false)}`;
  };

  const getLocationName = async () => {
    if (location) {
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        if (reverseGeocode[0]) {
          const { city, region, country } = reverseGeocode[0];
          return `${city}, ${country}`;
        }
      } catch (error) {
        console.log('Reverse geocoding failed');
      }
    }
    return null;
  };

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>

      {/* Main Compass Display */}
      <View className="flex-1 items-center justify-center">
        {/* Compass Container */}
        <View className="relative w-96 h-96 items-center justify-center">
          
          {/* Outer degree numbers */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((degree) => (
            <View
              key={degree}
              className="absolute"
              style={{
                transform: [
                  { rotate: `${degree}deg` },
                  { translateY: -180 },
                ],
              }}
            >
              <Text className="text-white text-lg font-light" style={{ transform: [{ rotate: `${-degree}deg` }] }}>
                {degree}
              </Text>
            </View>
          ))}

          {/* Main compass circle */}
          <View className="w-80 h-80 rounded-full border-2 border-white items-center justify-center">
            
            {/* Degree tick marks - Major (every 10 degrees) */}
            {Array.from({ length: 36 }, (_, i) => i * 10).map((degree) => (
              <View
                key={`major-${degree}`}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${degree}deg` },
                    { translateY: -158 },
                  ],
                }}
              >
                <View className="w-0.5 h-6 bg-white" />
              </View>
            ))}

            {/* Degree tick marks - Minor (every 5 degrees) */}
            {Array.from({ length: 72 }, (_, i) => i * 5).filter(deg => deg % 10 !== 0).map((degree) => (
              <View
                key={`minor-${degree}`}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${degree}deg` },
                    { translateY: -158 },
                  ],
                }}
              >
                <View className="w-0.5 h-3 bg-white/60" />
              </View>
            ))}

            {/* Cardinal Direction Letters */}
            {[
              { dir: 'N', angle: 0 },
              { dir: 'E', angle: 90 },
              { dir: 'S', angle: 180 },
              { dir: 'W', angle: 270 }
            ].map(({ dir, angle }) => (
              <View
                key={dir}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${angle}deg` },
                    { translateY: -130 },
                  ],
                }}
              >
                <Text className="text-white text-2xl font-bold" style={{ transform: [{ rotate: `${-angle}deg` }] }}>
                  {dir}
                </Text>
              </View>
            ))}

            {/* Inner circle with crosshairs */}
            <View className="w-48 h-48 rounded-full border border-gray-600 items-center justify-center">
              {/* Crosshairs */}
              <View className="absolute w-full h-0.5 bg-gray-600" />
              <View className="absolute w-0.5 h-full bg-gray-600" />
              
              {/* Center circle */}
              <View className="w-8 h-8 rounded-full bg-gray-700 border-2 border-white" />
            </View>

            {/* North pointer (red triangle) - using iOS native true heading */}
            <View
              className="absolute"
              style={{
                transform: [{ rotate: `${360 - getTrueHeading()}deg` }],
              }}
            >
              <View 
                className="absolute"
                style={{
                  transform: [{ translateY: -145 }],
                }}
              >
                <View className="w-0 h-0 border-l-3 border-r-3 border-b-6 border-transparent border-b-red-500" />
              </View>
            </View>
          </View>
        </View>

        {/* Large heading display - using iOS native values */}
        <View className="mt-8 items-center">
          <Text className="text-white text-8xl font-light tracking-wider">
            {Math.round(getTrueHeading())}° {getCardinalDirection(getTrueHeading())}
          </Text>
        </View>

        {/* Accuracy indicator */}
        <View className="flex-row items-center justify-center mt-2">
          <View 
            className="w-2 h-2 rounded-full mr-2"
            style={{ backgroundColor: getAccuracyColor() }}
          />
          <Text className="text-xs" style={{ color: getAccuracyColor() }}>
            {getAccuracyText()}
          </Text>
        </View>

        {/* Location and details */}
        <View className="items-center mt-6 px-6">
          {location && (
            <View className="items-center">
              <Text className="text-white text-lg font-light">
                {formatLocationText(location.coords.latitude, location.coords.longitude)}
              </Text>
              {locationName && (
                <Text className="text-gray-400 text-base mt-2">
                  {locationName}
                </Text>
              )}
              <Text className="text-gray-400 text-base mt-1">
                {elevation ? `${Math.round(elevation)}m Elevation` : 'Elevation unavailable'}
              </Text>
              {heading && (
                <View className="items-center mt-3">
                  <Text className="text-gray-500 text-sm">
                    Magnetic: {Math.round(getMagneticHeading())}°
                  </Text>
                  <Text className="text-gray-500 text-sm">
                    True: {Math.round(getTrueHeading())}°
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Settings button - minimalist */}
        <Pressable
          onPress={startCalibration}
          className="mt-8 py-3 px-6 bg-gray-800/50 rounded-full"
          disabled={isCalibrating}
        >
          <Text className="text-white text-sm">
            {isCalibrating ? 'Calibrating...' : 'Calibrate Compass'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}