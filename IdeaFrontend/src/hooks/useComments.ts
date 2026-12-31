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

  // Comment ke sath us ki replies bhi hatao
  const remove = (commentId: string) =>
    setComments((prev) =>
      prev.filter((c) => String(c.id) !== String(commentId) && String(c.parentId) !== String(commentId))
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
    let arrived: Comment[] = []; // load ke dauran socket se aaye comments

    const load = async () => {
      arrived = [];
      try {
        const loaded = await apiService.getComments(postId);
        if (cancelled) return;
        const ids = new Set(loaded.map((c) => String(c.id)));
        setComments([...loaded, ...arrived.filter((c) => !ids.has(String(c.id)))]);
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
      if (!isThisPost(data)) return;
      arrived.push(data.comment);
      append(data.comment);
    };
    const onStats = (data: PostEvent<{ commentId: string; likes: number }>) => {
      if (isThisPost(data)) patch(data.commentId, { likes: data.likes });
    };
    // Mera apna like, doosre tab se
    const onLiked = (data: PostEvent<{ commentId: string; isLiked: boolean }>) => {
      if (isThisPost(data)) patch(data.commentId, { isLiked: data.isLiked });
    };
    const onUpdated = (data: PostEvent<{ commentId: string; content: string }>) => {
      if (isThisPost(data)) patch(data.commentId, { content: data.content });
    };
    const onDeleted = (data: PostEvent<{ commentId: string }>) => {
      if (isThisPost(data)) remove(data.commentId);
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
    socket.on('comment:updated', onUpdated);
    socket.on('comment:deleted', onDeleted);
    socket.on('comment:stats', onStats);
    socket.on('comment:liked', onLiked);

    return () => {
      cancelled = true;
      socket.off('connect', onConnect);
      socket.off('comment:new', onNew);
      socket.off('comment:updated', onUpdated);
      socket.off('comment:deleted', onDeleted);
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

  const editComment = async (commentId: string, content: string) => {
    patch(commentId, await apiService.updateComment(commentId, content));
  };

  // Post ke baqi comments ki ginti return karta hai
  const deleteComment = async (commentId: string): Promise<number> => {
    const result = await apiService.deleteComment(commentId);
    remove(commentId);
    return result.comments_count;
  };

  const toggleLike = async (commentId: string) => {
    try {
      patch(commentId, await apiService.likeComment(commentId));
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  return { comments, isLoading, hasError, addComment, editComment, deleteComment, toggleLike };
};
