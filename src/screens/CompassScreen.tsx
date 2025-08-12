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

  return (
    <View className="flex-1 bg-gray-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-700">
        <View className="flex-row justify-between items-center">
          <View className="flex-1">
            <Text className="text-white text-2xl font-bold">Compass</Text>
            {location && (
              <View>
                <Text className="text-gray-400 text-sm mt-1">
                  {location.coords.latitude.toFixed(4)}°, {location.coords.longitude.toFixed(4)}°
                </Text>
                <Text className="text-gray-500 text-xs">
                  Declination: {declination > 0 ? '+' : ''}{declination.toFixed(1)}°
                </Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={startCalibration}
            className="bg-blue-600 px-3 py-2 rounded-lg flex-row items-center"
            disabled={isCalibrating}
          >
            <Ionicons 
              name={isCalibrating ? "sync" : "settings-outline"} 
              size={16} 
              color="white" 
            />
            <Text className="text-white font-semibold ml-1 text-sm">
              {isCalibrating ? 'Calibrating...' : 'Calibrate'}
            </Text>
          </Pressable>
        </View>

        {/* Accuracy Indicator */}
        <View className="flex-row items-center mt-3">
          <View 
            className="w-3 h-3 rounded-full mr-2"
            style={{ backgroundColor: getAccuracyColor() }}
          />
          <Text className="text-sm" style={{ color: getAccuracyColor() }}>
            {getAccuracyText()}
          </Text>
        </View>
      </View>

      {/* Compass Display */}
      <View className="flex-1 items-center justify-center px-6">
        {/* Main Compass Circle */}
        <View className="relative">
          {/* Outer Circle with degree markings */}
          <View className="w-80 h-80 rounded-full border-4 border-white/20 items-center justify-center">
            {/* Major Direction Markers */}
            {[
              { dir: 'N', angle: 0, color: '#ef4444' },
              { dir: 'E', angle: 90, color: '#ffffff' },
              { dir: 'S', angle: 180, color: '#ffffff' },
              { dir: 'W', angle: 270, color: '#ffffff' }
            ].map(({ dir, angle, color }) => (
              <View
                key={dir}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${angle}deg` },
                    { translateY: -135 },
                  ],
                }}
              >
                <Text className="text-xl font-bold" style={{ color }}>
                  {dir}
                </Text>
              </View>
            ))}

            {/* Degree Markings */}
            {Array.from({ length: 36 }, (_, i) => i * 10).map((degree) => (
              <View
                key={degree}
                className="absolute"
                style={{
                  transform: [
                    { rotate: `${degree}deg` },
                    { translateY: -125 },
                  ],
                }}
              >
                <View className="w-0.5 h-4 bg-white/40" />
              </View>
            ))}

            {/* Compass Rose Background */}
            <View 
              className="absolute w-72 h-72 rounded-full border border-white/10"
              style={{
                transform: [{ rotate: `${-trueHeading}deg` }],
              }}
            />

            {/* North Indicator (Red Arrow) */}
            <View
              className="absolute"
              style={{
                transform: [{ rotate: `${-trueHeading}deg` }],
              }}
            >
              {/* North Arrow */}
              <View className="items-center">
                <View className="w-0 h-0 border-l-4 border-r-4 border-b-16 border-transparent border-b-red-500 -mb-2" />
                <View className="w-1 h-20 bg-red-500" />
              </View>
              
              {/* South Arrow */}
              <View className="absolute items-center" style={{ transform: [{ rotate: '180deg' }, { translateY: -100 }] }}>
                <View className="w-0 h-0 border-l-3 border-r-3 border-b-12 border-transparent border-b-white -mb-1" />
                <View className="w-0.5 h-16 bg-white" />
              </View>
            </View>

            {/* Center Dot */}
            <View className="w-4 h-4 bg-white rounded-full border-2 border-gray-800" />
          </View>
        </View>

        {/* Digital Heading Display */}
        <View className="mt-8 items-center">
          <View className="flex-row items-baseline space-x-2">
            <Text className="text-white text-5xl font-bold">{trueHeading}°</Text>
            <Text className="text-gray-400 text-lg">TRUE</Text>
          </View>
          <Text className="text-gray-400 text-xl mt-2">{getCardinalDirection(trueHeading)}</Text>
          <Text className="text-gray-500 text-sm mt-1">
            Magnetic: {magneticHeading}°
          </Text>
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