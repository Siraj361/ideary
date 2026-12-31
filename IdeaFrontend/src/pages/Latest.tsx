import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { PostFeed } from '../components/PostFeed';
import { AuthState } from '../types/index';
import { usePostFeed } from '../hooks/usePostFeed';

interface LatestProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

export const Latest: React.FC<LatestProps> = ({ auth, onLoginRequired }) => {
  const navigate = useNavigate();
  const feed = usePostFeed('latest');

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
            <Clock className="w-8 h-8 text-blue-500" />
            <h1 className="text-4xl font-bold">Latest Posts</h1>
          </div>
          <p className="text-gray-400 text-lg">
            Recently shared ideas and articles
          </p>
        </div>
      </div>

      {/* Posts */}
      <PostFeed feed={feed} auth={auth} emptyText="No posts yet. Be the first to share!" onLoginRequired={onLoginRequired} />
    </div>
  );
};
