import { useEffect, useRef } from 'react';
import { Post } from '../types/index';
import { apiService } from '../services/api';
import { socket } from '../services/socket';

type PatchPost = (postId: string, changes: Partial<Post>) => void;

// List mein se ek post update karo
export const patchPosts = (posts: Post[], postId: string, changes: Partial<Post>): Post[] =>
  posts.map((p) => (String(p.id) === String(postId) ? { ...p, ...changes } : p));

// Likes aur comments ki ginti live rakhta hai. patch batata hai ke page ki state kaise badalni hai.
export const usePostUpdates = (patch: PatchPost) => {
  const patchRef = useRef(patch);
  patchRef.current = patch;

  useEffect(() => {
    const onStats = (data: { postId: string; likes: number; comments: number }) =>
      patchRef.current(data.postId, { likes: data.likes, comments: data.comments });
    // Mera apna like, doosre tab se
    const onLiked = (data: { postId: string; isLiked: boolean }) =>
      patchRef.current(data.postId, { isLiked: data.isLiked });

    socket.on('post:stats', onStats);
    socket.on('post:liked', onLiked);
    return () => {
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
