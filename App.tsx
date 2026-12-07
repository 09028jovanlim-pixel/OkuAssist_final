import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ProfileProvider, useProfile, useTheme } from './src/context/ProfileContext';
import AuthScreen from './src/screens/AuthScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import NavigateScreen from './src/screens/NavigateScreen';
import ChatScreen from './src/screens/ChatScreen';
import VisualScreen from './src/screens/VisualScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Tab = createBottomTabNavigator();

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const ICONS: Record<string, IconName> = {
  Home: 'home',
  Navigate: 'navigate',
  Assistant: 'chatbubbles',
  Visual: 'camera',
  Settings: 'settings',
};

function Tabs() {
  const { colors, highContrast } = useTheme();

  const navTheme = {
    ...(highContrast ? DarkTheme : DefaultTheme),
    colors: {
      ...(highContrast ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.sub,
          tabBarStyle: { minHeight: 64, paddingBottom: 6, paddingTop: 6, backgroundColor: colors.bg },
          tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
          tabBarAccessibilityLabel: route.name,
          tabBarIcon: ({ color, size }) => <Ionicons name={ICONS[route.name]} size={size + 2} color={color} />,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Navigate" component={NavigateScreen} />
        <Tab.Screen name="Assistant" component={ChatScreen} />
        <Tab.Screen name="Visual" component={VisualScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function Root() {
  const { loading: authLoading, user } = useAuth();
  const { loading, profile } = useProfile();
  const { colors, highContrast } = useTheme();

  if (authLoading || loading)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );

  return (
    <>
      <StatusBar style={highContrast ? 'light' : 'dark'} />
      {!user ? <AuthScreen /> : profile.onboarded ? <Tabs /> : <OnboardingScreen />}
    </>
  );
}

/** Profile data is loaded for whoever is logged in. */
function ProfileGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <ProfileProvider userId={user?.id ?? null} defaultName={user?.displayName ?? ''}>
      {children}
    </ProfileProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ProfileGate>
          <Root />
        </ProfileGate>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
