import { UserPlus, UserCheck } from 'lucide-react';
import { AuthState } from '../types/index';

interface FollowButtonProps {
  userId: string;
  isFollowing: boolean;
  auth: AuthState;
  onFollow: (userId: string) => void;
  onLoginRequired: () => void;
  isLoading?: boolean;
}

export const FollowButton: React.FC<FollowButtonProps> = ({
  userId,
  isFollowing,
  auth,
  onFollow,
  onLoginRequired,
  isLoading = false,
}) => {
  const handleClick = () => {
    if (!auth.isAuthenticated) {
      onLoginRequired();
      return;
    }
    onFollow(userId);
  };

  // Don't show follow button for own profile
  if (auth.isAuthenticated && auth.user?.id === userId) {
    return null;
  }

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className={`flex items-center gap-2 px-4 sm:px-6 py-2 rounded-lg font-medium transition-all ${
        isFollowing
          ? 'bg-gray-800 text-gray-100 border border-gray-700 hover:bg-gray-700'
          : 'bg-blue-600 text-white hover:bg-blue-700'
      }`}
    >
      {isFollowing ? (
        <>
          <UserCheck className="w-5 h-5" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="w-5 h-5" />
          Follow
        </>
      )}
    </button>
  );
};
