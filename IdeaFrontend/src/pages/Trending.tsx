import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Flame } from 'lucide-react';
import { PostCard } from '../components/PostCard';
import { Post, AuthState } from '../types/index';
import { apiService } from '../services/api';
import { patchPosts, usePostUpdates } from '../hooks/usePostUpdates';

interface TrendingProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const Trending: React.FC<TrendingProps> = ({ auth, onLoginRequired }) => {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      setIsLoading(true);
      try {
        const { posts: data } = await apiService.getPosts();
        if (Array.isArray(data)) {
          // Sort by likes to show trending
          const sortedPosts = data.sort((a, b) => b.likes - a.likes);
          setPosts(sortedPosts);
        } else {
          setPosts([]);
        }
      } catch (error) {
        console.error('Error fetching trending posts:', error);
        setPosts([]);
      }
      setIsLoading(false);
    };
    fetchPosts();
  }, []);

  const { toggleLike, setCommentCount } = usePostUpdates((postId, changes) =>
    setPosts((prev) => patchPosts(prev, postId, changes))
  );

  const handleLoginRequired = () => {
    onLoginRequired();
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>

        <div className="card p-8 border-b border-gray-800">
          <div className="flex items-center gap-3 mb-2">
            <Flame className="w-8 h-8 text-orange-500" />
            <h1 className="text-4xl font-bold">Trending Now</h1>
          </div>
          <p className="text-gray-400 text-lg">
            Most popular ideas and articles right now
          </p>
        </div>
      </div>

      {/* Posts */}
      {isLoading ? (
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-20 bg-gray-800 rounded" />
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-lg">No trending posts yet</p>
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              auth={auth}
              onLike={toggleLike}
              onCommentAdded={setCommentCount}
              onLoginRequired={handleLoginRequired}
            />
          ))}
        </div>
      )}
    </div>
  );
};
