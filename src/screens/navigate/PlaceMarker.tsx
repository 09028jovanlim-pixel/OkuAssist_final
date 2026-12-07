import React from 'react';
import { View } from 'react-native';
import { Marker } from '@maplibre/maplibre-react-native';
import { AppText } from '../../components/ui';
import { useTheme } from '../../context/ProfileContext';
import { VERDICT_TEXT, Verdict } from '../../services/accessibility';
import { Place } from '../../types';
import { verdictColor } from './helpers';

/** A map pin with the verdict symbol (✓ ! ✕) drawn inside a colored circle. */
export const PlaceMarker = React.memo(function PlaceMarker({
  place,
  verdict,
  selected,
  onPress,
}: {
  place: Place;
  verdict: Verdict;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, highContrast } = useTheme();
  const size = selected ? 48 : 40;
  return (
    <Marker id={place.id} lngLat={[place.lng, place.lat]} anchor="center" onPress={onPress}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors[verdictColor(verdict)],
          borderWidth: 3,
          borderColor: highContrast ? colors.text : '#FFFFFF',
        }}
      >
        <AppText weight="700" size={20} style={{ color: highContrast ? '#000000' : '#FFFFFF' }}>
          {VERDICT_TEXT[verdict].icon}
        </AppText>
      </View>
    </Marker>
  );
});
