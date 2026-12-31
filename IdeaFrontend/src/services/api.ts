import { User, Post, Comment, Category, Notification } from '../types/index';

const baseUrl = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:3001/api';
const TOKEN_KEY        = 'token';
const TOKEN_EXPIRY_KEY = 'tokenExpiry';
const FALLBACK_TTL_MS  = 60 * 60 * 1000;

// Expiry token ke andar se lo, taake frontend aur backend ka waqt hamesha ek ho
const getTokenExpiry = (token: string): number => {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload));
    if (typeof exp === 'number') return exp * 1000;
  } catch {
    // token parh nahi saka
  }
  return Date.now() + FALLBACK_TTL_MS;
};

const setToken = (token: string) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(TOKEN_EXPIRY_KEY, String(getTokenExpiry(token)));
};

const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
};

export const getToken = (): string | null => {
  const token  = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
  if (!token || !expiry) { clearToken(); return null; }
  const expiryTime = Number(expiry);
  if (Number.isNaN(expiryTime) || Date.now() > expiryTime) { clearToken(); return null; }
  return token;
};

const jsonFetch = async <T>(path: string, options: RequestInit = {}): Promise<T> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) {
    headers['token']         = token;
    headers['Authorization'] = `Bearer ${token}`;
  }
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type');
  const isJson      = contentType?.includes('application/json');
  const body        = isJson ? await response.json() : null;
  if (!response.ok) {
    const error: any = new Error(body?.message || response.statusText || 'Request failed');
    error.status   = response.status;
    error.response = { status: response.status, data: body };
    throw error;
  }
  return body as T;
};

// ─── Normalizers ────────────────────────────────────────────
const normalizeAuthor = (author: any) => {
  if (!author) return author;
  return {
    ...author,
    isOnline:  author.is_online       ?? author.isOnline  ?? false,
    followers: author.followers_count ?? author.followers ?? 0,
    following: author.following_count ?? author.following ?? 0,
  };
};

const normalizeCategory = (cat: any) => {
  if (!cat) return null;
  return {
    id:    cat.id,
    name:  cat.name,
    slug:  cat.slug,
    emoji: cat.emoji  || '📁',
    color: cat.color  || '#3B82F6',
  };
};

const normalizePost = (post: any): Post => {
  if (!post) return post;
  return {
    ...post,
    isLiked:  Boolean(post.is_liked ?? post.isLiked),
    comments: post.comments_count ?? post.comments ?? 0,
    category: normalizeCategory(post.category),
    author:   normalizeAuthor(post.author),
  };
};

const normalizeComment = (comment: any): Comment => ({
  ...comment,
  isLiked: Boolean(comment.is_liked),
  author:  normalizeAuthor(comment.author),
});

// ════════════════════════════════════════════════════════════
export const apiService = {

  // ─── Auth ──────────────────────────────────────────────────
  login: async (email: string, password: string): Promise<User> => {
    const result = await jsonFetch<{ user: User; token?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (result.token) setToken(result.token);
    const user = await jsonFetch<User>('/users/me');
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  },

  register: async (email: string, password: string, username: string): Promise<User> => {
    const result = await jsonFetch<{ user: User; token?: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, username }),
    });
    if (result.token) setToken(result.token);
    const user = await jsonFetch<User>('/users/me');
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  },

  logout: async (): Promise<void> => {
    clearToken();
    localStorage.removeItem('user');
  },

  // ─── Posts ─────────────────────────────────────────────────
  // ✅ category slug filter support
  getPosts: async (categorySlug?: string, type?: 'idea' | 'article', page = 1): Promise<{ posts: Post[]; total: number; totalPages: number }> => {
    const params = new URLSearchParams();
    if (categorySlug) params.set('category', categorySlug);
    if (type)         params.set('type', type);
    params.set('page', String(page));

    const query  = params.toString() ? `?${params.toString()}` : '';
    const result = await jsonFetch<any>(`/posts${query}`);

    let posts: any[] = [];
    if (Array.isArray(result))                        posts = result;
    else if (result && Array.isArray(result.posts))   posts = result.posts;

    return {
      posts:      posts.map(normalizePost),
      total:      result?.total      ?? posts.length,
      totalPages: result?.totalPages ?? 1,
    };
  },

  getPost: async (id: string): Promise<Post | null> => {
    const result = await jsonFetch<any>(`/posts/${id}`);
    if (!result) return null;
    return normalizePost(result.post ?? result);
  },

  // ✅ categorySlug pass karo
  createPost: async (post: {
    type: 'idea' | 'article';
    title?: string;
    content: string;
    categorySlug: string;
    author: User;
  }): Promise<Post> => {
    const result = await jsonFetch<any>('/posts', {
      method: 'POST',
      body: JSON.stringify({
        type:         post.type,
        title:        post.title,
        content:      post.content,
        categorySlug: post.categorySlug,
        authorId:     post.author.id,
      }),
    });
    return normalizePost(result.post ?? result);
  },

  // Like toggle hota hai, server batata hai ab kya haal hai
  likePost: async (postId: string): Promise<{ likes: number; isLiked: boolean }> => {
    return jsonFetch(`/posts/${postId}/like`, { method: 'POST' });
  },

  incrementView: async (postId: string): Promise<boolean> => {
    await jsonFetch(`/posts/${postId}/view`, { method: 'POST' });
    return true;
  },

  sharePost: async (postId: string): Promise<boolean> => {
    await jsonFetch(`/posts/${postId}/share`, { method: 'POST' });
    return true;
  },

  // ─── Comments ──────────────────────────────────────────────
  getComments: async (postId: string): Promise<Comment[]> => {
    const result = await jsonFetch<any[]>(`/posts/${postId}/comments`);
    return (result ?? []).map(normalizeComment);
  },

  addComment: async (postId: string, content: string, parentId?: string): Promise<{ comment: Comment; comments_count: number }> => {
    const result = await jsonFetch<any>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    });
    return { ...result, comment: normalizeComment(result.comment) };
  },

  likeComment: async (commentId: string): Promise<{ likes: number; isLiked: boolean }> => {
    return jsonFetch(`/posts/comments/${commentId}/like`, { method: 'POST' });
  },

  // ─── Categories ────────────────────────────────────────────
  getCategories: async (): Promise<Category[]> => {
    const result = await jsonFetch<{ categories: Category[] }>('/categories');
    return result?.categories ?? [];
  },

  getCategoryBySlug: async (slug: string): Promise<Category | null> => {
    const result = await jsonFetch<any>(`/categories/${slug}`);
    if (!result) return null;
    return normalizeCategory(result.category ?? result);
  },

  getTrendingCategories: async (): Promise<Category[]> => {
    const result = await jsonFetch<{ categories: Category[] }>('/categories/trending');
    return result?.categories ?? [];
  },

  getCategoryPosts: async (slug: string, page = 1) => {
    const result = await jsonFetch<any>(`/categories/${slug}?page=${page}`);
    return { ...result, posts: (result?.posts ?? []).map(normalizePost) };
  },

  // ─── Users ─────────────────────────────────────────────────
  getUser: async (userId: string): Promise<User | null> => {
    const user = await jsonFetch<any>(`/users/${userId}`);
    return user ? normalizeAuthor(user) : null;
  },

  getUserPosts: async (userId: string): Promise<Post[]> => {
    const result = await jsonFetch<any>(`/posts/user/${userId}`);
    let posts: any[] = [];
    if (Array.isArray(result))                       posts = result;
    else if (result && Array.isArray(result.posts))  posts = result.posts;
    return posts.map(normalizePost);
  },

  updateUser: async (userId: string, updates: Partial<User>): Promise<User> => {
    // Backend { message, user } bhejta hai
    const result = await jsonFetch<any>(`/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
    return result.user ?? result;
  },

  searchUsers: async (query: string): Promise<User[]> => {
    const result = await jsonFetch<{ users: User[] }>(`/users/search?q=${encodeURIComponent(query)}`);
    return result?.users ?? [];
  },

  // ─── Follow ────────────────────────────────────────────────
  // Toggle: ab follow kar rahe hain ya nahi
  followUser: async (userId: string): Promise<boolean> => {
    const result = await jsonFetch<{ isFollowing: boolean }>(`/users/${userId}/follow`, { method: 'POST' });
    return result.isFollowing;
  },

  getFollowers: async (userId: string): Promise<User[]> => {
    const result = await jsonFetch<any>(`/users/${userId}/followers`);
    if (Array.isArray(result))                          return result;
    if (result && Array.isArray(result.followers))      return result.followers;
    return [];
  },

  getFollowing: async (userId: string): Promise<User[]> => {
    const result = await jsonFetch<any>(`/users/${userId}/following`);
    if (Array.isArray(result))                          return result;
    if (result && Array.isArray(result.following))      return result.following;
    return [];
  },

  getTrendingCreators: async (): Promise<User[]> => {
    const result = await jsonFetch<any>('/posts/trending/creators');
    if (Array.isArray(result))                          return result;
    if (result && Array.isArray(result.creators))       return result.creators;
    return [];
  },

  // ─── Trending Topics ───────────────────────────────────────
  getTrendingTopics: async (): Promise<string[]> => {
    const result = await jsonFetch<any>('/posts/trending/topics');
    if (Array.isArray(result))                          return result;
    if (result && Array.isArray(result.topics))         return result.topics;
    return [];
  },

  // ─── Notifications ─────────────────────────────────────────
  getNotifications: async (before?: string): Promise<{ data: Notification[]; hasMore: boolean }> => {
    return jsonFetch(`/notifications${before ? `?before=${before}` : ''}`);
  },

  getUnreadNotifications: async (): Promise<number> => {
    const result = await jsonFetch<{ unread: number }>('/notifications/unread-count');
    return result.unread || 0;
  },

  markNotificationsRead: async (upTo: string): Promise<void> => {
    await jsonFetch('/notifications/read', { method: 'PUT', body: JSON.stringify({ upTo }) });
  },

  // ─── Messages ──────────────────────────────────────────────
  // clientId: optimistic message ki id, taake socket event se duplicate na bane
  sendMessage: async (receiverId: string, message: string, clientId: string): Promise<any> => {
    return jsonFetch('/messages/send', {
      method: 'POST',
      body: JSON.stringify({ receiver_id: receiverId, message, client_id: clientId }),
    });
  },

  getInbox: async (): Promise<any[]> => {
    const result = await jsonFetch<{ data: any[] }>('/messages/inbox');
    return result.data || [];
  },

  // before: is message id se purane messages
  getConversation: async (userId: string, before?: string): Promise<{ data: any[]; total: number }> => {
    const cursor = before ? `&before=${before}` : '';
    return jsonFetch(`/messages/conversation/${userId}?limit=20${cursor}`);
  },

  markConversationRead: async (userId: string): Promise<void> => {
    await jsonFetch(`/messages/read/${userId}`, { method: 'PUT' });
  },

  deleteMessage: async (messageId: string): Promise<boolean> => {
    await jsonFetch(`/messages/${messageId}`, { method: 'DELETE' });
    return true;
  },

  getUnreadCount: async (): Promise<number> => {
    const result = await jsonFetch<{ unread: number }>('/messages/unread-count');
    return result.unread || 0;
  },
};


