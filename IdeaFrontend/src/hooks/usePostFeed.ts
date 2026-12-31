import { useEffect, useRef, useState } from 'react';
import { Post } from '../types/index';
import { apiService, FeedSort } from '../services/api';
import { patchPosts, usePostUpdates } from './usePostUpdates';

// Posts ki list: pehla hissa, neeche scroll par aur posts, aur live updates
export const usePostFeed = (sort: FeedSort, category: string | null = null) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const feedId = useRef(0); // category badle to purani request ka jawab ignore
  const isBusy = useRef(false);

  useEffect(() => {
    const id = ++feedId.current;
    isBusy.current = false;
    setPosts([]);
    setHasMore(false);
    setHasError(false);
    setIsLoading(true);
    setIsLoadingMore(false);
    apiService.getPosts({ sort, category })
      .then((result) => {
        if (id !== feedId.current) return;
        setPosts(result.posts);
        setHasMore(result.hasMore);
      })
      .catch((error) => {
        console.error('Error fetching posts:', error);
        if (id === feedId.current) setHasError(true);
      })
      .finally(() => {
        if (id === feedId.current) setIsLoading(false);
      });
    return () => { feedId.current++; };
  }, [sort, category, attempt]);

  const loadMore = async () => {
    if (isBusy.current) return;
    const id = feedId.current;
    isBusy.current = true;
    setIsLoadingMore(true);
    setHasError(false);
    try {
      const result = await apiService.getPosts({ sort, category, exclude: posts.map((p) => p.id) });
      if (id !== feedId.current) return;
      setPosts((prev) => {
        const ids = new Set(prev.map((p) => String(p.id)));
        return [...prev, ...result.posts.filter((p) => !ids.has(String(p.id)))];
      });
      setHasMore(result.hasMore);
    } catch (error) {
      console.error('Error fetching more posts:', error);
      if (id === feedId.current) setHasError(true);
    } finally {
      if (id === feedId.current) {
        isBusy.current = false;
        setIsLoadingMore(false);
      }
    }
  };

  const { toggleLike, setCommentCount } = usePostUpdates((postId, changes) =>
    setPosts((prev) => patchPosts(prev, postId, changes))
  );

  return {
    posts, isLoading, isLoadingMore, hasMore, hasError, loadMore, toggleLike, setCommentCount,
    retry: () => setAttempt((n) => n + 1),
    addPost: (post: Post) => setPosts((prev) => [post, ...prev]),
  };
};
