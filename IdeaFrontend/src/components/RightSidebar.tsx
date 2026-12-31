import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthState, Category, User } from '../types/index';
import { apiService } from '../services/api';
import { Avatar } from './Avatar';
import { UserListModal } from './UserListModal';
import { UserStatusDot } from './UserStatusDot';

interface RightSidebarProps {
  auth: AuthState;
  onLoginRequired: () => void;
}

const LINK = 'text-xs font-semibold flex-shrink-0';

// Instagram jaisi right side: apni profile, follow ke mashware, topics
export const RightSidebar: React.FC<RightSidebarProps> = ({ auth, onLoginRequired }) => {
  const { user } = auth;
  const [suggested, setSuggested] = useState<User[] | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set()); // yahan se abhi follow kiye
  const [topics, setTopics] = useState<Category[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFollowed(new Set());
    apiService.getSuggestedUsers(5)
      .then((list) => { if (!cancelled) setSuggested(list); })
      .catch((error) => {
        console.error('Suggestions error:', error);
        if (!cancelled) setSuggested([]);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    apiService.getTrendingCategories().then(setTopics).catch(console.error);
  }, []);

  const handleFollow = async (userId: string) => {
    if (!user) return onLoginRequired();
    try {
      const isFollowing = await apiService.followUser(userId);
      setFollowed((prev) => {
        const next = new Set(prev);
        if (isFollowing) next.add(userId);
        else next.delete(userId);
        return next;
      });
    } catch (error) {
      console.error('Follow request failed:', error);
    }
  };

  return (
    <div className="sticky top-24 space-y-6">
      {user ? (
        <div className="flex items-center gap-3">
          <Link to={`/profile/${user.id}`} className="relative flex-shrink-0" aria-label="Your profile">
            <Avatar username={user.username} avatar={user.avatar} className="w-12 h-12 text-lg" />
            <UserStatusDot userId={user.id} className="absolute bottom-0 right-0 ring-2 ring-gray-950" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link to={`/profile/${user.id}`} className="block truncate text-sm font-semibold text-white">
              {user.username}
            </Link>
            <p className="truncate text-sm text-gray-500">{user.bio?.trim() || 'Your profile'}</p>
          </div>
          <Link to="/settings" className={`${LINK} text-blue-400 hover:text-white`}>Edit</Link>
        </div>
      ) : (
        <div>
          <p className="font-semibold text-white">Join Ideary today</p>
          <p className="mt-1 text-sm text-gray-500">Share your ideas and follow creators you like.</p>
          <button onClick={onLoginRequired} className="btn-primary mt-3 w-full">Log in</button>
        </div>
      )}

      {suggested && suggested.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-400">Suggested for you</h2>
            <button onClick={() => setShowAll(true)} className={`${LINK} text-white hover:text-gray-400`}>See all</button>
          </div>
          <ul className="space-y-3">
            {suggested.map((person) => (
              <li key={person.id} className="flex items-center gap-3">
                <Link to={`/profile/${person.id}`} className="relative flex-shrink-0" aria-label={person.username}>
                  <Avatar username={person.username} avatar={person.avatar} />
                  <UserStatusDot
                    userId={person.id}
                    isOnline={person.isOnline}
                    className="absolute bottom-0 right-0 ring-2 ring-gray-950"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/profile/${person.id}`} className="block truncate text-sm font-semibold text-white hover:text-gray-300">
                    {person.username}
                  </Link>
                  <p className="truncate text-xs text-gray-500">
                    {person.followers > 0
                      ? `${person.followers} ${person.followers === 1 ? 'follower' : 'followers'}`
                      : 'New to Ideary'}
                  </p>
                </div>
                <button
                  onClick={() => handleFollow(person.id)}
                  className={`${LINK} ${followed.has(person.id) ? 'text-gray-400 hover:text-white' : 'text-blue-400 hover:text-white'}`}
                >
                  {followed.has(person.id) ? 'Following' : 'Follow'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {topics.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-gray-400">Popular topics</h2>
          <div className="flex flex-wrap gap-2">
            {topics.map((topic) => (
              <Link
                key={topic.slug}
                to={`/?category=${topic.slug}`}
                className="rounded-full bg-gray-900 border border-gray-800 px-3 py-1.5 text-xs font-medium text-gray-200 hover:bg-gray-800"
              >
                {topic.emoji} {topic.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <p className="text-xs text-gray-600">© {new Date().getFullYear()} Ideary</p>

      {showAll && (
        <UserListModal
          title="Suggested for you"
          loadUsers={() => apiService.getSuggestedUsers(50)}
          onClose={() => setShowAll(false)}
        />
      )}
    </div>
  );
};
