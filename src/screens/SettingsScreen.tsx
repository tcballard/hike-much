import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useWaypointStore } from '../state/waypointStore';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { waypoints, clearWaypoints } = useWaypointStore();

  const handleClearWaypoints = () => {
    clearWaypoints();
  };

  const settingsItems = [
    {
      icon: 'location-outline',
      title: 'Waypoints',
      subtitle: `${waypoints.length} saved waypoints`,
      action: 'view',
    },
    {
      icon: 'trash-outline',
      title: 'Clear All Waypoints',
      subtitle: 'Remove all saved waypoints',
      action: 'clear',
      danger: true,
    },
    {
      icon: 'compass-outline',
      title: 'Compass Calibration',
      subtitle: 'Calibrate compass for accuracy',
      action: 'info',
    },
    {
      icon: 'sunny-outline',
      title: 'Sun Position',
      subtitle: 'Astronomical calculations',
      action: 'info',
    },
  ];

  const handleItemPress = (action: string) => {
    switch (action) {
      case 'clear':
        handleClearWaypoints();
        break;
      case 'info':
        // Could show info modals
        break;
      default:
        break;
    }
  };

  return (
    <View className="flex-1 bg-gray-900" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="px-6 py-4 border-b border-gray-700">
        <Text className="text-white text-2xl font-bold">Settings</Text>
      </View>

      <ScrollView className="flex-1">
        <View className="px-6 py-4">
          {/* App Info */}
          <View className="bg-gray-800 rounded-xl p-6 mb-6">
            <View className="items-center">
              <Ionicons name="compass" size={48} color="#3b82f6" />
              <Text className="text-white text-xl font-bold mt-3">Hiker's Compass</Text>
              <Text className="text-gray-400 text-center mt-2">
                Professional compass app for outdoor navigation with waypoint marking and sun position tracking.
              </Text>
            </View>
          </View>

          {/* Settings Items */}
          <View className="space-y-3">
            {settingsItems.map((item, index) => (
              <Pressable
                key={index}
                onPress={() => handleItemPress(item.action)}
                className="bg-gray-800 rounded-xl p-4 flex-row items-center"
              >
                <Ionicons 
                  name={item.icon as any} 
                  size={24} 
                  color={item.danger ? '#ef4444' : '#9ca3af'} 
                />
                <View className="flex-1 ml-4">
                  <Text className={`text-lg font-semibold ${item.danger ? 'text-red-400' : 'text-white'}`}>
                    {item.title}
                  </Text>
                  <Text className="text-gray-400 text-sm mt-1">{item.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#6b7280" />
              </Pressable>
            ))}
          </View>

          {/* Usage Tips */}
          <View className="mt-8 bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
            <Text className="text-blue-400 font-semibold text-lg mb-3">Usage Tips</Text>
            <View className="space-y-3">
              <View className="flex-row">
                <Ionicons name="compass-outline" size={16} color="#60a5fa" />
                <Text className="text-blue-300 text-sm ml-2 flex-1">
                  Hold device flat and away from metal objects for accurate compass readings
                </Text>
              </View>
              <View className="flex-row">
                <Ionicons name="location-outline" size={16} color="#60a5fa" />
                <Text className="text-blue-300 text-sm ml-2 flex-1">
                  Enable location services for elevation and sun position features
                </Text>
              </View>
              <View className="flex-row">
                <Ionicons name="battery-charging-outline" size={16} color="#60a5fa" />
                <Text className="text-blue-300 text-sm ml-2 flex-1">
                  Consider battery usage during long hikes - disable when not needed
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}