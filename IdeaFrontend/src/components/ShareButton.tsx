import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { Post } from '../types/index';
import { apiService } from '../services/api';

interface ShareButtonProps {
  post: Post;
  isLoggedIn: boolean;
  className: string;
}

// Mobile par phone ka apna share menu, computer par link copy
export const ShareButton: React.FC<ShareButtonProps> = ({ post, isLoggedIn, className }) => {
  const [isCopied, setIsCopied] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post.id}`;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    try {
      if (isTouch && navigator.share) {
        await navigator.share({ title: post.title || `Post by ${post.author.username}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setIsCopied(true);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setIsCopied(false), 2000);
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') return; // user ne share menu band kar diya
      window.prompt('Copy this link', url); // clipboard ki ijazat nahi
    }
    if (isLoggedIn) apiService.sharePost(post.id).catch((error) => console.error('Share count error:', error));
  };

  return (
    <button onClick={handleShare} className={className}>
      {isCopied ? <Check className="w-5 h-5 text-green-400" /> : <Share2 className="w-5 h-5" />}
      <span aria-live="polite">{isCopied ? 'Link copied' : 'Share'}</span>
    </button>
  );
};
