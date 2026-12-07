import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, BigButton, Card } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ProfileContext';

export default function AuthScreen() {
  const { signIn, signUp, demo } = useAuth();
  const { colors } = useTheme();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const signup = mode === 'signup';

  const submit = async () => {
    setError('');
    setInfo('');
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) return setError('Please enter a valid email address.');
    if (!password) return setError('Please enter your password.');
    if (signup && password.length < 8) return setError('Password must be at least 8 characters.');
    if (signup && !name.trim()) return setError('Please enter your name.');

    setBusy(true);
    try {
      const r = signup ? await signUp(e, password, name.trim()) : await signIn(e, password);
      if (r.error) setError(r.error);
      else if (r.info) {
        setInfo(r.info);
        setMode('login');
      }
    } catch {
      setError('Something went wrong. Check your internet connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const input = {
    minHeight: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 18,
    color: colors.text,
    marginBottom: 14,
  } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
          <AppText size={30} weight="700" accessibilityRole="header">
            OKU Assist
          </AppText>
          <AppText color="sub" style={{ marginTop: 6, marginBottom: 20 }}>
            {signup ? 'Create your account' : 'Log in to your account'}
          </AppText>

          {demo && (
            <Card style={{ borderColor: colors.warn, borderWidth: 2 }}>
              <AppText color="warn" weight="700">
                ! Demo mode
              </AppText>
              <AppText size={14} style={{ marginTop: 4 }}>
                No server is connected yet. Any email works, and your password is not checked or saved.
              </AppText>
            </Card>
          )}

          {signup && (
            <>
              <AppText weight="600" style={{ marginBottom: 6 }}>
                Your name
              </AppText>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Name"
                placeholderTextColor={colors.sub}
                autoComplete="name"
                textContentType="name"
                accessibilityLabel="Your name"
                style={input}
              />
            </>
          )}

          <AppText weight="600" style={{ marginBottom: 6 }}>
            Email
          </AppText>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={colors.sub}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            accessibilityLabel="Email"
            style={input}
          />

          <AppText weight="600" style={{ marginBottom: 6 }}>
            Password
          </AppText>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={signup ? 'At least 8 characters' : 'Password'}
            placeholderTextColor={colors.sub}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={signup ? 'new-password' : 'current-password'}
            textContentType={signup ? 'newPassword' : 'password'}
            accessibilityLabel="Password"
            onSubmitEditing={submit}
            style={[input, { marginBottom: 6 }]}
          />
          <Pressable
            onPress={() => setShow((s) => !s)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: show }}
            accessibilityLabel="Show password"
            style={{ minHeight: 48, justifyContent: 'center', marginBottom: 10 }}
          >
            <AppText color="primary" weight="600">
              {show ? '☑' : '☐'} Show password
            </AppText>
          </Pressable>

          {!!error && (
            <AppText color="bad" weight="600" accessibilityLiveRegion="polite" style={{ marginBottom: 12 }}>
              ✕ {error}
            </AppText>
          )}
          {!!info && (
            <AppText color="ok" weight="600" accessibilityLiveRegion="polite" style={{ marginBottom: 12 }}>
              ✓ {info}
            </AppText>
          )}

          <BigButton
            title={busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}
            onPress={submit}
            disabled={busy}
          />

          <View style={{ height: 12 }} />
          <BigButton
            title={signup ? 'I already have an account' : 'Create a new account'}
            variant="outline"
            onPress={() => {
              setMode(signup ? 'login' : 'signup');
              setError('');
              setInfo('');
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
