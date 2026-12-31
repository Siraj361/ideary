import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Flame, Lightbulb, TrendingUp } from 'lucide-react';
import { Post, User } from '../types/index';
import { Avatar } from './Avatar';
import { CreatePostModal, PostDraft } from './CreatePostModal';
import { UserStatusDot } from './UserStatusDot';

const EMPTY_DRAFT: PostDraft = {
  type: 'idea', title: '', content: '', categorySlug: '', image: null, currentImage: null,
};
const ACTION_CLASS =
  'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2 rounded-lg text-xs sm:text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white';

interface PostComposerProps {
  user: User;
  onPostCreated: (post: Post) => void;
}

// Home ke upar "What's on your mind?" wala box, click par popup khulta hai
export const PostComposer: React.FC<PostComposerProps> = ({ user, onPostCreated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<PostDraft>(EMPTY_DRAFT);

  const updateDraft = (changes: Partial<PostDraft>) => setDraft((prev) => ({ ...prev, ...changes }));

  const open = (type?: PostDraft['type']) => {
    if (type) updateDraft({ type });
    setIsOpen(true);
  };

  const handleCreated = (post: Post) => {
    setIsOpen(false);
    setDraft(EMPTY_DRAFT);
    onPostCreated(post);
  };

  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <Link to={`/profile/${user.id}`} className="relative flex-shrink-0" aria-label="Your profile">
          <Avatar username={user.username} avatar={user.avatar} className="w-11 h-11 text-lg" />
          <UserStatusDot userId={user.id} className="absolute bottom-0 right-0 ring-2 ring-gray-900" />
        </Link>
        <button
          onClick={() => open()}
          className="flex-1 min-w-0 truncate text-left rounded-full bg-gray-800 hover:bg-gray-700 border border-gray-700 px-5 py-2.5 text-gray-400"
        >
          {draft.content.trim() || `What's on your mind, ${user.username}?`}
        </button>
      </div>

      <div className="mt-3 pt-2 border-t border-gray-800 grid grid-cols-4 gap-1">
        <button onClick={() => open('idea')} className={ACTION_CLASS}>
          <Lightbulb className="w-5 h-5 text-yellow-400" />
          Idea
        </button>
        <button onClick={() => open('article')} className={ACTION_CLASS}>
          <FileText className="w-5 h-5 text-blue-400" />
          Article
        </button>
        <Link to="/trending" className={ACTION_CLASS}>
          <Flame className="w-5 h-5 text-orange-400" />
          Trending
        </Link>
        <Link to="/latest" className={ACTION_CLASS}>
          <TrendingUp className="w-5 h-5 text-green-400" />
          Latest
        </Link>
      </div>

      {isOpen && (
        <CreatePostModal
          user={user}
          draft={draft}
          onChange={updateDraft}
          onSaved={handleCreated}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
