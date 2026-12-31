import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, MessageCircle, ThumbsUp, UserPlus } from 'lucide-react';
import { AuthState, Notification } from '../types/index';
import { apiService } from '../services/api';
import { socket } from '../services/socket';
import { formatRelativeTime } from '../utils/time';
import { getImageUrl } from '../utils/imageUrl';

interface NotificationsProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

const TYPES = {
  like:    { text: 'liked your post',        icon: ThumbsUp,      color: 'text-blue-400' },
  comment: { text: 'commented on your post', icon: MessageCircle, color: 'text-green-400' },
  reply:   { text: 'replied to your comment', icon: MessageCircle, color: 'text-green-400' },
  comment_like: { text: 'liked your comment', icon: ThumbsUp, color: 'text-blue-400' },
  follow:  { text: 'started following you',  icon: UserPlus,      color: 'text-purple-400' },
};

const linkFor = (n: Notification) => {
  if (n.type === 'follow') return `/profile/${n.actorId}`;
  return `/post/${n.postId}${n.commentId ? `?comment=${n.commentId}` : ''}`;
};

export const Notifications: React.FC<NotificationsProps> = ({ auth, onLoginRequired }) => {
  const [items, setItems] = useState<Notification[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // Is visit mein jo nayi thin, read hone ke baad bhi highlight rahen
  const newIds = useRef(new Set<string>());
  const latestLoad = useRef(0);
  const userId = auth.user?.id;

  const load = useCallback(async () => {
    const request = ++latestLoad.current;
    try {
      const { data, hasMore: more } = await apiService.getNotifications();
      if (request !== latestLoad.current) return;
      data.filter((n) => !n.is_read).forEach((n) => newIds.current.add(n.id));
      setItems(data);
      setHasMore(more);
      setHasError(false);
      if (data.some((n) => !n.is_read) && document.visibilityState === 'visible') {
        await apiService.markNotificationsRead(data[0].id);
      }
    } catch (err) {
      console.error('Notifications load error:', err);
      if (request === latestLoad.current) setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };

    load();
    socket.on('connect', load);
    socket.on('notifications:changed', load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      socket.off('connect', load);
      socket.off('notifications:changed', load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [userId, load]);

  const loadMore = async () => {
    try {
      const { data, hasMore: more } = await apiService.getNotifications(items[items.length - 1].id);
      setItems((prev) => [...prev, ...data.filter((n) => !prev.some((p) => p.id === n.id))]);
      setHasMore(more);
    } catch (err) {
      console.error('Notifications load error:', err);
    }
  };

  if (!auth.isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold mb-4">Notifications dekhne ke liye login karein</h2>
        <button onClick={onLoginRequired} className="btn-primary">Go to Login</button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="card p-6 flex items-center gap-3">
        <Bell className="w-6 h-6 text-blue-400" />
        <h1 className="text-2xl font-bold text-white">Notifications</h1>
      </div>

      {isLoading ? (
        <div className="card p-5 h-20 animate-pulse" />
      ) : hasError && items.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 mb-4">Notifications load nahi huin</p>
          <button onClick={load} className="btn-primary">Dobara koshish karein</button>
        </div>
      ) : items.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">Abhi koi notification nahi</div>
      ) : (
        items.map((n) => {
          const { text, icon: Icon, color } = TYPES[n.type];
          const name = n.actor?.username || 'Someone';
          return (
            <Link
              key={n.id}
              to={linkFor(n)}
              className={`card p-4 flex items-center gap-4 hover:border-gray-700 ${
                newIds.current.has(n.id) ? 'border-blue-500/50 bg-blue-500/5' : ''
              }`}
            >
              <img
                src={getImageUrl(n.actor?.avatar) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${n.actorId}`}
                alt={name}
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-gray-300">
                  <span className="font-semibold text-white">{name}</span> {text}
                </p>
                {n.post && (
                  <p className="text-sm text-gray-500 truncate">{n.post.title || n.post.content || (n.post.image ? 'Photo' : '')}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">{formatRelativeTime(n.createdAt)}</p>
              </div>
              <Icon className={`w-5 h-5 flex-shrink-0 ${color}`} />
            </Link>
          );
        })
      )}

      {hasMore && (
        <button onClick={loadMore} className="block mx-auto text-sm text-blue-400 hover:text-blue-300">
          Aur dekhein
        </button>
      )}
    </div>
  );
};
