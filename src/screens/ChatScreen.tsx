import React, { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, TextInput, View } from 'react-native';
import * as Speech from 'expo-speech';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, BigButton, Chip, Row } from '../components/ui';
import { useProfile, useTheme } from '../context/ProfileContext';
import { askAssistant } from '../services/assistant';
import { pickChatPlaces } from '../services/chatPlaces';
import { listPlaces } from '../services/placeStore';
import { fetchReports } from '../services/reports';
import { ChatMessage } from '../types';

const SUGGESTIONS = ['Plan my day', 'Where can I go today?', 'What are my tasks?'];

export default function ChatScreen() {
  const { profile, tasks, addTask } = useProfile();
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'hello',
      from: 'assistant',
      text: `Hello${profile.name ? ' ' + profile.name : ''}! Ask me about your day or places that suit your needs.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput('');
    setBusy(true);
    setMessages((m) => [...m, { id: 'u' + Date.now(), from: 'user', text: t }]);
    try {
      // Earlier messages (not the greeting), so the AI remembers the conversation
      const history = messages
        .filter((m) => m.id !== 'hello' && m.id[0] !== 'e')
        .slice(-10)
        .map((m) => ({ role: m.from, content: m.text }));
      // The places the Navigate tab has loaded, with their recent visitor reports
      const places = listPlaces();
      const reports = await fetchReports(pickChatPlaces(places).map((p) => p.id));
      const reply = await askAssistant(t, {
        profile,
        places,
        reports,
        tasks,
        history,
        onAddTask: addTask,
      });
      setMessages((m) => [...m, { id: 'a' + Date.now(), from: 'assistant', text: reply }]);
      if (profile.speakReplies) {
        Speech.stop();
        Speech.speak(reply, { language: 'en-MY' });
      }
    } catch {
      setMessages((m) => [
        ...m,
        { id: 'e' + Date.now(), from: 'assistant', text: 'Sorry, I could not answer. Please try again.' },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}
      >
        <AppText size={28} weight="700" accessibilityRole="header" style={{ padding: 20, paddingBottom: 8 }}>
          Assistant
        </AppText>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 20, paddingTop: 8 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const mine = item.from === 'user';
            return (
              <View
                accessible
                accessibilityLabel={`${mine ? 'You' : 'Assistant'}: ${item.text}`}
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '88%',
                  marginBottom: 10,
                  padding: 14,
                  borderRadius: 16,
                  backgroundColor: mine ? colors.primary : colors.card,
                  borderWidth: 1,
                  borderColor: mine ? colors.primary : colors.border,
                }}
              >
                <AppText style={{ color: mine ? colors.onPrimary : colors.text }}>{item.text}</AppText>
              </View>
            );
          }}
          ListFooterComponent={
            busy ? (
              <AppText color="sub" accessibilityLiveRegion="polite">
                Assistant is thinking…
              </AppText>
            ) : null
          }
        />

        <View style={{ paddingHorizontal: 20 }}>
          <Row>
            {SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} selected={false} onPress={() => send(s)} />
            ))}
          </Row>
        </View>

        <View style={{ flexDirection: 'row', padding: 20, paddingTop: 8, gap: 8 }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Type your question"
            placeholderTextColor={colors.sub}
            accessibilityLabel="Message to assistant"
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
            style={{
              flex: 1,
              minHeight: 56,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 14,
              fontSize: 17,
              color: colors.text,
            }}
          />
          <BigButton title="Send" onPress={() => send(input)} disabled={!input.trim() || busy} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
