import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ProfileContext';
import HomeMenu from './home/HomeMenu';
import TodayScreen from './home/TodayScreen';
import AlarmsScreen from './home/AlarmsScreen';
import CalendarScreen from './home/CalendarScreen';
import CommunityScreen from './home/CommunityScreen';
import ProfileScreen from './home/ProfileScreen';
import type { HomeStack } from './home/types';

const Stack = createNativeStackNavigator<HomeStack>();

/** The Home tab: a menu of four sections plus the profile page. */
export default function HomeScreen() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
      }}
    >
      <Stack.Screen name="Menu" component={HomeMenu} options={{ headerShown: false }} />
      <Stack.Screen name="Today" component={TodayScreen} options={{ title: "Today's tasks" }} />
      <Stack.Screen name="Alarms" component={AlarmsScreen} options={{ title: 'Alarms' }} />
      <Stack.Screen name="Calendar" component={CalendarScreen} options={{ title: 'Calendar' }} />
      <Stack.Screen name="Community" component={CommunityScreen} options={{ title: 'Community' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'My profile' }} />
    </Stack.Navigator>
  );
}
