export interface User {
  id: string;
  username: string;
  email?: string; // doosron ka sirf tab aata hai jab unhon ne ijazat di ho
  phone?: string;
  nationality?: string;
  country?: string;
  state?: string;
  city?: string;
  isOnline?: boolean;
  avatar: string;
  coverImage?: string;
  bio: string;
  followers: number;
  following: number;
  isFollowing?: boolean;
  cover_photo?: string | null;
  createdAt?: string;
  privacy_settings?: PrivacySettings | null;
  notification_settings?: NotificationSettings | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  emoji: string;
  color: string;
}

export interface Post {
  id: string;
  type: 'idea' | 'article';
  title?: string | null;
  content: string;
  image?: string | null;
  category?: Category | null;
  author: User;
  createdAt: string;
  likes: number;
  comments: number;
  views?: number;
  shares?: number;
  isLiked?: boolean;
}

export interface Comment {
  id: string;
  parentId?: string | null; // reply ho to asal comment ki id
  author: User;
  content: string;
  createdAt: string;
  likes: number;
  isLiked?: boolean;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'reply' | 'comment_like';
  commentId?: string | null;
  actorId: string;
  actor?: User;
  postId: string | null;
  post?: { id: string; title?: string | null; content: string; image?: string | null } | null;
  is_read: boolean;
  createdAt: string;
}

export interface PrivacySettings {
  publicProfile: boolean;
  showEmail: boolean;
  showPhone: boolean;
  allowMessages: boolean;
}

export interface NotificationSettings {
  newFollowers: boolean;
  postLikes: boolean;
  comments: boolean;
  emailNotifications: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
}
