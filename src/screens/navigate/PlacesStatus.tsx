import React from 'react';
import { AppText, BigButton, Card } from '../../components/ui';
import { useTheme } from '../../context/ProfileContext';
import { PlacesInfo } from './hooks';

/** Tells the user, in words, where the places on screen came from and what went wrong if anything did. */
export function PlacesStatus({
  status,
  info,
  error,
  locState,
  canRetry,
  onRetry,
  onDemo,
}: {
  status: 'idle' | 'loading' | 'ready' | 'error';
  info: PlacesInfo | null;
  error: string;
  locState: 'asking' | 'ok' | 'denied';
  canRetry: boolean;
  onRetry: () => void;
  onDemo: () => void;
}) {
  const { colors } = useTheme();

  if (status === 'loading') {
    return (
      <Card accessibilityLiveRegion="polite">
        <AppText weight="700">Loading real places…</AppText>
        <AppText color="sub" size={14}>
          This can take up to a minute if the server was asleep.
        </AppText>
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card style={{ borderColor: colors.bad, borderWidth: 3 }} accessibilityLiveRegion="polite">
        <AppText weight="700" color="bad">
          ✕ Could not load places
        </AppText>
        <AppText style={{ marginTop: 4 }}>{error}</AppText>
        {canRetry && <BigButton title="Try again" onPress={onRetry} style={{ marginTop: 10 }} />}
        <BigButton title="Show demo places instead" variant="outline" onPress={onDemo} style={{ marginTop: 8 }} />
        <AppText color="sub" size={13} style={{ marginTop: 6 }}>
          Demo places are made up. They are only for trying the app.
        </AppText>
      </Card>
    );
  }

  if (status === 'idle') {
    return (
      <Card accessibilityLiveRegion="polite">
        {locState === 'asking' ? (
          <AppText weight="700">Finding your location…</AppText>
        ) : (
          <>
            <AppText weight="700" color="warn">
              ⚠ Your location is off
            </AppText>
            <AppText size={14} style={{ marginTop: 4 }}>
              Allow location access, or open the Map, move it to your area and press “Search this area”.
            </AppText>
          </>
        )}
      </Card>
    );
  }

  if (info?.source === 'demo') {
    return (
      <Card style={{ borderColor: colors.warn, borderWidth: 2 }}>
        <AppText color="warn" weight="700">
          ⚠ Demo places
        </AppText>
        <AppText size={14}>These places are made up and are not real. Do not use them to plan a trip.</AppText>
      </Card>
    );
  }

  if (info?.source === 'curated') {
    return (
      <Card style={{ borderColor: colors.warn, borderWidth: 2 }} accessibilityLiveRegion="polite">
        <AppText color="warn" weight="700">
          ⚠ Only places added by our team are shown
        </AppText>
        <AppText size={14}>Could not load the OpenStreetMap places: {error}</AppText>
        {canRetry && <BigButton title="Try again" variant="outline" onPress={onRetry} style={{ marginTop: 8 }} />}
      </Card>
    );
  }

  if (info?.source === 'cache') {
    return (
      <Card style={{ borderColor: colors.warn, borderWidth: 2 }} accessibilityLiveRegion="polite">
        <AppText color="warn" weight="700">
          ⚠ Showing a saved list{info.fetchedAt ? ` from ${info.fetchedAt}` : ''}
        </AppText>
        <AppText size={14}>Could not refresh: {error}</AppText>
        {canRetry && <BigButton title="Try again" variant="outline" onPress={onRetry} style={{ marginTop: 8 }} />}
      </Card>
    );
  }

  return (
    <AppText color="sub" size={13} style={{ marginBottom: 6 }}>
      Real places from OpenStreetMap (volunteer-made){info?.fetchedAt ? `, loaded ${info.fetchedAt}` : ''}
      {info?.curatedCount ? `, with ${info.curatedCount} checked and added by our team` : ''}. Details can be missing or
      out of date.
      {info?.truncated ? ' More places exist here than are shown: zoom in and press “Search this area”.' : ''}
    </AppText>
  );
}
