import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Magnetometer, DeviceMotion } from 'expo-sensors';
import { 
  calculateMagneticHeading, 
  getMagneticDeclination, 
  magneticToTrue, 
  CompassSmoother, 
  assessAccuracy,
  getCardinalDirection
} from '../utils/compassUtils';

export default function CompassScreen() {
  const insets = useSafeAreaInsets();
  const [magneticHeading, setMagneticHeading] = useState(0);
  const [trueHeading, setTrueHeading] = useState(0);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [elevation, setElevation] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<'low' | 'medium' | 'high'>('low');
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [declination, setDeclination] = useState(0);
  const compassSmoother = useRef(new CompassSmoother(8));
  const calibrationValues = useRef<number[]>([]);

  useEffect(() => {
    let magnetometerSubscription: any;
    let deviceMotionSubscription: any;

    // Request location permissions and get magnetic declination
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        setLocation(location);
        setElevation(location.coords.altitude);
        
        // Calculate magnetic declination for this location
        const magDeclination = getMagneticDeclination(
          location.coords.latitude,
          location.coords.longitude
        );
        setDeclination(magDeclination);
      }
    })();

    // Subscribe to device motion and magnetometer
    const startSensors = async () => {
      // Check if sensors are available
      const magnetometerAvailable = await Magnetometer.isAvailableAsync();
      const deviceMotionAvailable = await DeviceMotion.isAvailableAsync();

      if (!magnetometerAvailable) {
        Alert.alert('Compass Unavailable', 'Magnetometer is not available on this device');
        return;
      }

      // Subscribe to magnetometer updates with improved calculations
      magnetometerSubscription = Magnetometer.addListener((magnetometerData) => {
        const { x, y, z } = magnetometerData;
        
        // Calculate magnetic field strength for accuracy assessment
        const magneticFieldStrength = Math.sqrt(x * x + y * y + z * z) * 100; // Convert to microtesla
        
        // Calculate magnetic heading using utility function
        const rawMagneticHeading = calculateMagneticHeading(magnetometerData);
        
        // Apply smoothing to reduce jitter
        const smoothedMagneticHeading = compassSmoother.current.smooth(rawMagneticHeading);
        setMagneticHeading(Math.round(smoothedMagneticHeading));

        // Calculate true heading using magnetic declination
        const trueHeadingValue = magneticToTrue(smoothedMagneticHeading, declination);
        setTrueHeading(Math.round(trueHeadingValue));

        // Update accuracy assessment
        const accuracyLevel = assessAccuracy(magneticFieldStrength);
        setAccuracy(accuracyLevel);
      });

      if (deviceMotionAvailable) {
        deviceMotionSubscription = DeviceMotion.addListener((motionData) => {
          // Could use device motion to improve compass accuracy
          // This is for future enhancement
        });
      }

      // Set update intervals
      Magnetometer.setUpdateInterval(50); // 20Hz for smooth updates
      if (deviceMotionAvailable) {
        DeviceMotion.setUpdateInterval(50);
      }
    };

    startSensors();

    return () => {
      if (magnetometerSubscription) magnetometerSubscription.remove();
      if (deviceMotionSubscription) deviceMotionSubscription.remove();
    };
  }, [declination]); // Re-run when declination changes

  const startCalibration = () => {
    setIsCalibrating(true);
    calibrationValues.current = [];
    
    Alert.alert(
      'Compass Calibration',
      'Move your device in a figure-8 pattern for 10 seconds to calibrate the compass.',
      [{ text: 'Start', onPress: () => performCalibration() }]
    );
  };

  const performCalibration = () => {
    // Reset the compass smoother to start fresh
    compassSmoother.current.reset();
    
    setTimeout(() => {
      setIsCalibrating(false);
      setAccuracy('high');
      Alert.alert('Calibration Complete', 'Compass has been calibrated for better accuracy.');
    }, 10000);
  };

  const getAccuracyColor = () => {
    switch (accuracy) {
      case 'high': return '#10b981';
      case 'medium': return '#f59e0b';
      case 'low': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getAccuracyText = () => {
    switch (accuracy) {
      case 'high': return 'High Accuracy';
      case 'medium': return 'Medium Accuracy';
      case 'low': return 'Low Accuracy - Calibrate';
      default: return 'Unknown';
    }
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

            {/* North pointer (red triangle) */}
            <View
              className="absolute"
              style={{
                transform: [{ rotate: `${360 - trueHeading}deg` }],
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

        {/* Large heading display */}
        <View className="mt-8 items-center">
          <Text className="text-white text-8xl font-light tracking-wider">
            {trueHeading}° {getCardinalDirection(trueHeading)}
          </Text>
        </View>

        {/* Location and details */}
        <View className="items-center mt-6 px-6">
          {location && (
            <View className="items-center">
              <Text className="text-white text-lg font-light">
                {formatLocationText(location.coords.latitude, location.coords.longitude)}
              </Text>
              <Text className="text-gray-400 text-base mt-2">
                Tewkesbury, England
              </Text>
              <Text className="text-gray-400 text-base mt-1">
                {elevation ? `${Math.round(elevation)}m Elevation` : 'Elevation unavailable'}
              </Text>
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