import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

const Tab = createBottomTabNavigator();

type IoniconsName = 'home' | 'home-outline' | 'bookmark' | 'bookmark-outline' | 'library' | 'library-outline' | 'settings' | 'settings-outline';

const TabBarIcon = ({ focused, name, size = 26 }: { focused: boolean; name: IoniconsName; size?: number }) => (
  <Ionicons name={name} size={size} color={focused ? '#E1306C' : '#8E8E8E'} />
);

export default function TabLayout() {
  return (
    <Tab.Navigator
      screenOptions={({ route }: { route: { name: string } }) => ({
        tabBarIcon: ({ focused }: { focused: boolean }) => {
          let name: IoniconsName;
          if (route.name === 'index') name = focused ? 'home' : 'home-outline';
          else if (route.name === 'presets') name = focused ? 'bookmark' : 'bookmark-outline';
          else if (route.name === 'share') name = focused ? 'library' : 'library-outline';
          else if (route.name === 'settings') name = focused ? 'settings' : 'settings-outline';
          else name = 'home-outline';
          return <TabBarIcon focused={focused} name={name} />;
        },
        tabBarActiveTintColor: '#E1306C',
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
      <Tab.Screen name="index" options={{ title: 'Inicio' }} />
      <Tab.Screen name="presets" options={{ title: 'Preajustes' }} />
      <Tab.Screen name="share" options={{ title: 'Historial' }} />
      <Tab.Screen name="settings" options={{ title: 'Ajustes' }} />
    </Tab.Navigator>
  );
}