import React, { useState } from 'react';
import { Alert, ScrollView, TextInput } from 'react-native';
import { AppText, BigButton, Card } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { DISABILITY_LABELS } from '../../services/accessibility';

export default function ProfileScreen() {
  const { user, demo, signOut, updateName } = useAuth();
  const { profile, updateProfile, sync, syncNow } = useProfile();
  const { colors } = useTheme();
  const [name, setName] = useState(profile.name || user?.displayName || '');
  const [saved, setSaved] = useState(false);
  const [syncing, setSyncing] = useState(false);

  if (!user) return null;

  const save = async () => {
    const n = name.trim();
    if (!n) return;
    updateProfile({ name: n });
    await updateName(n);
    setSaved(true);
  };

  const trySync = async () => {
    setSyncing(true);
    try {
      await syncNow();
    } finally {
      setSyncing(false);
    }
  };

  const confirmSignOut = () =>
    Alert.alert('Log out?', 'You can log in again at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => signOut() },
    ]);

  const waiting = sync.pending || !!sync.error;

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <Card>
        <AppText color="sub" size={14}>
          Email
        </AppText>
        <AppText weight="600" style={{ marginBottom: 12 }}>
          {user.email}
        </AppText>
        <AppText color="sub" size={14}>
          Account type
        </AppText>
        <AppText weight="600">{demo ? 'Demo (data stays on this phone)' : 'Online account'}</AppText>
      </Card>

      <Card style={{ borderColor: !sync.cloud || waiting ? colors.warn : colors.ok, borderWidth: 2 }}>
        <AppText size={18} weight="700" style={{ marginBottom: 6 }} accessibilityRole="header">
          Saving
        </AppText>
        {!sync.cloud ? (
          <AppText color="warn" weight="600">
            ! Saved on this phone only (demo mode)
          </AppText>
        ) : waiting ? (
          <>
            <AppText color="warn" weight="600" accessibilityLiveRegion="polite">
              ! Waiting to save online
            </AppText>
            {!!sync.error && (
              <AppText size={14} style={{ marginTop: 4, marginBottom: 10 }}>
                {sync.error}
              </AppText>
            )}
            <BigButton title={syncing ? 'Trying…' : 'Try again now'} onPress={trySync} disabled={syncing} />
          </>
        ) : (
          <AppText color="ok" weight="600" accessibilityLiveRegion="polite">
            ✓ Saved online
          </AppText>
        )}
      </Card>

      <Card>
        <AppText size={18} weight="700" style={{ marginBottom: 8 }}>
          Your name
        </AppText>
        <TextInput
          value={name}
          onChangeText={(v) => {
            setName(v);
            setSaved(false);
          }}
          accessibilityLabel="Your name"
          placeholder="Name"
          placeholderTextColor={colors.sub}
          style={{
            minHeight: 56,
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            fontSize: 18,
            color: colors.text,
            marginBottom: 10,
          }}
        />
        <BigButton title="Save name" onPress={save} disabled={!name.trim()} />
        {saved && (
          <AppText color="ok" weight="600" accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>
            ✓ Saved
          </AppText>
        )}
      </Card>

      <Card>
        <AppText size={18} weight="700" style={{ marginBottom: 6 }}>
          Your accessibility profile
        </AppText>
        <AppText>
          {profile.disabilities.length
            ? profile.disabilities.map((d) => DISABILITY_LABELS[d]).join(', ')
            : 'Not set yet'}
        </AppText>
        <AppText color="sub" size={14} style={{ marginTop: 6 }}>
          Change this, text size and contrast in the Settings tab.
        </AppText>
      </Card>

      <BigButton title="Log out" onPress={confirmSignOut} variant="outline" />
    </ScrollView>
  );
}
