import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';

const Tab = createBottomTabNavigator();

type IoniconsName = 'home' | 'home-outline' | 'bookmark' | 'bookmark-outline' | 'library' | 'library-outline' | 'settings' | 'settings-outline';

const TabBarIcon = ({ focused, name, size = 26 }: { focused: boolean; name: IoniconsName; size?: number }) => (
  <Ionicons name={name} size={size} color={focused ? '#0D9488' : '#8E8E8E'} />
);

export default function TabLayout() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused }) => {
          let name: IoniconsName;
          if (route.name === 'index') name = focused ? 'home' : 'home-outline';
          else if (route.name === 'presets') name = focused ? 'bookmark' : 'bookmark-outline';
          else if (route.name === 'share') name = focused ? 'library' : 'library-outline';
          else if (route.name === 'settings') name = focused ? 'settings' : 'settings-outline';
          else name = 'home-outline';
          return <TabBarIcon focused={focused} name={name} />;
        },
        tabBarActiveTintColor: '#0D9488',
        tabBarInactiveTintColor: '#8E8E8E',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#DBDBDB',
          height: 56,
          paddingBottom: 0,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="index" options={{ title: 'Inicio' }}>
        {() => <React.Fragment />}
      </Tab.Screen>
      <Tab.Screen name="presets" options={{ title: 'Preajustes' }}>
        {() => <React.Fragment />}
      </Tab.Screen>
      <Tab.Screen name="share" options={{ title: 'Historial' }}>
        {() => <React.Fragment />}
      </Tab.Screen>
      <Tab.Screen name="settings" options={{ title: 'Ajustes' }}>
        {() => <React.Fragment />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}