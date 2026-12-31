import { useEffect, useRef } from 'react';
import { Loader } from 'lucide-react';
import { AuthState } from '../types/index';
import { usePostFeed } from '../hooks/usePostFeed';
import { PostCard } from './PostCard';

interface PostFeedProps {
  feed: ReturnType<typeof usePostFeed>;
  auth: AuthState;
  emptyText: string;
  onLoginRequired: () => void;
}

// Posts ki list, neeche pohanchne se pehle hi agli posts mangwa leti hai
export const PostFeed: React.FC<PostFeedProps> = ({ feed, auth, emptyText, onLoginRequired }) => {
  const { posts, isLoading, isLoadingMore, hasMore, hasError, loadMore, retry } = feed;
  const endRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  useEffect(() => {
    if (!endRef.current || !hasMore || hasError) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && loadMoreRef.current(),
      { rootMargin: '600px' }
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [hasMore, hasError, posts.length]);

  if (isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading posts">
        {[1, 2, 3].map((n) => (
          <div key={n} className="card p-6 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gray-800" />
              <div className="h-4 w-32 rounded bg-gray-800" />
            </div>
            <div className="mt-6 h-4 rounded bg-gray-800" />
            <div className="mt-3 h-4 w-2/3 rounded bg-gray-800" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          auth={auth}
          onLike={feed.toggleLike}
          onCommentAdded={feed.setCommentCount}
          onLoginRequired={onLoginRequired}
        />
      ))}

      {hasError ? (
        <div className="card p-8 text-center">
          <p className="text-gray-400 mb-4">Could not load posts</p>
          <button onClick={posts.length ? loadMore : retry} className="btn-secondary">Try again</button>
        </div>
      ) : posts.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">{emptyText}</div>
      ) : (
        <div ref={endRef} className="py-4 flex justify-center text-sm text-gray-500">
          {isLoadingMore ? <Loader className="w-6 h-6 animate-spin" /> : !hasMore && "You're all caught up"}
        </div>
      )}
    </div>
  );
};
