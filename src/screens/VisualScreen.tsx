import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Speech from 'expo-speech';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, BigButton, Card } from '../components/ui';
import { useProfile, useTheme } from '../context/ProfileContext';
import { describeImage } from '../services/assistant';

export default function VisualScreen() {
  const { profile } = useProfile();
  const { colors } = useTheme();
  const [uri, setUri] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const handle = async (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setUri(asset.uri);
    setDescription('');
    setBusy(true);
    try {
      if (!asset.base64) {
        setDescription('Sorry, I could not read that photo. Please try again.');
        return;
      }
      const text = await describeImage({ base64: asset.base64, mimeType: asset.mimeType ?? 'image/jpeg' }, profile);
      setDescription(text);
      if (profile.speakReplies || profile.disabilities.includes('visual')) {
        Speech.stop();
        Speech.speak(text, { language: 'en-MY' });
      }
    } catch {
      setDescription('Sorry, I could not describe this image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera permission needed', 'Please allow camera access in your phone settings.');
      return;
    }
    handle(await ImagePicker.launchCameraAsync({ quality: 0.4, base64: true, exif: false }));
  };

  const pickPhoto = async () => {
    handle(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.4, base64: true, exif: false }));
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <AppText size={28} weight="700" accessibilityRole="header">
          Visual assistant
        </AppText>
        <AppText color="sub" style={{ marginVertical: 8 }}>
          Take or choose a photo and I will describe it, including hazards that matter for you.
        </AppText>

        <BigButton title="📷 Take a photo" onPress={takePhoto} style={{ marginBottom: 10 }} />
        <BigButton title="🖼 Choose from gallery" onPress={pickPhoto} variant="outline" style={{ marginBottom: 20 }} />

        {uri && (
          <Image
            source={{ uri }}
            accessibilityLabel="The photo you selected"
            style={{ width: '100%', height: 240, borderRadius: 16, marginBottom: 16 }}
            resizeMode="cover"
          />
        )}

        {busy && <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Describing photo" />}

        {!!description && (
          <Card accessibilityLiveRegion="polite">
            <AppText weight="700" style={{ marginBottom: 6 }}>
              Description
            </AppText>
            <AppText>{description}</AppText>
            <BigButton
              title="🔊 Read aloud"
              onPress={() => {
                Speech.stop();
                Speech.speak(description, { language: 'en-MY' });
              }}
              variant="outline"
              style={{ marginTop: 12 }}
            />
          </Card>
        )}

        <AppText color="sub" size={13} style={{ marginTop: 8 }}>
          AI descriptions can be wrong, and a photo cannot show that a place is accessible. Do not rely on them alone for safety decisions. Photos are sent to the server to be described and are not saved.
        </AppText>
      </ScrollView>
    </SafeAreaView>
  );
}
