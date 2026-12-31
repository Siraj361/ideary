import { useEffect, useRef } from 'react';
import { Post } from '../types/index';
import { apiService } from '../services/api';
import { socket } from '../services/socket';

// changes null ho to post delete ho gayi hai
type PatchPost = (postId: string, changes: Partial<Post> | null) => void;

// Khuli hui har list / page jo posts dikha raha hai
const listeners = new Set<PatchPost>();

// Apna edit / delete foran dikhao, socket ka intezar kiye baghair
export const publishPostChange: PatchPost = (postId, changes) =>
  listeners.forEach((listener) => listener(postId, changes));

// List mein se ek post update karo ya hatao
export const patchPosts = (posts: Post[], postId: string, changes: Partial<Post> | null): Post[] =>
  changes
    ? posts.map((p) => (String(p.id) === String(postId) ? { ...p, ...changes } : p))
    : posts.filter((p) => String(p.id) !== String(postId));

// Likes, comments ki ginti, edit aur delete live rakhta hai. patch batata hai ke page ki state kaise badalni hai.
export const usePostUpdates = (patch: PatchPost) => {
  const patchRef = useRef(patch);
  patchRef.current = patch;

  useEffect(() => {
    const onStats = (data: { postId: string; likes: number; comments: number; views: number }) =>
      patchRef.current(data.postId, { likes: data.likes, comments: data.comments, views: data.views });
    // Mera apna like, doosre tab se
    const onLiked = (data: { postId: string; isLiked: boolean }) =>
      patchRef.current(data.postId, { isLiked: data.isLiked });
    const onUpdated = (data: { postId: string; changes: Partial<Post> }) =>
      patchRef.current(data.postId, data.changes);
    const onDeleted = (data: { postId: string }) => patchRef.current(data.postId, null);
    const onLocal: PatchPost = (postId, changes) => patchRef.current(postId, changes);

    listeners.add(onLocal);
    socket.on('post:updated', onUpdated);
    socket.on('post:deleted', onDeleted);
    socket.on('post:stats', onStats);
    socket.on('post:liked', onLiked);
    return () => {
      listeners.delete(onLocal);
      socket.off('post:updated', onUpdated);
      socket.off('post:deleted', onDeleted);
      socket.off('post:stats', onStats);
      socket.off('post:liked', onLiked);
    };
  }, []);

  const toggleLike = async (postId: string) => {
    try {
      patchRef.current(postId, await apiService.likePost(postId));
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const setCommentCount = (postId: string, comments: number) =>
    patchRef.current(postId, { comments });

  return { toggleLike, setCommentCount };
};
