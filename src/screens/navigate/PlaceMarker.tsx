import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Marker } from 'react-native-maps';
import { AppText } from '../../components/ui';
import { useTheme } from '../../context/ProfileContext';
import { VERDICT_TEXT, Verdict } from '../../services/accessibility';
import { Place } from '../../types';
import { verdictColor } from './helpers';

/**
 * A map pin. The pin is redrawn only for a moment when it changes: leaving "tracksViewChanges" on
 * makes maps with many pins slow and flickery, but turning it off straight away can leave a blank pin.
 */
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
  const [track, setTrack] = useState(true);
  useEffect(() => {
    setTrack(true);
    const t = setTimeout(() => setTrack(false), 700);
    return () => clearTimeout(t);
  }, [verdict, selected, highContrast]);

  const size = selected ? 48 : 40;
  return (
    <Marker
      coordinate={{ latitude: place.lat, longitude: place.lng }}
      title={place.name}
      description={VERDICT_TEXT[verdict].label}
      tracksViewChanges={track}
      onPress={onPress}
    >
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
