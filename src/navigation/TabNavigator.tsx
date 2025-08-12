import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import CompassScreen from '../screens/CompassScreen';
import WaypointsScreen from '../screens/WaypointsScreen';
import SunScreen from '../screens/SunScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1f2937',
          borderTopColor: '#374151',
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          switch (route.name) {
            case 'Compass':
              iconName = focused ? 'compass' : 'compass-outline';
              break;
            case 'Waypoints':
              iconName = focused ? 'location' : 'location-outline';
              break;
            case 'Sun':
              iconName = focused ? 'sunny' : 'sunny-outline';
              break;
            case 'Settings':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'circle-outline';
          }

          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Compass" component={CompassScreen} />
      <Tab.Screen name="Waypoints" component={WaypointsScreen} />
      <Tab.Screen name="Sun" component={SunScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}