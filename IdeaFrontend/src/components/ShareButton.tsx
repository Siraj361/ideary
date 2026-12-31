import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { Post } from '../types/index';
import { ShareModal } from './ShareModal';

interface ShareButtonProps {
  post: Post;
  isLoggedIn: boolean;
  className: string;
}

export const ShareButton: React.FC<ShareButtonProps> = ({ post, isLoggedIn, className }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button onClick={() => setIsOpen(true)} aria-haspopup="dialog" className={className}>
        <Share2 className="w-5 h-5" />
        <span>Share</span>
      </button>
      {isOpen && <ShareModal post={post} isLoggedIn={isLoggedIn} onClose={() => setIsOpen(false)} />}
    </>
  );
};
