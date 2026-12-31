import { useEffect, useState } from 'react';
import { Comment } from '../types/index';
import { apiService } from '../services/api';
import { socket } from '../services/socket';

type PostEvent<T> = { postId: string } & T;

// Ek post ke comments: load, live update, naya comment / reply aur like.
// postId null ho to kuch nahi karta (maslan feed mein comments band hain).
export const useComments = (postId: string | null) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const patch = (commentId: string, changes: Partial<Comment>) =>
    setComments((prev) =>
      prev.map((c) => (String(c.id) === String(commentId) ? { ...c, ...changes } : c))
    );

  // API aur socket dono se aane wala comment sirf ek baar add ho
  const append = (comment: Comment) =>
    setComments((prev) =>
      prev.some((c) => String(c.id) === String(comment.id)) ? prev : [...prev, comment]
    );

  useEffect(() => {
    setComments([]);
    setHasError(false);
    if (!postId) return;
    let cancelled = false;

    const load = async () => {
      try {
        const loaded = await apiService.getComments(postId);
        if (cancelled) return;
        const ids = new Set(loaded.map((c) => String(c.id)));
        // Load ke dauran socket se aaye comments mat khona
        setComments((prev) => [...loaded, ...prev.filter((c) => !ids.has(String(c.id)))]);
        setHasError(false);
      } catch (error) {
        console.error('Error loading comments:', error);
        if (!cancelled) setHasError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    const isThisPost = (data: { postId: string }) => String(data.postId) === String(postId);
    const onNew = (data: PostEvent<{ comment: Comment }>) => {
      if (isThisPost(data)) append(data.comment);
    };
    const onStats = (data: PostEvent<{ commentId: string; likes: number }>) => {
      if (isThisPost(data)) patch(data.commentId, { likes: data.likes });
    };
    // Mera apna like, doosre tab se
    const onLiked = (data: PostEvent<{ commentId: string; isLiked: boolean }>) => {
      if (isThisPost(data)) patch(data.commentId, { isLiked: data.isLiked });
    };
    const onConnect = () => {
      socket.emit('post:join', postId);
      load(); // connection tootne ke dauran jo miss hua
    };

    setIsLoading(true);
    load();
    if (socket.connected) socket.emit('post:join', postId);
    socket.on('connect', onConnect);
    socket.on('comment:new', onNew);
    socket.on('comment:stats', onStats);
    socket.on('comment:liked', onLiked);

    return () => {
      cancelled = true;
      socket.off('connect', onConnect);
      socket.off('comment:new', onNew);
      socket.off('comment:stats', onStats);
      socket.off('comment:liked', onLiked);
      if (socket.connected) socket.emit('post:leave', postId);
    };
  }, [postId]);

  // Post ke kul comments ki nayi ginti return karta hai
  const addComment = async (content: string, parentId?: string): Promise<number> => {
    const result = await apiService.addComment(postId!, content, parentId);
    append(result.comment);
    return result.comments_count;
  };

  const toggleLike = async (commentId: string) => {
    try {
      patch(commentId, await apiService.likeComment(commentId));
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  return { comments, isLoading, hasError, addComment, toggleLike };
};
