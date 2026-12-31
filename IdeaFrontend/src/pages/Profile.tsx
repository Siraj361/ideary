import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, Camera, Edit3, Lock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { User, Post, AuthState } from '../types/index';
import { Avatar } from '../components/Avatar';
import { FollowButton } from '../components/FollowButton';
import { PostCard } from '../components/PostCard';
import { UserListModal } from '../components/UserListModal';
import { UserStatusDot } from '../components/UserStatusDot';
import { apiService } from '../services/api';
import { patchPosts, usePostUpdates } from '../hooks/usePostUpdates';
import { getImageUrl } from '../utils/imageUrl';

interface ProfileProps {
  auth: AuthState;
  onLoginRequired: () => void;
  onUserUpdate: (user: User) => void;
}

type Tab = 'all' | Post['type'];

const TABS: { id: Tab; label: string; empty: string }[] = [
  { id: 'all',     label: 'All',      empty: 'No posts yet' },
  { id: 'idea',    label: 'Ideas',    empty: 'No ideas yet' },
  { id: 'article', label: 'Articles', empty: 'No articles yet' },
];

export const Profile: React.FC<ProfileProps> = ({ auth, onLoginRequired, onUserUpdate }) => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [tab, setTab] = useState<Tab>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [openList, setOpenList] = useState<'followers' | 'following' | null>(null);
  const [coverError, setCoverError] = useState('');

  const myId = auth.user?.id;
  const isOwner = String(myId) === userId;

  useEffect(() => {
    if (!userId || !myId) return;
    let cancelled = false;

    const fetchProfile = async () => {
      setIsLoading(true);
      setTab('all');
      setOpenList(null);
      setCoverError('');
      try {
        const [userData, userPosts, followers] = await Promise.all([
          apiService.getUser(userId),
          apiService.getUserPosts(userId),
          apiService.getFollowers(userId),
        ]);
        if (cancelled) return;
        setUser(userData);
        setPosts(userPosts);
        setIsFollowing(followers.some((f) => String(f.id) === String(myId)));
      } catch (error) {
        console.error('Profile load error:', error);
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchProfile();
    return () => { cancelled = true; };
  }, [userId, myId]);

  const { toggleLike, setCommentCount } = usePostUpdates((postId, changes) =>
    setPosts((prev) => patchPosts(prev, postId, changes))
  );

  const handleFollow = async (followUserId: string) => {
    try {
      setIsFollowing(await apiService.followUser(followUserId));
      setUser(await apiService.getUser(followUserId));
    } catch (error) {
      console.error('Follow request failed:', error);
    }
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const updated = await apiService.updateUser(user.id, { coverImage: reader.result as string });
        setUser(updated);
        onUserUpdate(updated);
        setCoverError('');
      } catch (error) {
        console.error('Failed to update cover image', error);
        setCoverError('Cover photo could not be saved');
      }
    };
    reader.readAsDataURL(file);
  };

  if (!auth.isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold text-white mb-4">Log in to view profiles</h2>
        <button onClick={onLoginRequired} className="btn-primary">Go to Login</button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto card overflow-hidden animate-pulse">
        <div className="h-32 sm:h-44 bg-gray-800" />
        <div className="p-6 space-y-3">
          <div className="h-6 w-40 bg-gray-800 rounded" />
          <div className="h-4 w-64 max-w-full bg-gray-800 rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto text-center py-12">
        <h2 className="text-2xl font-bold text-white mb-4">User not found</h2>
        <button onClick={() => navigate('/')} className="btn-primary">Back to Home</button>
      </div>
    );
  }

  const coverUrl = getImageUrl(user.cover_photo);
  const location = [user.city, user.country].filter(Boolean).join(', ');
  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';
  const visiblePosts = tab === 'all' ? posts : posts.filter((p) => p.type === tab);
  const activeTab = TABS.find((t) => t.id === tab)!;

  // Malik ko batao ke ye cheez sirf usi ko dikh rahi hai
  const privateMark = (isPublic?: boolean) =>
    isOwner && !isPublic ? (
      <Link to="/settings?tab=privacy" title="Only you can see this. Change in Privacy settings">
        <Lock className="w-3.5 h-3.5 text-gray-500 hover:text-white" />
      </Link>
    ) : null;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="card overflow-hidden mb-6">
        {/* Cover */}
        <div className="relative h-32 sm:h-44 bg-gradient-to-r from-blue-900 via-gray-800 to-purple-900">
          {coverUrl && <img src={coverUrl} alt="" className="w-full h-full object-cover" />}
          {isOwner && (
            <>
              <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverChange} className="hidden" />
              <button
                onClick={() => coverInputRef.current?.click()}
                className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white text-sm"
              >
                <Camera className="w-4 h-4" />
                Edit cover
              </button>
            </>
          )}
        </div>

        <div className="px-4 sm:px-6 pb-5">
          {/* Avatar + actions */}
          <div className="flex items-end justify-between gap-3 -mt-12">
            <div className="relative">
              <Avatar
                username={user.username}
                avatar={user.avatar}
                className="w-24 h-24 text-4xl ring-4 ring-gray-900"
              />
              <UserStatusDot
                userId={user.id}
                isOnline={user.isOnline}
                className="absolute bottom-1 right-1 w-4 h-4 ring-2 ring-gray-900"
              />
            </div>
            {isOwner ? (
              <button onClick={() => navigate('/settings')} className="btn-secondary flex items-center gap-2">
                <Edit3 className="w-4 h-4" />
                Edit profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => navigate(`/messages?user=${user.id}`)}
                  aria-label="Message"
                  className="btn-secondary flex items-center gap-2"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span className="hidden sm:inline">Message</span>
                </button>
                <FollowButton
                  userId={user.id}
                  isFollowing={isFollowing}
                  auth={auth}
                  onFollow={handleFollow}
                  onLoginRequired={onLoginRequired}
                />
              </div>
            )}
          </div>

          {coverError && <p className="mt-3 text-sm text-red-400">{coverError}</p>}

          <h1 className="mt-3 text-2xl font-bold text-white break-words">{user.username}</h1>

          {user.bio?.trim() ? (
            <p className="mt-1 text-gray-300 whitespace-pre-line break-words">{user.bio.trim()}</p>
          ) : isOwner ? (
            <Link to="/settings" className="mt-1 inline-block text-sm text-blue-400 hover:text-blue-300">
              + Add a bio
            </Link>
          ) : null}

          {/* Details */}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-400">
            {location && (
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{location}</span>
            )}
            {user.email && (
              <span className="flex items-center gap-1.5 min-w-0">
                <Mail className="w-4 h-4 flex-shrink-0" />
                <a href={`mailto:${user.email}`} className="hover:text-white truncate">{user.email}</a>
                {privateMark(user.privacy_settings?.showEmail)}
              </span>
            )}
            {user.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="w-4 h-4" />
                <a href={`tel:${user.phone}`} className="hover:text-white">{user.phone}</a>
                {privateMark(user.privacy_settings?.showPhone)}
              </span>
            )}
            {joined && (
              <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />Joined {joined}</span>
            )}
          </div>

          {/* Stats */}
          <div className="mt-4 flex gap-6 text-sm text-gray-400">
            <span><b className="text-white">{posts.length}</b> Posts</span>
            <button onClick={() => setOpenList('followers')} className="hover:text-white">
              <b className="text-white">{user.followers}</b> Followers
            </button>
            <button onClick={() => setOpenList('following')} className="hover:text-white">
              <b className="text-white">{user.following}</b> Following
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-t border-gray-800">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`flex-1 py-3 text-sm font-medium border-b-2 ${
                tab === id
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {label}{' '}
              <span className="text-gray-500">
                {id === 'all' ? posts.length : posts.filter((p) => p.type === id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Posts */}
      {visiblePosts.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-gray-400">{activeTab.empty}</p>
          {isOwner && (
            <button onClick={() => navigate('/create')} className="btn-primary mt-4">Write something</button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              auth={auth}
              onLike={toggleLike}
              onCommentAdded={setCommentCount}
              onLoginRequired={onLoginRequired}
            />
          ))}
        </div>
      )}

      {openList && (
        <UserListModal
          key={openList}
          title={openList === 'followers' ? 'Followers' : 'Following'}
          loadUsers={() =>
            openList === 'followers' ? apiService.getFollowers(user.id) : apiService.getFollowing(user.id)
          }
          onClose={() => setOpenList(null)}
        />
      )}
    </div>
  );
};
