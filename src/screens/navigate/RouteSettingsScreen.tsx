import React from 'react';
import { ScrollView } from 'react-native';
import { AppText } from '../../components/ui';
import { RoutePrefsCard } from '../../components/RoutePrefsCard';
import { useTheme } from '../../context/ProfileContext';

export default function RouteSettingsScreen() {
  const { colors } = useTheme();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20 }}>
      <RoutePrefsCard />
      <AppText color="sub" size={13}>
        These settings are saved with your profile and used the next time you plan a route.
      </AppText>
    </ScrollView>
  );
}
