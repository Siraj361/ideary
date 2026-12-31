import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Flame } from 'lucide-react';
import { PostFeed } from '../components/PostFeed';
import { AuthState } from '../types/index';
import { usePostFeed } from '../hooks/usePostFeed';

interface TrendingProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const Trending: React.FC<TrendingProps> = ({ auth, onLoginRequired }) => {
  const navigate = useNavigate();
  const feed = usePostFeed('popular');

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
      <PostFeed feed={feed} auth={auth} emptyText="No trending posts yet" onLoginRequired={onLoginRequired} />
    </div>
  );
};
