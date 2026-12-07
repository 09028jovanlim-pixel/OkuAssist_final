import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ProfileContext';
import DetailScreen from './navigate/DetailScreen';
import PlacesScreen from './navigate/PlacesScreen';
import RouteScreen from './navigate/RouteScreen';
import RouteSettingsScreen from './navigate/RouteSettingsScreen';
import { NavStack } from './navigate/navTypes';

const S = createNativeStackNavigator<NavStack>();

/** The Navigate tab: places, place details, routes and route settings. Each screen lives in ./navigate */
export default function NavigateScreen() {
  const { colors } = useTheme();
  return (
    <S.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
      }}
    >
      <S.Screen name="List" component={PlacesScreen} options={{ headerShown: false }} />
      <S.Screen name="Detail" component={DetailScreen} options={{ title: 'Place details' }} />
      <S.Screen name="Route" component={RouteScreen} options={{ title: 'Route' }} />
      <S.Screen name="RouteSettings" component={RouteSettingsScreen} options={{ title: 'Route settings' }} />
    </S.Navigator>
  );
}
