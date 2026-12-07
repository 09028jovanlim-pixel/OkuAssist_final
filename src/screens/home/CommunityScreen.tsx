import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { AppText, BigButton, Card, Chip, Row } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ProfileContext';
import { addComment, createPost, listPosts, reportPost, toggleLike } from '../../services/community';
import { Post, PostCategory } from '../../types';

const CATS: { key: PostCategory; label: string }[] = [
  { key: 'tip', label: 'Tip' },
  { key: 'report', label: 'Accessibility report' },
  { key: 'question', label: 'Question' },
];
const catLabel = (c: PostCategory) => CATS.find((x) => x.key === c)?.label ?? c;
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function PostCard({
  post,
  userId,
  onLike,
  onComment,
  onReport,
}: {
  post: Post;
  userId: string;
  onLike: () => void;
  onComment: (text: string) => void;
  onReport: () => void;
}) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const liked = post.likes.includes(userId);

  const small = {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 8,
  } as const;

  return (
    <Card>
      <AppText color="primary" weight="700" size={13}>
        {catLabel(post.category)}
      </AppText>
      <AppText weight="700" style={{ marginTop: 2 }}>
        {post.author}
      </AppText>
      <AppText color="sub" size={13} style={{ marginBottom: 8 }}>
        {when(post.createdAt)}
      </AppText>
      <AppText>{post.text}</AppText>

      <Row>
        <Pressable
          onPress={onLike}
          accessibilityRole="button"
          accessibilityState={{ selected: liked }}
          accessibilityLabel={`${liked ? 'Unlike' : 'Like'}. ${post.likes.length} likes`}
          style={[small, liked && { backgroundColor: colors.primary }]}
        >
          <AppText weight="700" style={{ color: liked ? colors.onPrimary : colors.primary }}>
            {liked ? '♥' : '♡'} {post.likes.length}
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`Comments, ${post.comments.length}`}
          style={small}
        >
          <AppText color="primary" weight="700">
            💬 {post.comments.length}
          </AppText>
        </Pressable>
        <Pressable onPress={onReport} accessibilityRole="button" accessibilityLabel="Report this post" style={small}>
          <AppText color="primary" weight="700">
            Report
          </AppText>
        </Pressable>
      </Row>

      {open && (
        <View style={{ marginTop: 12 }}>
          {post.comments.map((c) => (
            <View
              key={c.id}
              style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8 }}
              accessible
              accessibilityLabel={`${c.author} said: ${c.text}`}
            >
              <AppText weight="600" size={14}>
                {c.author} <AppText color="sub" size={12}>{when(c.createdAt)}</AppText>
              </AppText>
              <AppText>{c.text}</AppText>
            </View>
          ))}
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Write a comment"
            placeholderTextColor={colors.sub}
            maxLength={500}
            accessibilityLabel="Write a comment"
            style={{
              minHeight: 52,
              borderWidth: 2,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 12,
              fontSize: 17,
              color: colors.text,
              marginTop: 8,
              marginBottom: 8,
            }}
          />
          <BigButton
            title="Send comment"
            disabled={!text.trim()}
            onPress={() => {
              onComment(text);
              setText('');
            }}
          />
        </View>
      )}
    </Card>
  );
}

export default function CommunityScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState<PostCategory | 'all'>('all');
  const [category, setCategory] = useState<PostCategory>('tip');
  const [text, setText] = useState('');

  const refresh = useCallback(() => {
    listPosts().then(setPosts).catch(() => {});
  }, []);
  useEffect(refresh, [refresh]);

  if (!user) return null;

  const shown = posts.filter((p) => filter === 'all' || p.category === filter);

  const confirmReport = (id: string) =>
    Alert.alert('Report this post?', 'It will be hidden for you and sent to the moderators.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', style: 'destructive', onPress: () => reportPost(id).then(setPosts) },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={{ borderColor: colors.warn, borderWidth: 2 }}>
        <AppText color="warn" weight="700">
          ! Community rules
        </AppText>
        <AppText size={14} style={{ marginTop: 4 }}>
          Be kind. Do not share your phone number, home address or medical records. Reports from members are
          not verified, so check important details with the place. Demo mode: posts stay on this phone.
        </AppText>
      </Card>

      <Card>
        <AppText size={18} weight="700" style={{ marginBottom: 8 }}>
          Share something
        </AppText>
        <Row>
          {CATS.map((c) => (
            <Chip key={c.key} label={c.label} selected={category === c.key} onPress={() => setCategory(c.key)} />
          ))}
        </Row>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write your post (up to 500 characters)"
          placeholderTextColor={colors.sub}
          multiline
          maxLength={500}
          accessibilityLabel="Write your post"
          style={{
            minHeight: 100,
            textAlignVertical: 'top',
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            fontSize: 17,
            color: colors.text,
            marginVertical: 8,
          }}
        />
        <BigButton
          title="Post"
          disabled={!text.trim()}
          onPress={() => {
            createPost(user, category, text).then(setPosts);
            setText('');
          }}
        />
      </Card>

      <AppText size={20} weight="700" accessibilityRole="header" style={{ marginVertical: 8 }}>
        Posts
      </AppText>
      <Row>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        {CATS.map((c) => (
          <Chip key={c.key} label={c.label} selected={filter === c.key} onPress={() => setFilter(c.key)} />
        ))}
      </Row>

      {shown.length === 0 && <AppText color="sub">No posts here yet.</AppText>}
      {shown.map((p) => (
        <PostCard
          key={p.id}
          post={p}
          userId={user.id}
          onLike={() => toggleLike(user.id, p.id).then(setPosts)}
          onComment={(t) => addComment(user, p.id, t).then(setPosts)}
          onReport={() => confirmReport(p.id)}
        />
      ))}
    </ScrollView>
  );
}
