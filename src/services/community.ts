import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthUser, Post, PostCategory } from '../types';

/**
 * DEMO community: posts are saved on this phone only.
 * When Supabase is connected, replace the bodies of these functions with queries to the
 * `posts`, `comments`, `post_likes` and `post_reports` tables (see supabase/schema.sql).
 * The function names and return types can stay the same, so the screen does not change.
 */
const KEY = 'oku.community.v1';
const HIDDEN_KEY = 'oku.community.hidden.v1';

const SEED: Post[] = [
  {
    id: 'seed-1',
    authorId: 'seed',
    author: 'Demo member',
    category: 'tip',
    text: 'Demo post: this is where members will share everyday tips. Posts you write now are saved on this phone only.',
    createdAt: '2026-11-28T09:00:00.000Z',
    likes: [],
    comments: [],
  },
  {
    id: 'seed-2',
    authorId: 'seed',
    author: 'Demo member',
    category: 'question',
    text: 'Demo post: how do you plan a trip when you are not sure the lift is working?',
    createdAt: '2026-11-29T14:30:00.000Z',
    likes: [],
    comments: [],
  },
];

const MAX_LEN = 500;
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

async function readPosts(): Promise<Post[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Post[];
  } catch {
    // fall through to seed
  }
  return SEED;
}

async function writePosts(posts: Post[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(posts));
  } catch {
    // ignore
  }
}

async function readHidden(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(HIDDEN_KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    // ignore
  }
  return [];
}

export async function listPosts(): Promise<Post[]> {
  const [posts, hidden] = await Promise.all([readPosts(), readHidden()]);
  return posts
    .filter((p) => !hidden.includes(p.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createPost(user: AuthUser, category: PostCategory, text: string): Promise<Post[]> {
  const posts = await readPosts();
  posts.push({
    id: id(),
    authorId: user.id,
    author: user.displayName,
    category,
    text: text.trim().slice(0, MAX_LEN),
    createdAt: new Date().toISOString(),
    likes: [],
    comments: [],
  });
  await writePosts(posts);
  return listPosts();
}

export async function toggleLike(userId: string, postId: string): Promise<Post[]> {
  const posts = await readPosts();
  const next = posts.map((p) =>
    p.id !== postId
      ? p
      : { ...p, likes: p.likes.includes(userId) ? p.likes.filter((u) => u !== userId) : [...p.likes, userId] }
  );
  await writePosts(next);
  return listPosts();
}

export async function addComment(user: AuthUser, postId: string, text: string): Promise<Post[]> {
  const posts = await readPosts();
  const next = posts.map((p) =>
    p.id !== postId
      ? p
      : {
          ...p,
          comments: [
            ...p.comments,
            {
              id: id(),
              authorId: user.id,
              author: user.displayName,
              text: text.trim().slice(0, MAX_LEN),
              createdAt: new Date().toISOString(),
            },
          ],
        }
  );
  await writePosts(next);
  return listPosts();
}

/** Hides the post for this user. With Supabase this also inserts a row in `post_reports` for moderators. */
export async function reportPost(postId: string): Promise<Post[]> {
  const hidden = await readHidden();
  try {
    await AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify([...hidden, postId]));
  } catch {
    // ignore
  }
  return listPosts();
}
