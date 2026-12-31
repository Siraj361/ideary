import { Users } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, AuthState } from '../types/index';
import { apiService } from '../services/api';
import { UserStatusDot } from './UserStatusDot';
import { Avatar } from './Avatar';

interface TrendingCreatorsProps {
  auth: AuthState;
  onFollowClick?: () => void;
}

export const TrendingCreators: React.FC<TrendingCreatorsProps> = ({ auth, onFollowClick }) => {
  const navigate = useNavigate();
  const [creators, setCreators] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [followedUsers, setFollowedUsers] = useState<Set<string>>(new Set());

  // --- 1. Fetch Initial Data ---
  useEffect(() => {
    const fetchCreators = async () => {
      setIsLoading(true);
      try {
        const data = await apiService.getPosts();
        const posts = data.posts ?? [];         // ✅ Fix: object se posts array nikalo

        const userMap = new Map<string, User>();

        posts.forEach(post => {
          if (post.author && !userMap.has(post.author.id)) {
            const authorData = {
              ...post.author,
              followers: post.author.followers ?? (post.author as any).follower ?? 0
            };
            userMap.set(post.author.id, authorData);
          }
        });

      const topUsers = Array.from(userMap.values())
  .filter(u => String(u.id) !== String(auth.user?.id))  // ✅ apne aap ko hide karo
  .sort((a, b) => (b.followers || 0) - (a.followers || 0))
  .slice(0, 5);

        setCreators(topUsers);
      } catch (error) {
        console.error('Error fetching creators:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCreators();
  }, []);

  // Jin ko pehle se follow kiya hua hai
  useEffect(() => {
    if (!auth.user?.id) {
      setFollowedUsers(new Set());
      return;
    }
    apiService.getFollowing(auth.user.id)
      .then(users => setFollowedUsers(new Set(users.map(u => u.id))))
      .catch(error => console.error('Error fetching following:', error));
  }, [auth.user?.id]);

  const handleFollow = async (userId: string) => {
    if (!auth.isAuthenticated) {
      onFollowClick?.();
      return;
    }

    try {
      const isFollowing = await apiService.followUser(userId);
      setFollowedUsers(prev => {
        const newSet = new Set(prev);
        if (isFollowing) newSet.add(userId);
        else newSet.delete(userId);
        return newSet;
      });
    } catch (error) {
      console.error('Follow request failed:', error);
    }
  };

  return (
    <div className="card p-6 bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl">
      <div className="flex items-center gap-2 mb-6">
        <Users className="w-5 h-5 text-green-500" />
        <h3 className="text-xl font-bold text-white">Creators</h3>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-gray-800/30 animate-pulse">
              <div className="w-10 h-10 rounded-full bg-gray-700" />
              <div className="flex-1">
                <div className="h-4 bg-gray-700 rounded mb-2 w-24" />
                <div className="h-3 bg-gray-700 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : creators.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-4">No creators found</p>
      ) : (
        <div className="space-y-3">
          {creators.map((creator) => {
            return (
              <div
                key={creator.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800/50 transition-all group"
              >
                <div className="relative cursor-pointer" onClick={() => navigate(`/profile/${creator.id}`)}>
                  <Avatar username={creator.username} avatar={creator.avatar} />
                  <UserStatusDot
                    userId={creator.id}
                    isOnline={creator.isOnline}
                    className="absolute bottom-0 right-0 ring-2 ring-black"
                  />
                </div>

                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => navigate(`/profile/${creator.id}`)}
                >
                  <p className="font-semibold text-white truncate hover:text-blue-400 transition-colors">
                    {creator.username}
                  </p>
                  <p className="text-xs text-gray-500">
                    {creator.followers || 0} followers
                  </p>
                </div>

                <button
                  onClick={() => handleFollow(creator.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    followedUsers.has(creator.id)
                      ? 'bg-gray-700 text-gray-300 hover:bg-red-900/20 hover:text-red-500 border border-transparent'
                      : 'bg-blue-600 text-white hover:bg-blue-500'
                  }`}
                >
                  {followedUsers.has(creator.id) ? 'Following' : 'Follow'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <button
        onClick={() => navigate('/discover')}
        className="w-full mt-6 py-2 px-4 bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-medium rounded-lg transition-colors border border-gray-700"
      >
        Discover More Creators
      </button>
    </div>
  );
};